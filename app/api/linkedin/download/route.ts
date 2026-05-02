import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const body = await request.json();

  // If this is a direct file download request
  if (body.downloadUrl) {
    return handleFileDownload(body.downloadUrl, body.filename);
  }

  // Otherwise fetch and parse the post
  return handlePostFetch(body.url);
}

async function handleFileDownload(downloadUrl: string, filename: string) {
  try {
    const res = await fetch(downloadUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": "https://www.linkedin.com/",
      },
    });

    if (!res.ok) {
      return NextResponse.json({ error: `Failed to download file: ${res.status}` }, { status: 500 });
    }

    const buffer = await res.arrayBuffer();
    const contentType = res.headers.get("content-type") || "application/octet-stream";

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to proxy download" }, { status: 500 });
  }
}

async function handlePostFetch(postUrl: string) {
  if (!postUrl || !postUrl.includes("linkedin.com")) {
    return NextResponse.json({ error: "Invalid LinkedIn URL" }, { status: 400 });
  }

  try {
    // Fetch the LinkedIn page HTML
    const res = await fetch(postUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
        "Accept-Encoding": "gzip, deflate, br",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
      },
    });

    if (!res.ok) {
      // LinkedIn often requires auth. Return a helpful error with instructions.
      if (res.status === 401 || res.status === 403 || res.status === 999) {
        return NextResponse.json({
          error: "LinkedIn requires authentication for this post. Try opening the post in browser first, then right-click the media to save directly.",
          requiresAuth: true,
          type: "unknown",
          mediaItems: [],
        }, { status: 403 });
      }
      throw new Error(`LinkedIn returned ${res.status}`);
    }

    const html = await res.text();

    // Extract media from HTML
    const result = parseLinkedInHTML(html);

    if (result.mediaItems.length === 0) {
      // Try oEmbed as fallback
      const oembedData = await tryOEmbed(postUrl);
      if (oembedData) {
        return NextResponse.json(oembedData);
      }

      return NextResponse.json({
        ...result,
        error: "No downloadable media found. This post may require LinkedIn login, or the content may be text-only.",
        hint: "For video posts, try right-clicking the video on LinkedIn and 'Save video as'.",
      });
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("LinkedIn fetch error:", error);
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to fetch LinkedIn post",
      mediaItems: [],
      type: "unknown",
    }, { status: 500 });
  }
}

function parseLinkedInHTML(html: string) {
  const mediaItems: Array<{ url: string; type: "image" | "video"; filename: string }> = [];
  let author = "";
  let content = "";
  let thumbnailUrl = "";
  let type: "single_image" | "single_video" | "carousel" | "unknown" = "unknown";

  // Extract author from meta tags
  const authorMatch = html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i)
    || html.match(/<meta[^>]+name="author"[^>]+content="([^"]+)"/i);
  if (authorMatch) author = decodeHTMLEntities(authorMatch[1]);

  // Extract content / description
  const descMatch = html.match(/<meta[^>]+property="og:description"[^>]+content="([^"]+)"/i)
    || html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i);
  if (descMatch) content = decodeHTMLEntities(descMatch[1]);

  // Extract OG image
  const ogImageMatch = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i)
    || html.match(/<meta[^>]+name="og:image"[^>]+content="([^"]+)"/i);
  if (ogImageMatch) thumbnailUrl = decodeHTMLEntities(ogImageMatch[1]);

  // Extract OG video
  const ogVideoMatch = html.match(/<meta[^>]+property="og:video(?::url)?"[^>]+content="([^"]+)"/i)
    || html.match(/<meta[^>]+name="og:video"[^>]+content="([^"]+)"/i);

  if (ogVideoMatch) {
    const videoUrl = decodeHTMLEntities(ogVideoMatch[1]);
    if (videoUrl && (videoUrl.includes(".mp4") || videoUrl.includes("video"))) {
      mediaItems.push({
        url: videoUrl,
        type: "video",
        filename: `linkedin-video-${Date.now()}.mp4`,
      });
      type = "single_video";
    }
  }

  // Extract images from JSON-LD
  const jsonLdMatches = html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi);
  for (const match of jsonLdMatches) {
    try {
      const jsonData = JSON.parse(match[1]);
      if (jsonData.image) {
        const images = Array.isArray(jsonData.image) ? jsonData.image : [jsonData.image];
        images.forEach((img: unknown, i: number) => {
          const url = typeof img === "string"
            ? img
            : typeof img === "object" && img !== null
              ? stringFromUnknown((img as Record<string, unknown>).url) || stringFromUnknown((img as Record<string, unknown>).contentUrl)
              : "";
          if (url && url.startsWith("http")) {
            const ext = url.includes(".png") ? "png" : url.includes(".gif") ? "gif" : "jpg";
            mediaItems.push({ url, type: "image", filename: `linkedin-image-${i + 1}.${ext}` });
          }
        });
      }
      const videoContentUrl = getVideoContentUrl(jsonData);
      if (videoContentUrl) {
        mediaItems.push({
          url: videoContentUrl,
          type: "video",
          filename: `linkedin-video-${Date.now()}.mp4`,
        });
      }
    } catch {}
  }

  // Extract high-res images from data attributes
  const dataSrcMatches = html.matchAll(/data-delayed-url="(https:\/\/media\.licdn\.com[^"]+)"/g);
  for (const match of dataSrcMatches) {
    const url = decodeHTMLEntities(match[1]);
    if (!mediaItems.find(m => m.url === url)) {
      const ext = url.includes("png") ? "png" : "jpg";
      mediaItems.push({ url, type: "image", filename: `linkedin-image-${mediaItems.length + 1}.${ext}` });
    }
  }

  // Extract LinkedIn media CDN images
  const linkedinMediaMatches = html.matchAll(/https:\/\/media\.licdn\.com\/dms\/image\/[^"'\s>]+/g);
  const seenUrls = new Set(mediaItems.map(m => m.url));
  for (const match of linkedinMediaMatches) {
    let url = match[0];
    // Decode HTML entities in URL
    url = url.replace(/&amp;/g, "&");
    if (!seenUrls.has(url) && !url.includes("profile") && !url.includes("logo")) {
      const ext = url.includes("png") ? "png" : "jpg";
      mediaItems.push({ url, type: "image", filename: `linkedin-img-${mediaItems.length + 1}.${ext}` });
      seenUrls.add(url);
    }
  }

  // If we only got OG image and no other media, add it
  if (mediaItems.length === 0 && thumbnailUrl && thumbnailUrl.startsWith("http")) {
    const ext = thumbnailUrl.includes("png") ? "png" : "jpg";
    mediaItems.push({ url: thumbnailUrl, type: "image", filename: `linkedin-image-1.${ext}` });
  }

  // Determine final type
  if (type === "unknown") {
    const hasVideo = mediaItems.some(m => m.type === "video");
    if (hasVideo) type = "single_video";
    else if (mediaItems.length > 1) type = "carousel";
    else if (mediaItems.length === 1) type = "single_image";
  }

  // Deduplicate
  const unique = Array.from(new Map(mediaItems.map(m => [m.url, m])).values());

  return { type, author, content, mediaItems: unique, thumbnailUrl };
}

async function tryOEmbed(postUrl: string) {
  try {
    const oembedUrl = `https://www.linkedin.com/oembed?url=${encodeURIComponent(postUrl)}`;
    const res = await fetch(oembedUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!res.ok) return null;
    const data = await res.json();

    if (data.thumbnail_url) {
      return {
        type: "single_image",
        author: data.author_name || "",
        content: data.title || "",
        thumbnailUrl: data.thumbnail_url,
        mediaItems: [{
          url: data.thumbnail_url,
          type: "image" as const,
          filename: "linkedin-thumbnail.jpg",
        }],
      };
    }
    return null;
  } catch {
    return null;
  }
}

function decodeHTMLEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stringFromUnknown(value: unknown) {
  return typeof value === "string" ? value : "";
}

function getVideoContentUrl(value: unknown) {
  if (!value || typeof value !== "object") return "";
  const video = (value as { video?: { contentUrl?: unknown } }).video;
  return stringFromUnknown(video?.contentUrl);
}
