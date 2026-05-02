import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const token = cookieStore.get("pinterest_access_token")?.value;

  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const boardId = searchParams.get("boardId");

  if (!boardId) {
    return NextResponse.json({ error: "boardId is required" }, { status: 400 });
  }

  try {
    let allPins: unknown[] = [];
    let bookmark: string | null = null;

    do {
      const url = new URL(`https://api.pinterest.com/v5/boards/${boardId}/pins`);
      url.searchParams.set("page_size", "100");
      // Request full media fields
      url.searchParams.set("pin_metrics", "false");
      if (bookmark) url.searchParams.set("bookmark", bookmark);

      const res = await fetch(url.toString(), {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) {
        const errData = await res.json();
        return NextResponse.json({ error: errData.message || "Failed to fetch pins" }, { status: res.status });
      }

      const data = await res.json();
      allPins = allPins.concat(data.items || []);
      bookmark = data.bookmark || null;

      // Safety limit - stop at 500 pins to avoid very long requests
      if (allPins.length >= 500) break;
    } while (bookmark);

    return NextResponse.json({ items: allPins, total: allPins.length });
  } catch (err) {
    console.error("Pins fetch error:", err);
    return NextResponse.json({ error: "Server error fetching pins" }, { status: 500 });
  }
}
