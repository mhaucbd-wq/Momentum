import { db } from "@/db";
import { notes, tasks } from "@/db/schema";
import { dateKey } from "@/lib/date";

export const dynamic = "force-dynamic";

interface TelegramUpdate {
  message?: { text?: string; chat?: { id?: number } };
}

export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "Telegram webhook is not configured." }, { status: 503 });
  if (request.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    const update = (await request.json()) as TelegramUpdate;
    const text = update.message?.text?.trim();
    const chatId = update.message?.chat?.id;
    if (!text || !chatId || !process.env.TELEGRAM_BOT_TOKEN) return Response.json({ ok: true });
    let reply = "Send `/task Buy groceries` to capture a task, or `/note A thought worth keeping` to save a note.";
    const taskMatch = text.match(/^\/(?:task|add)\s+(.+)$/i);
    const noteMatch = text.match(/^\/note\s+([\s\S]+)$/i);
    if (taskMatch) {
      const title = taskMatch[1].trim().slice(0, 240);
      await db.insert(tasks).values({ title, priority: "medium", status: "todo", dueDate: dateKey(), duration: 15 });
      reply = `Captured “${title}” for today.`;
    } else if (noteMatch) {
      const content = noteMatch[1].trim();
      const title = content.split(/\n|\. /)[0].slice(0, 80) || "Telegram note";
      await db.insert(notes).values({ title, content, color: "neutral" });
      reply = "Note saved to your Momentum vault.";
    } else if (/^\/today$/i.test(text)) {
      const todayTasks = await db.select().from(tasks);
      const open = todayTasks.filter((task) => task.status !== "done" && task.dueDate === dateKey());
      reply = open.length ? `Today's open tasks:\n${open.map((task) => `• ${task.title}`).join("\n")}` : "Your task list is clear today. Enjoy the space.";
    }
    await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: reply }),
    });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Telegram webhook failed", error);
    return Response.json({ error: "Could not process update." }, { status: 500 });
  }
}
