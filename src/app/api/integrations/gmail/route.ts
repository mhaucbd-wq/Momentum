import { NextRequest, NextResponse } from "next/server";
import { gmailOAuthConfig } from "@/lib/gmail";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const config = gmailOAuthConfig();
  if (!config.configured) {
    return NextResponse.redirect(new URL("/?integration=gmail-setup#settings", request.url));
  }
  const state = crypto.randomUUID();
  const redirectUri = `${request.nextUrl.origin}/api/integrations/gmail/callback`;
  const account = request.nextUrl.searchParams.get("account") ?? "";
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", config.clientId!);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "https://www.googleapis.com/auth/gmail.metadata https://www.googleapis.com/auth/userinfo.email");
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("state", state);
  if (account) url.searchParams.set("login_hint", account);
  const response = NextResponse.redirect(url);
  response.cookies.set("momentum_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/integrations/gmail",
    maxAge: 600,
  });
  return response;
}
