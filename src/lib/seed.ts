import { db } from "@/db";
import {
  events,
  focusSessions,
  goals,
  integrations,
  notes,
  projects,
  routines,
  tasks,
  workspaceSettings,
} from "@/db/schema";
import { addDays, dateKey } from "@/lib/date";

let seedPromise: Promise<void> | null = null;

async function seed() {
  const existing = await db.select({ id: workspaceSettings.id }).from(workspaceSettings).limit(1);
  if (existing.length > 0) return;

  const today = dateKey();
  const tomorrow = dateKey(addDays(new Date(), 1));
  const friday = dateKey(addDays(new Date(), 3));

  const [personal, launch, learning] = await db
    .insert(projects)
    .values([
      {
        name: "Personal",
        description: "Health, habits, and the little things that matter.",
        color: "#c8f65a",
        dueDate: friday,
      },
      {
        name: "Website launch",
        description: "Ship the new portfolio and tell the world about it.",
        color: "#a99cff",
        dueDate: tomorrow,
      },
      {
        name: "Learning",
        description: "Build deep skills, one focused session at a time.",
        color: "#ffb86b",
        dueDate: friday,
      },
    ])
    .returning();

  await db.insert(tasks).values([
    { title: "Review the final homepage copy", projectId: launch.id, priority: "high", status: "progress", dueDate: today, dueTime: "10:30", duration: 45 },
    { title: "Morning movement & stretching", projectId: personal.id, priority: "medium", status: "done", dueDate: today, dueTime: "07:30", duration: 20, completedAt: new Date() },
    { title: "Prepare client presentation", projectId: launch.id, priority: "high", status: "done", dueDate: today, dueTime: "09:00", duration: 60, completedAt: new Date() },
    { title: "Read 20 pages of Atomic Habits", projectId: learning.id, priority: "low", status: "done", dueDate: today, dueTime: "21:00", duration: 25, completedAt: new Date() },
    { title: "Plan next week's content", projectId: launch.id, priority: "medium", status: "todo", dueDate: today, dueTime: "14:00", duration: 30 },
    { title: "Inbox zero & reply to priority emails", projectId: personal.id, priority: "low", status: "done", dueDate: today, dueTime: "11:30", duration: 20, completedAt: new Date() },
    { title: "Sketch onboarding flow", projectId: launch.id, priority: "medium", status: "done", dueDate: today, dueTime: "13:00", duration: 45, completedAt: new Date() },
    { title: "Book dentist appointment", projectId: personal.id, priority: "low", status: "done", dueDate: today, dueTime: "16:30", duration: 10, completedAt: new Date() },
    { title: "Practice Spanish vocabulary", projectId: learning.id, priority: "low", status: "done", dueDate: today, dueTime: "18:00", duration: 15, completedAt: new Date() },
    { title: "Outline the case study", projectId: launch.id, priority: "medium", status: "todo", dueDate: tomorrow, dueTime: "10:00", duration: 45 },
    { title: "Book a weekend hiking trail", projectId: personal.id, priority: "low", status: "todo", dueDate: addDays(new Date(), 2).toISOString().slice(0, 10), dueTime: "17:00", duration: 15 },
  ]);

  await db.insert(events).values([
    { title: "Team standup", date: today, startTime: "09:30", endTime: "09:45", type: "meeting", location: "Google Meet", color: "#a99cff" },
    { title: "Deep work · Homepage", date: today, startTime: "10:30", endTime: "12:00", type: "focus", location: "Focus mode", color: "#c8f65a" },
    { title: "Design sync", date: today, startTime: "14:30", endTime: "15:00", type: "meeting", location: "Studio room", color: "#ffb86b" },
    { title: "Evening walk", date: today, startTime: "18:30", endTime: "19:00", type: "personal", location: "Riverside park", color: "#7fd8c4" },
    { title: "Weekly review", date: tomorrow, startTime: "16:00", endTime: "16:30", type: "planning", location: "Momentum", color: "#c8f65a" },
  ]);

  await db.insert(notes).values([
    {
      title: "Website launch — final checklist",
      content: "Polish hero copy, test mobile navigation, compress imagery, and run one last accessibility pass.\n\nRemember: simple beats clever. The page should feel effortless.",
      color: "lime",
      pinned: true,
      updatedAt: new Date(),
    },
    {
      title: "Ideas worth exploring",
      content: "• A weekly ‘small wins’ newsletter\n• An offline-first reading list\n• A calmer way to plan the day\n• Turn customer interviews into a tiny playbook",
      color: "purple",
      pinned: true,
      updatedAt: new Date(Date.now() - 3600_000),
    },
    {
      title: "Morning pages",
      content: "Today feels spacious. I want to protect the first two hours for meaningful work and leave some room to wander.",
      color: "neutral",
      updatedAt: new Date(Date.now() - 86400_000),
    },
  ]);

  const yesterday = dateKey(addDays(new Date(), -1));
  const twoDaysAgo = dateKey(addDays(new Date(), -2));
  await db.insert(routines).values([
    { title: "Morning movement", icon: "sun", time: "07:30", days: [0, 1, 2, 3, 4, 5, 6], streak: 12, completions: [twoDaysAgo, yesterday, today] },
    { title: "Read 20 pages", icon: "book", time: "21:00", days: [0, 1, 2, 3, 4, 5, 6], streak: 8, completions: [yesterday, today] },
    { title: "Plan tomorrow", icon: "moon", time: "21:30", days: [0, 1, 2, 3, 4], streak: 5, completions: [yesterday] },
    { title: "No-phone first hour", icon: "phone", time: "07:00", days: [1, 2, 3, 4, 5], streak: 3, completions: [yesterday] },
  ]);

  await db.insert(goals).values([
    { title: "Launch my portfolio", description: "A thoughtful home for the work I'm proud of.", current: 78, target: 100, unit: "%", deadline: tomorrow, color: "#c8f65a" },
    { title: "Read 24 books", description: "Make space for a little more curiosity this year.", current: 11, target: 24, unit: "books", deadline: dateKey(new Date(new Date().getFullYear(), 11, 31)), color: "#a99cff" },
    { title: "Build a movement habit", description: "Move for at least 20 minutes, five days a week.", current: 42, target: 60, unit: "sessions", deadline: dateKey(addDays(new Date(), 45)), color: "#7fd8c4" },
  ]);

  await db.insert(integrations).values([
    { provider: "gmail", account: "", status: "disconnected", detail: "Turn priority emails into tasks without leaving your flow." },
    { provider: "telegram", account: "", status: "disconnected", detail: "Capture thoughts and get gentle reminders in your chat." },
  ]);

  await db.insert(focusSessions).values([
    { minutes: 50, label: "Deep work", completedAt: new Date(Date.now() - 86400_000) },
    { minutes: 25, label: "Reading", completedAt: new Date(Date.now() - 2 * 86400_000) },
    { minutes: 50, label: "Deep work", completedAt: new Date(Date.now() - 3 * 86400_000) },
  ]);

  await db.insert(workspaceSettings).values({ name: "Alex", focusGoal: 120, breakReminders: true, quietMode: false, reducedMotion: false, reminders: true });
}

export function ensureSeed(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seed().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}
