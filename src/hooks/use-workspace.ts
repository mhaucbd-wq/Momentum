"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cacheFile, cacheWorkspace, readCachedFile, readWorkspace } from "@/lib/offline";
import type { ActionRequest, FileMeta, SyncStatus, WorkspaceData } from "@/lib/types";

const QUEUE_KEY = "momentum-pending-actions";

function readQueue(): ActionRequest[] {
  try {
    return JSON.parse(window.localStorage.getItem(QUEUE_KEY) ?? "[]") as ActionRequest[];
  } catch {
    return [];
  }
}

function writeQueue(queue: ActionRequest[]) {
  window.localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export function useWorkspace(initialData: WorkspaceData) {
  const [data, setData] = useState(initialData);
  const [online, setOnline] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("synced");
  const [pendingCount, setPendingCount] = useState(0);
  const [error, setError] = useState("");
  const dataRef = useRef(data);
  const flushing = useRef(false);
  dataRef.current = data;

  const applyOptimistic = useCallback((request: ActionRequest) => {
    const payload = request.payload ?? {};
    setData((current) => {
      const next = { ...current };
      if (request.action === "task.update") {
        const id = String(payload.id);
        const status = typeof payload.status === "string" ? payload.status : undefined;
        next.tasks = current.tasks.map((task) =>
          task.id === id ? { ...task, ...payload, status: (status ?? task.status) as typeof task.status, completedAt: status === "done" ? new Date().toISOString() : status ? null : task.completedAt } : task,
        );
      } else if (request.action === "task.delete") {
        next.tasks = current.tasks.filter((task) => task.id !== payload.id);
      } else if (request.action === "routine.toggle") {
        const id = String(payload.id);
        const day = String(payload.date);
        next.routines = current.routines.map((routine) => {
          if (routine.id !== id) return routine;
          const has = routine.completions.includes(day);
          return { ...routine, completions: has ? routine.completions.filter((item) => item !== day) : [...routine.completions, day], streak: Math.max(0, routine.streak + (has ? -1 : 1)) };
        });
      } else if (request.action === "settings.update") {
        next.settings = { ...current.settings, ...payload } as WorkspaceData["settings"];
      } else if (request.action === "goal.update") {
        next.goals = current.goals.map((goal) => goal.id === payload.id ? { ...goal, current: Number(payload.current) } : goal);
      } else if (request.action === "task.create") {
        next.tasks = [{ id: `local-${crypto.randomUUID()}`, title: String(payload.title ?? "New task"), projectId: payload.projectId ? String(payload.projectId) : null, priority: (payload.priority ?? "medium") as WorkspaceData["tasks"][number]["priority"], status: "todo", dueDate: payload.dueDate ? String(payload.dueDate) : null, dueTime: payload.dueTime ? String(payload.dueTime) : null, duration: Number(payload.duration ?? 30), completedAt: null }, ...current.tasks];
      } else if (request.action === "note.create") {
        next.notes = [{ id: `local-${crypto.randomUUID()}`, title: String(payload.title ?? "Untitled note"), content: String(payload.content ?? ""), color: String(payload.color ?? "lime"), pinned: Boolean(payload.pinned), updatedAt: new Date().toISOString() }, ...current.notes];
      } else if (request.action === "event.create") {
        next.events = [...current.events, { id: `local-${crypto.randomUUID()}`, title: String(payload.title ?? "New event"), date: String(payload.date ?? ""), startTime: String(payload.startTime ?? "09:00"), endTime: String(payload.endTime ?? "09:30"), type: String(payload.type ?? "focus"), location: payload.location ? String(payload.location) : null, color: String(payload.color ?? "#c8f65a") }];
      } else if (request.action === "project.create") {
        next.projects = [...current.projects, { id: `local-${crypto.randomUUID()}`, name: String(payload.name ?? "New project"), description: String(payload.description ?? ""), color: String(payload.color ?? "#c8f65a"), status: "active", dueDate: payload.dueDate ? String(payload.dueDate) : null }];
      } else if (request.action === "goal.create") {
        next.goals = [...current.goals, { id: `local-${crypto.randomUUID()}`, title: String(payload.title ?? "New goal"), description: String(payload.description ?? ""), current: 0, target: Number(payload.target ?? 100), unit: String(payload.unit ?? "%"), deadline: payload.deadline ? String(payload.deadline) : null, color: String(payload.color ?? "#c8f65a") }];
      } else if (request.action === "routine.create") {
        next.routines = [...current.routines, { id: `local-${crypto.randomUUID()}`, title: String(payload.title ?? "New routine"), icon: String(payload.icon ?? "sparkles"), time: String(payload.time ?? "07:00"), days: Array.isArray(payload.days) ? payload.days.map(Number) : [1, 2, 3, 4, 5], streak: 0, completions: [] }];
      }
      return next;
    });
  }, []);

  const flush = useCallback(async () => {
    if (flushing.current || !navigator.onLine) return;
    const queue = readQueue();
    if (!queue.length) {
      setPendingCount(0);
      setSyncStatus("synced");
      return;
    }
    flushing.current = true;
    setSyncStatus("syncing");
    try {
      while (readQueue().length && navigator.onLine) {
        const current = readQueue();
        const item = current[0];
        const response = await fetch("/api/actions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item),
        });
        if (!response.ok) throw new Error("Sync failed");
        const fresh = (await response.json()) as WorkspaceData;
        setData(fresh);
        writeQueue(readQueue().slice(1));
        setPendingCount(readQueue().length);
      }
      setSyncStatus("synced");
    } catch {
      setSyncStatus(navigator.onLine ? "pending" : "offline");
    } finally {
      flushing.current = false;
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!navigator.onLine) {
      setSyncStatus("offline");
      return;
    }
    try {
      const response = await fetch("/api/workspace", { cache: "no-store" });
      if (!response.ok) throw new Error("Refresh failed");
      setData((await response.json()) as WorkspaceData);
      setSyncStatus(readQueue().length ? "pending" : "synced");
    } catch {
      setSyncStatus("offline");
    }
  }, []);

  useEffect(() => {
    const cached = readWorkspace<WorkspaceData>();
    if (cached?.tasks) setData(cached);
    setOnline(navigator.onLine);
    setPendingCount(readQueue().length);
    if (!navigator.onLine) setSyncStatus("offline");
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const handleOnline = () => {
      setOnline(true);
      void flush();
      void refresh();
    };
    const handleOffline = () => {
      setOnline(false);
      setSyncStatus("offline");
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    if (navigator.onLine) void refresh();
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [flush, refresh]);

  useEffect(() => {
    cacheWorkspace(data);
  }, [data]);

  const mutate = useCallback(async (action: string, payload: Record<string, unknown> = {}) => {
    const request = { action, payload };
    setError("");
    applyOptimistic(request);
    if (!navigator.onLine) {
      const queue = [...readQueue(), request];
      writeQueue(queue);
      setPendingCount(queue.length);
      setSyncStatus("offline");
      return true;
    }
    setSyncStatus("syncing");
    try {
      const response = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error ?? "Could not save your change.");
      }
      const fresh = (await response.json()) as WorkspaceData;
      setData(fresh);
      setSyncStatus(readQueue().length ? "pending" : "synced");
      return true;
    } catch (caught) {
      if (!navigator.onLine) {
        const queue = [...readQueue(), request];
        writeQueue(queue);
        setPendingCount(queue.length);
        setSyncStatus("offline");
        return true;
      }
      setError(caught instanceof Error ? caught.message : "Could not save your change.");
      setSyncStatus("pending");
      return false;
    }
  }, [applyOptimistic]);

  const uploadFile = useCallback(async (file: File): Promise<boolean> => {
    setError("");
    if (!navigator.onLine) {
      setError("You're offline. Reconnect to upload a file — your saved files are still available.");
      return false;
    }
    setSyncStatus("syncing");
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/files", { method: "POST", body: form });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error ?? "Upload failed.");
      }
      const meta = (await response.json()) as FileMeta;
      await cacheFile(meta.id, file, file.name);
      setData((current) => ({ ...current, files: [meta, ...current.files] }));
      setSyncStatus("synced");
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Upload failed.");
      setSyncStatus("pending");
      return false;
    }
  }, []);

  const downloadFile = useCallback(async (file: FileMeta) => {
    setError("");
    let blob: Blob | null = null;
    try {
      if (navigator.onLine) {
        const response = await fetch(`/api/files/${file.id}`);
        if (response.ok) {
          blob = await response.blob();
          await cacheFile(file.id, blob, file.name);
        }
      }
    } catch {
      // Fall through to the offline copy.
    }
    if (!blob) blob = await readCachedFile(file.id).catch(() => null);
    if (!blob) {
      setError("This file isn't cached yet. Reconnect once to make it available offline.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.name;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  return { data, mutate, online, syncStatus, pendingCount, error, clearError: () => setError(""), refresh, uploadFile, downloadFile };
}
