import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("pinterest_access_token")?.value;

  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    // Fetch all boards including secret ones
    let allBoards: unknown[] = [];
    let bookmark: string | null = null;

    do {
      const url = new URL("https://api.pinterest.com/v5/boards");
      url.searchParams.set("page_size", "100");
      url.searchParams.set("privacy", "ALL"); // includes secret boards
      if (bookmark) url.searchParams.set("bookmark", bookmark);

      const res = await fetch(url.toString(), {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) {
        const errData = await res.json();
        console.error("Pinterest boards error:", errData);
        return NextResponse.json({ error: errData.message || "Failed to fetch boards" }, { status: res.status });
      }

      const data = await res.json();
      allBoards = allBoards.concat(data.items || []);
      bookmark = data.bookmark || null;
    } while (bookmark);

    return NextResponse.json({ items: allBoards });
  } catch (err) {
    console.error("Boards fetch error:", err);
    return NextResponse.json({ error: "Server error fetching boards" }, { status: 500 });
  }
}
