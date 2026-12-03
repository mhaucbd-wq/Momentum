import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { integrations } from "@/db/schema";
import { gmailOAuthConfig } from "@/lib/gmail";

export const dynamic = "force-dynamic";

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const storedState = request.cookies.get("momentum_oauth_state")?.value;
  const config = gmailOAuthConfig();
  if (!code || !state || !storedState || state !== storedState || !config.configured) {
    return NextResponse.redirect(new URL("/?integration=gmail-error#settings", request.url));
  }
  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: config.clientId!,
        client_secret: config.clientSecret!,
        redirect_uri: `${request.nextUrl.origin}/api/integrations/gmail/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenResponse.ok) throw new Error("Token exchange failed");
    const token = (await tokenResponse.json()) as TokenResponse;
    if (!token.access_token) throw new Error("No access token");
    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${token.access_token}` },
      cache: "no-store",
    });
    const profile = (await profileResponse.json()) as { email?: string };
    await db.insert(integrations).values({
      provider: "gmail",
      account: profile.email ?? "Google account",
      status: "connected",
      detail: "Gmail is connected. Sync priority emails whenever you're ready.",
      config: {
        access_token: token.access_token,
        refresh_token: token.refresh_token ?? "",
        expires_at: String(Date.now() + (token.expires_in ?? 3600) * 1000),
      },
    }).onConflictDoUpdate({
      target: integrations.provider,
      set: {
        account: profile.email ?? "Google account",
        status: "connected",
        detail: "Gmail is connected. Sync priority emails whenever you're ready.",
        config: {
          access_token: token.access_token,
          refresh_token: token.refresh_token ?? "",
          expires_at: String(Date.now() + (token.expires_in ?? 3600) * 1000),
        },
        updatedAt: new Date(),
      },
    });
    const response = NextResponse.redirect(new URL("/?integration=gmail-connected#settings", request.url));
    response.cookies.delete("momentum_oauth_state");
    return response;
  } catch (error) {
    console.error("Gmail authorization failed", error);
    return NextResponse.redirect(new URL("/?integration=gmail-error#settings", request.url));
  }
}
