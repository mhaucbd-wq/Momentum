import type { WorkspaceData } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { message?: string; workspace?: WorkspaceData };
    const message = body.message?.trim();
    if (!message) return Response.json({ error: "Ask Momentum anything." }, { status: 400 });
    const workspace = body.workspace;
    const today = new Date().toLocaleDateString("en-CA");
    const openTasks = workspace?.tasks.filter((task) => task.status !== "done" && task.dueDate === today) ?? [];
    const highPriority = openTasks.find((task) => task.priority === "high");
    const context = workspace
      ? `The user has ${openTasks.length} open tasks today. ${highPriority ? `Their highest priority is "${highPriority.title}".` : ""} They have ${workspace.routines.length} routines and ${workspace.goals.length} active goals.`
      : "";

    if (!process.env.OPENAI_API_KEY) {
      return Response.json({
        reply: `${context}\n\nStart with ${highPriority ? `“${highPriority.title}”` : "your most important task"}, protect one 50-minute focus block, and leave a little buffer between meetings. You can also tell me “add task …” and I'll capture it for you.`,
        source: "on-device",
      });
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
        instructions: `You are Momentum, a calm personal productivity agent. Be concise, warm, and practical. Never invent user data. ${context}`,
        input: message,
        max_output_tokens: 350,
        store: false,
      }),
    });
    if (!response.ok) throw new Error("AI service unavailable");
    const result = (await response.json()) as { output?: Array<{ content?: Array<{ type?: string; text?: string }> }> };
    const reply = result.output?.flatMap((item) => item.content ?? []).find((item) => item.type === "output_text")?.text;
    return Response.json({ reply: reply || "I'm here. Try asking for a plan, a summary, or capture a task.", source: "ai" });
  } catch {
    return Response.json({ reply: "I couldn't reach the AI service just now. Your workspace is safe — try a quick command like “plan my day” or “add task …”.", source: "fallback" });
  }
}
