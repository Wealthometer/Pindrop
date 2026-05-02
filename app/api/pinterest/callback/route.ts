import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

  if (error) {
    return NextResponse.redirect(`${baseUrl}/pinterest?error=${encodeURIComponent(error)}`);
  }

  const cookieStore = await cookies();
  const savedState = cookieStore.get("pinterest_oauth_state")?.value;

  if (!state || state !== savedState) {
    return NextResponse.redirect(`${baseUrl}/pinterest?error=invalid_state`);
  }

  if (!code) {
    return NextResponse.redirect(`${baseUrl}/pinterest?error=no_code`);
  }

  try {
    const clientId = process.env.PINTEREST_APP_ID!;
    const clientSecret = process.env.PINTEREST_APP_SECRET!;
    const redirectUri = process.env.PINTEREST_REDIRECT_URI || `${baseUrl}/api/pinterest/callback`;

    const tokenRes = await fetch("https://api.pinterest.com/v5/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      }),
    });

    const tokenData = await tokenRes.json();

    if (!tokenRes.ok || !tokenData.access_token) {
      console.error("Pinterest token error:", tokenData);
      return NextResponse.redirect(`${baseUrl}/pinterest?error=token_failed`);
    }

    const response = NextResponse.redirect(`${baseUrl}/pinterest?connected=true`);
    response.cookies.set("pinterest_access_token", tokenData.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: tokenData.expires_in || 86400,
    });
    response.cookies.delete("pinterest_oauth_state");

    return response;
  } catch (err) {
    console.error("Pinterest callback error:", err);
    return NextResponse.redirect(`${baseUrl}/pinterest?error=server_error`);
  }
}
