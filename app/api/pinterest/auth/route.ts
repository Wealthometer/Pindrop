import { NextResponse } from "next/server";

export async function GET() {
  const clientId = process.env.PINTEREST_APP_ID;
  const redirectUri = process.env.PINTEREST_REDIRECT_URI || `${process.env.NEXT_PUBLIC_BASE_URL}/api/pinterest/callback`;

  if (!clientId) {
    return NextResponse.json({ error: "Pinterest App ID not configured. Add PINTEREST_APP_ID to .env.local" }, { status: 500 });
  }

  const scope = "boards:read,pins:read,user_accounts:read";
  const state = Math.random().toString(36).substring(2, 15);

  const authUrl = new URL("https://www.pinterest.com/oauth/");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", scope);
  authUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authUrl.toString());
  response.cookies.set("pinterest_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600,
  });

  return response;
}
