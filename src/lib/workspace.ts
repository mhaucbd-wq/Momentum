import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  events,
  files,
  focusSessions,
  goals,
  integrations,
  notes,
  projects,
  routines,
  tasks,
  workspaceSettings,
} from "@/db/schema";
import { ensureSeed } from "@/lib/seed";
import type { Priority, TaskStatus, WorkspaceData } from "@/lib/types";

export async function getWorkspaceData(): Promise<WorkspaceData> {
  await ensureSeed();
  const [projectRows, taskRows, eventRows, noteRows, routineRows, goalRows, fileRows, integrationRows, focusRows, settingRows] =
    await Promise.all([
      db.select().from(projects).orderBy(projects.createdAt),
      db.select().from(tasks).orderBy(tasks.createdAt),
      db.select().from(events).orderBy(events.date, events.startTime),
      db.select().from(notes).orderBy(desc(notes.pinned), desc(notes.updatedAt)),
      db.select().from(routines).orderBy(routines.time),
      db.select().from(goals).orderBy(goals.createdAt),
      db.select({ id: files.id, name: files.name, mimeType: files.mimeType, size: files.size, createdAt: files.createdAt }).from(files).orderBy(desc(files.createdAt)),
      db.select().from(integrations).orderBy(integrations.provider),
      db.select().from(focusSessions).orderBy(desc(focusSessions.completedAt)).limit(60),
      db.select().from(workspaceSettings).limit(1),
    ]);

  const settings = settingRows[0];
  return {
    projects: projectRows.map((row) => ({ ...row, status: row.status, dueDate: row.dueDate })),
    tasks: taskRows.map((row) => ({
      ...row,
      priority: row.priority as Priority,
      status: row.status as TaskStatus,
      completedAt: row.completedAt?.toISOString() ?? null,
    })),
    events: eventRows.map((row) => ({ ...row })),
    notes: noteRows.map((row) => ({ ...row, updatedAt: row.updatedAt.toISOString() })),
    routines: routineRows.map((row) => ({ ...row })),
    goals: goalRows.map((row) => ({ ...row })),
    files: fileRows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
    integrations: integrationRows.map((row) => ({
      id: row.id,
      provider: row.provider as "gmail" | "telegram",
      account: row.account,
      status: row.status as "connected" | "pending" | "disconnected",
      detail: row.detail,
    })),
    focusSessions: focusRows.map((row) => ({ ...row, completedAt: row.completedAt.toISOString() })),
    settings: {
      name: settings?.name ?? "Alex",
      focusGoal: settings?.focusGoal ?? 120,
      breakReminders: settings?.breakReminders ?? true,
      quietMode: settings?.quietMode ?? false,
      reducedMotion: settings?.reducedMotion ?? false,
      reminders: settings?.reminders ?? true,
    },
  };
}

export async function updateSettings(patch: Partial<WorkspaceData["settings"]>) {
  const rows = await db.select({ id: workspaceSettings.id }).from(workspaceSettings).limit(1);
  if (rows[0]) {
    await db.update(workspaceSettings).set({ ...patch, updatedAt: new Date() }).where(eq(workspaceSettings.id, rows[0].id));
  }
}
