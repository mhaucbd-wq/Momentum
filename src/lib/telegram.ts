import { eq } from "drizzle-orm";
import { db } from "@/db";
import { integrations, tasks } from "@/db/schema";
import { dateKey } from "@/lib/date";

export async function sendTelegramToday(): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Add TELEGRAM_BOT_TOKEN on the server to send messages.");
  const [integration] = await db.select().from(integrations).where(eq(integrations.provider, "telegram")).limit(1);
  if (!integration || integration.status !== "connected" || !integration.account) throw new Error("Connect your Telegram chat first.");
  const rows = await db.select().from(tasks);
  const open = rows.filter((task) => task.status !== "done" && task.dueDate === dateKey());
  const text = open.length
    ? `Your Momentum snapshot\n\n${open.map((task) => `• ${task.title}`).join("\n")}\n\nOne thing at a time. You've got this.`
    : "Your Momentum snapshot\n\nNo open tasks today. Take a breath — you've earned some space.";
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: integration.account, text }),
  });
  if (!response.ok) throw new Error("Telegram could not deliver the summary. Check your chat connection.");
}
