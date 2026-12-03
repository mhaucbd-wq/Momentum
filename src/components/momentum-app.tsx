"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Cloud,
  CloudOff,
  Command,
  Folder,
  Headphones,
  Home,
  Leaf,
  ListTodo,
  Mail,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Send,
  Settings2,
  Sparkles,
  Target,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import Dashboard, { type CaptureKind } from "@/components/dashboard";
import { FocusView, GoalsView, NotesView, ProjectsView, RoutinesView, ScheduleView, TasksView, type ViewProps } from "@/components/workspace-views";
import { AssistantPanel, CaptureModal, CommandPalette, IntegrationsModal, SettingsModal } from "@/components/overlays";
import { Logo, MomentumMark } from "@/components/ui";
import { useWorkspace } from "@/hooks/use-workspace";
import { dateKey, timeLabel } from "@/lib/date";
import type { View, WorkspaceData } from "@/lib/types";

const navItems: { view: View; label: string; icon: typeof Home }[] = [
  { view: "home", label: "Home", icon: Home },
  { view: "tasks", label: "Tasks", icon: ListTodo },
  { view: "schedule", label: "Schedule", icon: CalendarDays },
  { view: "projects", label: "Projects", icon: Folder },
  { view: "notes", label: "Notes & files", icon: BookOpen },
  { view: "routines", label: "Routines", icon: Zap },
  { view: "focus", label: "Focus & wellbeing", icon: Headphones },
  { view: "goals", label: "Goals", icon: Target },
];

const viewLabels: Record<View, string> = { home: "Overview", tasks: "Tasks", schedule: "Schedule", projects: "Projects", notes: "Notes & files", routines: "Routines", focus: "Focus & wellbeing", goals: "Goals" };

function initialView(): View {
  if (typeof window === "undefined") return "home";
  const hash = window.location.hash.replace("#", "") as View;
  return hash in viewLabels ? hash : "home";
}

export default function MomentumApp({ initialData }: { initialData: WorkspaceData }) {
  const workspace = useWorkspace(initialData);
  const { data } = workspace;
  const [view, setView] = useState<View>("home");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [capture, setCapture] = useState<{ kind: CaptureKind; initial?: Record<string, unknown> } | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [integrationsOpen, setIntegrationsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [reminderPermission, setReminderPermission] = useState<NotificationPermission | "unsupported">("default");
  const notifiedReminders = useRef(new Set<string>());

  const showToast = useCallback((message: string) => setToast(message), []);

  useEffect(() => {
    setView(initialView());
    const onHash = () => setView(initialView());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const integration = params.get("integration");
    if (integration === "gmail-connected") {
      showToast("Gmail connected. You can now sync priority emails into tasks.");
      setIntegrationsOpen(true);
      void workspace.refresh();
    } else if (integration === "gmail-error") {
      showToast("Google authorization could not be completed. Please try again.");
      setIntegrationsOpen(true);
    } else if (integration === "gmail-setup") {
      showToast("Add Google OAuth credentials on the server to enable live Gmail sync.");
      setIntegrationsOpen(true);
    }
    if (integration) {
      const url = new URL(window.location.href);
      url.searchParams.delete("integration");
      window.history.replaceState({}, "", url);
    }
  }, [showToast, workspace.refresh]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (workspace.error) showToast(workspace.error);
  }, [workspace.error, showToast]);

  useEffect(() => {
    if (!("Notification" in window)) {
      setReminderPermission("unsupported");
      return;
    }
    setReminderPermission(Notification.permission);
    if (!data.settings.reminders || Notification.permission !== "granted") return;
    const checkReminders = () => {
      const now = Date.now();
      data.events.forEach((event) => {
        const starts = new Date(`${event.date}T${event.startTime}:00`).getTime();
        const minutesAway = (starts - now) / 60000;
        const key = `event-${event.id}-${event.date}`;
        if (minutesAway >= 0 && minutesAway <= 10 && !notifiedReminders.current.has(key)) {
          notifiedReminders.current.add(key);
          new Notification("Coming up in Momentum", { body: `${event.title} · ${timeLabel(event.startTime)}`, icon: "/icon.svg", tag: key });
        }
      });
      data.tasks.forEach((task) => {
        if (task.status === "done" || !task.dueTime) return;
        const due = new Date(`${task.dueDate ?? dateKey()}T${task.dueTime}:00`).getTime();
        const minutesAway = (due - now) / 60000;
        const key = `task-${task.id}-${task.dueDate}`;
        if (minutesAway >= 0 && minutesAway <= 15 && !notifiedReminders.current.has(key)) {
          notifiedReminders.current.add(key);
          new Notification("A gentle task reminder", { body: `${task.title} · ${timeLabel(task.dueTime)}`, icon: "/icon.svg", tag: key });
        }
      });
    };
    checkReminders();
    const interval = window.setInterval(checkReminders, 60000);
    return () => window.clearInterval(interval);
  }, [data.events, data.tasks, data.settings.reminders]);

  const enableReminders = async () => {
    if (!("Notification" in window)) {
      showToast("This browser doesn't support device reminders. In-app nudges are still available.");
      return;
    }
    const permission = await Notification.requestPermission();
    setReminderPermission(permission);
    showToast(permission === "granted" ? "Device reminders are on. We'll nudge you before tasks and events." : "Reminders stay off. You can enable them in your browser settings.");
  };

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", data.settings.reducedMotion);
    document.documentElement.classList.toggle("quiet-mode", data.settings.quietMode);
  }, [data.settings.reducedMotion, data.settings.quietMode]);

  const navigate = useCallback((next: View) => {
    setView(next);
    window.location.hash = next;
    setMobileMenu(false);
    setNotificationsOpen(false);
    window.scrollTo({ top: 0, behavior: data.settings.reducedMotion ? "auto" : "smooth" });
  }, [data.settings.reducedMotion]);

  const openCapture = useCallback((kind: CaptureKind = "task", initial?: Record<string, unknown>) => {
    setCapture({ kind, initial });
    setCommandOpen(false);
    setMobileMenu(false);
  }, []);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setCommandOpen(true); }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "n") { event.preventDefault(); openCapture("task"); }
      if (event.key === "Escape") { setNotificationsOpen(false); setMobileMenu(false); }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [openCapture]);

  const today = dateKey();
  const openToday = data.tasks.filter((task) => task.dueDate === today && task.status !== "done");
  const todayEvents = data.events.filter((event) => event.date === today);
  const notificationCount = openToday.length + data.routines.filter((routine) => routine.days.includes(new Date().getDay()) && !routine.completions.includes(today)).length;
  const syncLabel = workspace.syncStatus === "offline" ? "Offline" : workspace.syncStatus === "syncing" ? "Syncing" : workspace.pendingCount ? `${workspace.pendingCount} pending` : "All changes saved";

  const viewProps: ViewProps = {
    data,
    onCapture: openCapture,
    onMutate: workspace.mutate,
    onDownload: workspace.downloadFile,
    onStartFocus: () => navigate("focus"),
    onNavigate: navigate,
  };

  return (
    <div className="app-shell">
      {mobileMenu && <div className="sidebar-scrim" onClick={() => setMobileMenu(false)} />}
      <aside className={`sidebar ${mobileMenu ? "is-open" : ""}`}>
        <div className="sidebar-brand-row"><button className="brand-button" onClick={() => navigate("home")} aria-label="Momentum home"><Logo /></button><button className="icon-button mobile-close" onClick={() => setMobileMenu(false)} aria-label="Close menu"><X size={18} /></button></div>
        <button className="workspace-switcher" onClick={() => setSettingsOpen(true)}><span className="workspace-avatar">A</span><span><strong>Personal space</strong><small>Just for you</small></span><ChevronDown size={14} /></button>
        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav">{navItems.map((item) => {
          const Icon = item.icon;
          const count = item.view === "tasks" ? openToday.length : item.view === "notes" ? data.notes.length : null;
          return <button key={item.view} className={view === item.view ? "is-active" : ""} onClick={() => navigate(item.view)}><Icon size={17} strokeWidth={1.8} /><span>{item.label}</span>{count !== null && count > 0 && <small>{count}</small>}{view === item.view && <i />}</button>;
        })}</nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-connections">
          <div className="nav-label">CONNECTED APPS</div>
          <button onClick={() => setIntegrationsOpen(true)}><span className="connection-icon gmail"><Mail size={14} /></span><span>Gmail</span><i className={data.integrations.find((item) => item.provider === "gmail")?.status === "connected" ? "connected" : ""} /></button>
          <button onClick={() => setIntegrationsOpen(true)}><span className="connection-icon telegram"><Send size={13} /></span><span>Telegram</span><i className={data.integrations.find((item) => item.provider === "telegram")?.status === "connected" ? "connected" : ""} /></button>
          <button className="manage-connections" onClick={() => setIntegrationsOpen(true)}><Plus size={12} />Connect an app</button>
        </div>
        <button className="wellbeing-mini" onClick={() => navigate("focus")}><span className="wellbeing-mini-icon"><Leaf size={17} /></span><div><strong>A little balance</strong><span>Take a mindful break</span></div><ChevronRight size={14} /></button>
        <button className="profile-button" onClick={() => setSettingsOpen(true)}><span className="avatar">{data.settings.name.slice(0, 1).toUpperCase()}</span><span><strong>{data.settings.name}</strong><small>Personal account</small></span><Settings2 size={16} /></button>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu-button" onClick={() => setMobileMenu(true)} aria-label="Open menu"><Menu size={20} /></button><div className="breadcrumb"><span>Personal space</span><ChevronRight size={12} /><strong>{viewLabels[view]}</strong></div></div>
          <button className="global-search" onClick={() => setCommandOpen(true)}><Search size={15} /><span>Search anything…</span><kbd>⌘ K</kbd></button>
          <div className="topbar-actions">
            <button className={`sync-pill sync-${workspace.syncStatus}`} onClick={() => { void workspace.refresh(); showToast(workspace.online ? "Checking for the latest changes…" : "You're offline. Changes will sync when you reconnect."); }} title={syncLabel}>
              {workspace.syncStatus === "offline" ? <CloudOff size={13} /> : workspace.syncStatus === "syncing" ? <span className="spinner tiny" /> : <Cloud size={13} />}<span>{syncLabel}</span>
            </button>
            <div className="notification-wrap"><button className={`icon-button notification-button ${notificationsOpen ? "is-active" : ""}`} onClick={() => setNotificationsOpen(!notificationsOpen)} aria-label="Notifications"><Bell size={18} />{notificationCount > 0 && <i />}</button>{notificationsOpen && <div className="notification-popover"><div className="popover-heading"><strong>Your gentle nudges</strong><span>{notificationCount}</span></div>{openToday.slice(0, 3).map((task) => <button key={task.id} onClick={() => navigate("tasks")}><span className="notification-icon lime"><ListTodo size={14} /></span><div><strong>{task.title}</strong><small>{task.dueTime ? `Due at ${timeLabel(task.dueTime)}` : "Due today"}</small></div><ChevronRight size={13} /></button>)}{todayEvents.slice(0, 2).map((event) => <button key={event.id} onClick={() => navigate("home")}><span className="notification-icon purple"><CalendarDays size={14} /></span><div><strong>{event.title}</strong><small>{timeLabel(event.startTime)} · {event.location ?? "Scheduled"}</small></div><ChevronRight size={13} /></button>)}{notificationCount === 0 && <div className="notification-empty"><CheckCircle2 size={24} /><strong>You&apos;re all caught up.</strong><span>No nudges right now.</span></div>}{reminderPermission === "default" && <button className="reminder-enable" onClick={() => void enableReminders()}><Bell size={14} /><span><strong>Enable device reminders</strong><small>Get a nudge before tasks and events.</small></span><Plus size={14} /></button>}{reminderPermission === "denied" && <div className="reminder-denied">Device reminders are blocked in browser settings.</div>}<button className="popover-footer" onClick={() => { navigate("focus"); }}><Leaf size={13} />Take a wellbeing break<ArrowRightIcon /></button></div>}</div>
            <button className="topbar-avatar avatar" onClick={() => setSettingsOpen(true)} aria-label="Open settings">{data.settings.name.slice(0, 1).toUpperCase()}</button>
          </div>
        </header>

        <main className="main-content">
          {view === "home" && <Dashboard data={data} onNavigate={navigate} onCapture={openCapture} onAsk={() => setAssistantOpen(true)} onMutate={workspace.mutate} />}
          {view === "tasks" && <TasksView {...viewProps} />}
          {view === "schedule" && <ScheduleView {...viewProps} />}
          {view === "projects" && <ProjectsView {...viewProps} />}
          {view === "notes" && <NotesView {...viewProps} />}
          {view === "routines" && <RoutinesView {...viewProps} />}
          {view === "focus" && <FocusView {...viewProps} />}
          {view === "goals" && <GoalsView {...viewProps} />}
          <footer className="app-footer"><span><MomentumMark size={12} />Made for a calmer kind of progress.</span><span><ShieldDot />Offline-ready · Private by design</span></footer>
        </main>
      </div>

      <nav className="mobile-bottom-nav">{navItems.filter((item) => ["home", "tasks", "schedule", "notes", "focus"].includes(item.view)).map((item) => { const Icon = item.icon; return <button key={item.view} className={view === item.view ? "is-active" : ""} onClick={() => navigate(item.view)}><Icon size={19} /><span>{item.view === "notes" ? "Notes" : item.view === "focus" ? "Focus" : item.label}</span></button>; })}<button className="mobile-capture" onClick={() => openCapture("task")} aria-label="Quick capture"><Plus size={22} /></button></nav>

      {capture && <CaptureModal kind={capture.kind} initial={capture.initial} data={data} onClose={() => setCapture(null)} onMutate={workspace.mutate} onUpload={workspace.uploadFile} onSaved={showToast} />}
      {assistantOpen && <AssistantPanel data={data} onClose={() => setAssistantOpen(false)} onMutate={workspace.mutate} onNavigate={navigate} />}
      {commandOpen && <CommandPalette data={data} onClose={() => setCommandOpen(false)} onNavigate={navigate} onCapture={openCapture} />}
      {settingsOpen && <SettingsModal data={data} onClose={() => setSettingsOpen(false)} onMutate={workspace.mutate} onIntegrations={() => { setSettingsOpen(false); setIntegrationsOpen(true); }} />}
      {integrationsOpen && <IntegrationsModal data={data} onClose={() => setIntegrationsOpen(false)} onMutate={workspace.mutate} onSaved={showToast} />}
      {toast && <div className="toast" role="status"><span><Check size={14} strokeWidth={3} /></span>{toast}<button onClick={() => setToast("")} aria-label="Dismiss"><X size={14} /></button></div>}
    </div>
  );
}

function ArrowRightIcon() { return <ChevronRight size={13} />; }
function ShieldDot() { return <span className="shield-dot" />; }
