import { type NextRequest, NextResponse } from "next/server";
import {
  getPinterestBoardIdentity,
  normalizePinterestBoardUrl,
  parsePidgetsPins,
  parsePublicBoardHtml,
} from "@/lib/pinterest-public";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  let boardUrl = request.nextUrl.searchParams.get("url") || "";

  // Handle Pinterest short URLs (pin.it)
  if (boardUrl.includes("pin.it")) {
    try {
      const redirectResponse = await fetch(boardUrl, {
        method: "HEAD",
        redirect: "manual",
      });
      if (redirectResponse.status >= 300 && redirectResponse.status < 400) {
        boardUrl = redirectResponse.headers.get("location") || boardUrl;
      }
    } catch (error) {
      console.error("Error resolving pin.it URL:", error);
    }
  }

  const normalizedUrl = normalizePinterestBoardUrl(boardUrl);

  if (!normalizedUrl) {
    return NextResponse.json(
      { error: "Enter a valid public Pinterest board URL" },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(boardUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        Referer: "https://www.pinterest.com/",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      if (response.status === 404) {
        return NextResponse.json({ error: "Board not found or not public" }, { status: 404 });
      }

      return NextResponse.json(
        { error: `Pinterest returned ${response.status} for this board` },
        { status: response.status }
      );
    }

    const html = await response.text();

    // Check if Pinterest is showing a login page
    if (html.includes("Log in to see more") || html.includes("login") && html.includes("password")) {
      return NextResponse.json(
        { error: "This Pinterest board requires login to view. Please make sure the board is public." },
        { status: 403 }
      );
    }

    const parsed = parsePublicBoardHtml(html, boardUrl);

    console.log(`Parsed board: ${parsed.board.title}, items: ${parsed.items.length}`);

    if (parsed.items.length === 0) {
      console.log('Trying pidgets fallback...');
      const pidgetsResult = await fetchPidgetsBoard(boardUrl);
      if (pidgetsResult) {
        console.log(`Pidgets success: ${pidgetsResult.items.length} items`);
        return NextResponse.json(pidgetsResult);
      }

      console.log('Pidgets failed, returning 422');
      return NextResponse.json(
        {
          ...parsed,
          error: "No pins could be extracted from this board. Pinterest may have served a reduced page for this request.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Public Pinterest board fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch the public Pinterest board" },
      { status: 500 }
    );
  }
}

async function fetchPidgetsBoard(boardUrl: string) {
  const identity = getPinterestBoardIdentity(boardUrl);
  if (!identity) return null;

  const candidates = [
    `https://widgets.pinterest.com/v3/pidgets/boards/${encodeURIComponent(identity.username)}/${encodeURIComponent(identity.boardSlug)}/pins/`,
    `https://api.pinterest.com/v3/pidgets/boards/${encodeURIComponent(identity.username)}/${encodeURIComponent(identity.boardSlug)}/pins/`,
    `https://widgets.pinterest.com/v3/pidgets/boards/${encodeURIComponent(identity.username)}/${encodeURIComponent(identity.boardSlug)}/pins/?callback=PinDrop`,
    `https://api.pinterest.com/v3/pidgets/boards/${encodeURIComponent(identity.username)}/${encodeURIComponent(identity.boardSlug)}/pins/?callback=PinDrop`,
  ];

  for (const url of candidates) {
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0",
          Accept: "application/json,text/javascript,*/*;q=0.1",
          Referer: boardUrl,
        },
        cache: "no-store",
      });

      if (!response.ok) continue;

      const body = await response.text();
      const payload = parseMaybeJsonp(body);
      const parsed = parsePidgetsPins(payload, boardUrl);
      if (parsed) return parsed;
    } catch (error) {
      console.error("Pinterest pidgets fallback error:", error);
    }
  }

  return null;
}

function parseMaybeJsonp(body: string): unknown {
  const trimmed = body.trim();
  if (!trimmed) return null;

  try {
    return JSON.parse(trimmed);
  } catch {
    const jsonpMatch = trimmed.match(/^[^(]+\(([\s\S]+)\)\s*;?\s*$/);
    if (!jsonpMatch) return null;

    try {
      return JSON.parse(jsonpMatch[1]);
    } catch {
      return null;
    }
  }
}
