import { eq } from "drizzle-orm";
import { db } from "@/db";
import { integrations, tasks } from "@/db/schema";
import { dateKey } from "@/lib/date";

interface GmailTokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

export function gmailOAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return { configured: Boolean(clientId && clientSecret), clientId, clientSecret };
}

export async function getGmailAccessToken(): Promise<string | null> {
  const [integration] = await db.select().from(integrations).where(eq(integrations.provider, "gmail")).limit(1);
  if (!integration?.config.access_token) return null;
  const expiresAt = Number(integration.config.expires_at ?? 0);
  if (expiresAt > Date.now() + 60_000) return integration.config.access_token;
  if (!integration.config.refresh_token || !gmailOAuthConfig().configured) return null;

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: integration.config.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  if (!response.ok) return null;
  const token = (await response.json()) as GmailTokenResponse;
  if (!token.access_token) return null;
  await db.update(integrations).set({
    config: {
      ...integration.config,
      access_token: token.access_token,
      expires_at: String(Date.now() + (token.expires_in ?? 3600) * 1000),
    },
    updatedAt: new Date(),
  }).where(eq(integrations.id, integration.id));
  return token.access_token;
}

export async function syncPriorityGmail(): Promise<{ count: number; email: string }> {
  const token = await getGmailAccessToken();
  if (!token) throw new Error("Gmail is not authorized. Reconnect your Google account.");
  const listResponse = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=5&q=is%3Aunread%20category%3Aprimary%20newer_than%3A7d", {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!listResponse.ok) throw new Error("Gmail could not be reached. Please try again.");
  const list = (await listResponse.json()) as { messages?: Array<{ id: string }> };
  const existing = await db.select({ title: tasks.title }).from(tasks);
  const existingTitles = new Set(existing.map((task) => task.title));
  let count = 0;
  for (const message of list.messages ?? []) {
    const detailResponse = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${message.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!detailResponse.ok) continue;
    const detail = (await detailResponse.json()) as { payload?: { headers?: Array<{ name: string; value: string }> } };
    const headers = detail.payload?.headers ?? [];
    const subject = headers.find((header) => header.name.toLowerCase() === "subject")?.value ?? "New email";
    const title = `Email: ${subject}`.slice(0, 240);
    if (existingTitles.has(title)) continue;
    await db.insert(tasks).values({ title, priority: "medium", status: "todo", dueDate: dateKey(), duration: 15 });
    existingTitles.add(title);
    count += 1;
  }
  const [integration] = await db.select().from(integrations).where(eq(integrations.provider, "gmail")).limit(1);
  if (integration) {
    await db.update(integrations).set({ detail: count ? `${count} priority email${count > 1 ? "s" : ""} captured as tasks.` : "You're all caught up — no new priority emails.", updatedAt: new Date() }).where(eq(integrations.id, integration.id));
  }
  return { count, email: integration?.account ?? "" };
}
