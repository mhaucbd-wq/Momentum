export type Priority = "high" | "medium" | "low";
export type TaskStatus = "todo" | "progress" | "done";
export type View = "home" | "tasks" | "schedule" | "projects" | "notes" | "routines" | "focus" | "goals";
export type Provider = "gmail" | "telegram";

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  status: string;
  dueDate: string | null;
}

export interface Task {
  id: string;
  title: string;
  projectId: string | null;
  priority: Priority;
  status: TaskStatus;
  dueDate: string | null;
  dueTime: string | null;
  duration: number;
  completedAt: string | null;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  type: string;
  location: string | null;
  color: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  color: string;
  pinned: boolean;
  updatedAt: string;
}

export interface Routine {
  id: string;
  title: string;
  icon: string;
  time: string;
  days: number[];
  streak: number;
  completions: string[];
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  unit: string;
  deadline: string | null;
  color: string;
}

export interface FileMeta {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

export interface Integration {
  id: string;
  provider: Provider;
  account: string;
  status: "connected" | "pending" | "disconnected";
  detail: string;
}

export interface FocusSession {
  id: string;
  minutes: number;
  label: string;
  completedAt: string;
}

export interface Settings {
  name: string;
  focusGoal: number;
  breakReminders: boolean;
  quietMode: boolean;
  reducedMotion: boolean;
  reminders: boolean;
}

export interface WorkspaceData {
  projects: Project[];
  tasks: Task[];
  events: CalendarEvent[];
  notes: Note[];
  routines: Routine[];
  goals: Goal[];
  files: FileMeta[];
  integrations: Integration[];
  focusSessions: FocusSession[];
  settings: Settings;
}

export interface ActionRequest {
  action: string;
  payload?: Record<string, unknown>;
}

export type SyncStatus = "synced" | "syncing" | "offline" | "pending";
