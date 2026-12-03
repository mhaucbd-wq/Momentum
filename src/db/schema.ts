import {
  boolean,
  date,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description").notNull().default(""),
  color: varchar("color", { length: 24 }).notNull().default("#c8f65a"),
  status: varchar("status", { length: 24 }).notNull().default("active"),
  dueDate: date("due_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const tasks = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 240 }).notNull(),
  projectId: uuid("project_id").references(() => projects.id, { onDelete: "set null" }),
  priority: varchar("priority", { length: 12 }).notNull().default("medium"),
  status: varchar("status", { length: 16 }).notNull().default("todo"),
  dueDate: date("due_date"),
  dueTime: varchar("due_time", { length: 8 }),
  duration: integer("duration").notNull().default(30),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const events = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 180 }).notNull(),
  date: date("date").notNull(),
  startTime: varchar("start_time", { length: 8 }).notNull(),
  endTime: varchar("end_time", { length: 8 }).notNull(),
  type: varchar("type", { length: 24 }).notNull().default("focus"),
  location: varchar("location", { length: 180 }),
  color: varchar("color", { length: 24 }).notNull().default("#c8f65a"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const notes = pgTable("notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 180 }).notNull(),
  content: text("content").notNull().default(""),
  color: varchar("color", { length: 24 }).notNull().default("lime"),
  pinned: boolean("pinned").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const routines = pgTable("routines", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 120 }).notNull(),
  icon: varchar("icon", { length: 24 }).notNull().default("sparkles"),
  time: varchar("time", { length: 8 }).notNull().default("07:00"),
  days: jsonb("days").$type<number[]>().notNull().default([1, 2, 3, 4, 5]),
  streak: integer("streak").notNull().default(0),
  completions: jsonb("completions").$type<string[]>().notNull().default([]),
});

export const goals = pgTable("goals", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 180 }).notNull(),
  description: text("description").notNull().default(""),
  current: integer("current").notNull().default(0),
  target: integer("target").notNull().default(100),
  unit: varchar("unit", { length: 40 }).notNull().default("%"),
  deadline: date("deadline"),
  color: varchar("color", { length: 24 }).notNull().default("#c8f65a"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const files = pgTable("files", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 240 }).notNull(),
  mimeType: varchar("mime_type", { length: 160 }).notNull().default("application/octet-stream"),
  size: integer("size").notNull(),
  data: text("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const integrations = pgTable("integrations", {
  id: uuid("id").defaultRandom().primaryKey(),
  provider: varchar("provider", { length: 24 }).notNull().unique(),
  account: varchar("account", { length: 180 }).notNull().default(""),
  status: varchar("status", { length: 24 }).notNull().default("disconnected"),
  detail: text("detail").notNull().default(""),
  config: jsonb("config").$type<Record<string, string>>().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const focusSessions = pgTable("focus_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  minutes: integer("minutes").notNull(),
  label: varchar("label", { length: 120 }).notNull().default("Deep work"),
  completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
});

export const workspaceSettings = pgTable("workspace_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 80 }).notNull().default("Alex"),
  focusGoal: integer("focus_goal").notNull().default(120),
  breakReminders: boolean("break_reminders").notNull().default(true),
  quietMode: boolean("quiet_mode").notNull().default(false),
  reducedMotion: boolean("reduced_motion").notNull().default(false),
  reminders: boolean("reminders").notNull().default(true),
  onboarded: boolean("onboarded").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
