import { and, eq } from "drizzle-orm";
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
} from "@/db/schema";
import { dateKey } from "@/lib/date";
import { syncPriorityGmail } from "@/lib/gmail";
import { sendTelegramToday } from "@/lib/telegram";
import { getWorkspaceData, updateSettings } from "@/lib/workspace";

export const dynamic = "force-dynamic";

type Payload = Record<string, unknown>;

function text(payload: Payload, key: string, fallback = ""): string {
  const value = payload[key];
  return typeof value === "string" ? value.trim() : fallback;
}

function number(payload: Payload, key: string, fallback = 0): number {
  const value = Number(payload[key]);
  return Number.isFinite(value) ? value : fallback;
}

function nullableText(payload: Payload, key: string): string | null {
  return text(payload, key) || null;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { action?: string; payload?: Payload };
    const action = body.action;
    const payload = body.payload ?? {};
    if (!action) return Response.json({ error: "An action is required." }, { status: 400 });

    switch (action) {
      case "task.create": {
        const title = text(payload, "title");
        if (!title) return Response.json({ error: "Give your task a name." }, { status: 400 });
        await db.insert(tasks).values({
          title,
          projectId: nullableText(payload, "projectId"),
          priority: ["high", "medium", "low"].includes(text(payload, "priority")) ? text(payload, "priority") : "medium",
          status: "todo",
          dueDate: nullableText(payload, "dueDate") ?? dateKey(),
          dueTime: nullableText(payload, "dueTime"),
          duration: Math.max(5, number(payload, "duration", 30)),
        });
        break;
      }
      case "task.update": {
        const id = text(payload, "id");
        if (!id) return Response.json({ error: "Task not found." }, { status: 400 });
        const status = text(payload, "status");
        const patch: Record<string, unknown> = {};
        if (text(payload, "title")) patch.title = text(payload, "title");
        if (["todo", "progress", "done"].includes(status)) patch.status = status;
        if (["high", "medium", "low"].includes(text(payload, "priority"))) patch.priority = text(payload, "priority");
        if (payload.dueDate !== undefined) patch.dueDate = nullableText(payload, "dueDate");
        if (payload.dueTime !== undefined) patch.dueTime = nullableText(payload, "dueTime");
        if (payload.projectId !== undefined) patch.projectId = nullableText(payload, "projectId");
        if (payload.duration !== undefined) patch.duration = Math.max(5, number(payload, "duration", 30));
        if (status === "done") patch.completedAt = new Date();
        if (status && status !== "done") patch.completedAt = null;
        if (Object.keys(patch).length) await db.update(tasks).set(patch).where(eq(tasks.id, id));
        break;
      }
      case "task.delete":
        await db.delete(tasks).where(eq(tasks.id, text(payload, "id")));
        break;
      case "note.create": {
        const title = text(payload, "title") || "Untitled note";
        await db.insert(notes).values({
          title,
          content: text(payload, "content"),
          color: text(payload, "color", "lime"),
          pinned: Boolean(payload.pinned),
        });
        break;
      }
      case "note.update": {
        const patch: Record<string, unknown> = { updatedAt: new Date() };
        if (payload.title !== undefined) patch.title = text(payload, "title") || "Untitled note";
        if (payload.content !== undefined) patch.content = text(payload, "content");
        if (payload.color !== undefined) patch.color = text(payload, "color", "lime");
        if (payload.pinned !== undefined) patch.pinned = Boolean(payload.pinned);
        await db.update(notes).set(patch).where(eq(notes.id, text(payload, "id")));
        break;
      }
      case "note.delete":
        await db.delete(notes).where(eq(notes.id, text(payload, "id")));
        break;
      case "event.create": {
        const title = text(payload, "title");
        if (!title) return Response.json({ error: "Give your event a name." }, { status: 400 });
        await db.insert(events).values({
          title,
          date: text(payload, "date", dateKey()),
          startTime: text(payload, "startTime", "09:00"),
          endTime: text(payload, "endTime", "09:30"),
          type: text(payload, "type", "focus"),
          location: nullableText(payload, "location"),
          color: text(payload, "color", "#c8f65a"),
        });
        break;
      }
      case "event.delete":
        await db.delete(events).where(eq(events.id, text(payload, "id")));
        break;
      case "routine.toggle": {
        const id = text(payload, "id");
        const day = text(payload, "date", dateKey());
        const routine = await db.select().from(routines).where(eq(routines.id, id)).limit(1);
        if (routine[0]) {
          const has = routine[0].completions.includes(day);
          const completions = has ? routine[0].completions.filter((item) => item !== day) : [...routine[0].completions, day];
          await db.update(routines).set({ completions, streak: Math.max(0, routine[0].streak + (has ? -1 : 1)) }).where(eq(routines.id, id));
        }
        break;
      }
      case "routine.create": {
        const title = text(payload, "title");
        if (!title) return Response.json({ error: "Give your routine a name." }, { status: 400 });
        const days = Array.isArray(payload.days) ? payload.days.map(Number).filter((day) => day >= 0 && day <= 6) : [1, 2, 3, 4, 5];
        await db.insert(routines).values({
          title,
          icon: text(payload, "icon", "sparkles"),
          time: text(payload, "time", "07:00"),
          days: days.length ? days : [1, 2, 3, 4, 5],
          streak: 0,
          completions: [],
        });
        break;
      }
      case "goal.update": {
        const id = text(payload, "id");
        const goal = await db.select().from(goals).where(eq(goals.id, id)).limit(1);
        if (goal[0]) {
          const current = Math.min(goal[0].target, Math.max(0, number(payload, "current", goal[0].current)));
          await db.update(goals).set({ current }).where(eq(goals.id, id));
        }
        break;
      }
      case "goal.create": {
        const title = text(payload, "title");
        if (!title) return Response.json({ error: "Give your goal a name." }, { status: 400 });
        await db.insert(goals).values({
          title,
          description: text(payload, "description"),
          current: 0,
          target: Math.max(1, number(payload, "target", 100)),
          unit: text(payload, "unit", "%"),
          deadline: nullableText(payload, "deadline"),
          color: text(payload, "color", "#c8f65a"),
        });
        break;
      }
      case "project.create": {
        const name = text(payload, "name");
        if (!name) return Response.json({ error: "Give your project a name." }, { status: 400 });
        await db.insert(projects).values({
          name,
          description: text(payload, "description"),
          color: text(payload, "color", "#c8f65a"),
          dueDate: nullableText(payload, "dueDate"),
        });
        break;
      }
      case "focus.complete":
        await db.insert(focusSessions).values({
          minutes: Math.max(1, number(payload, "minutes", 25)),
          label: text(payload, "label", "Deep work"),
        });
        break;
      case "settings.update":
        await updateSettings({
          name: text(payload, "name", "Alex"),
          focusGoal: Math.max(15, number(payload, "focusGoal", 120)),
          breakReminders: payload.breakReminders !== false,
          quietMode: Boolean(payload.quietMode),
          reducedMotion: Boolean(payload.reducedMotion),
          reminders: payload.reminders !== false,
        });
        break;
      case "integration.connect": {
        const provider = text(payload, "provider");
        const account = text(payload, "account");
        if (!["gmail", "telegram"].includes(provider) || !account) {
          return Response.json({ error: "Choose a provider and enter an account." }, { status: 400 });
        }
        let status = "pending";
        let detail = "Account saved. One-time server authorization is needed to enable live sync.";
        if (provider === "gmail" && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
          detail = "Account saved. Finish Google authorization from your workspace settings to enable live sync.";
        }
        if (provider === "telegram" && process.env.TELEGRAM_BOT_TOKEN) {
          try {
            const response = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/getChat`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ chat_id: account }),
              cache: "no-store",
            });
            const result = (await response.json()) as { ok?: boolean; result?: { first_name?: string; username?: string; title?: string } };
            if (response.ok && result.ok) {
              status = "connected";
              detail = `Connected as ${result.result?.title ?? result.result?.first_name ?? result.result?.username ?? account}. Ready for captures.`;
            } else {
              detail = "Bot token is configured, but this chat could not be verified. Start a conversation with your bot and try again.";
            }
          } catch {
            detail = "Account saved. Telegram could not be reached right now; we'll keep the connection pending.";
          }
        } else if (provider === "telegram") {
          detail = "Account saved. Add TELEGRAM_BOT_TOKEN on the server, then retry to verify this chat.";
        }
        await db.insert(integrations).values({ provider, account, status, detail }).onConflictDoUpdate({
          target: integrations.provider,
          set: { account, status, detail, updatedAt: new Date() },
        });
        break;
      }
      case "integration.disconnect":
        await db.update(integrations).set({ status: "disconnected", account: "", config: {}, detail: "Not connected. Reconnect whenever you're ready.", updatedAt: new Date() }).where(and(eq(integrations.provider, text(payload, "provider"))));
        break;
      case "gmail.sync": {
        const result = await syncPriorityGmail();
        return Response.json({ ...(await getWorkspaceData()), syncResult: result });
      }
      case "telegram.summary":
        await sendTelegramToday();
        break;
      default:
        return Response.json({ error: "Unknown action." }, { status: 400 });
    }

    return Response.json(await getWorkspaceData());
  } catch (error) {
    console.error("Workspace action failed", error);
    return Response.json({ error: "Something went wrong while saving. Please try again." }, { status: 500 });
  }
}
