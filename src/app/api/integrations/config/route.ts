import { gmailOAuthConfig } from "@/lib/gmail";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({
    gmail: gmailOAuthConfig().configured,
    telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN),
  });
}
