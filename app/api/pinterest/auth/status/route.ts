import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("pinterest_access_token");
  return NextResponse.json({ isLoggedIn: !!token?.value });
}
