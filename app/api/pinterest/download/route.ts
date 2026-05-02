import { NextRequest, NextResponse } from "next/server";

interface PinDownload {
  id: string;
  title: string;
  imageUrl?: string;
  videoUrl?: string | null;
  type: string;
}

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { pins, boardName }: { pins: PinDownload[]; boardName: string } = await request.json();

    if (!pins || pins.length === 0) {
      return NextResponse.json({ error: "No pins provided" }, { status: 400 });
    }

    // Dynamically import JSZip
    const JSZip = (await import("jszip")).default;
    const zip = new JSZip();
    const folder = zip.folder(boardName.replace(/[^a-z0-9]/gi, "_").toLowerCase()) || zip;

    let successCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < pins.length; i++) {
      const pin = pins[i];
      const downloadUrl = pin.type === "video" && pin.videoUrl ? pin.videoUrl : pin.imageUrl;

      if (!downloadUrl) {
        errors.push(`Pin ${pin.id}: no media URL`);
        continue;
      }

      try {
        const mediaRes = await fetch(downloadUrl, {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; PinDrop/1.0)" },
        });

        if (!mediaRes.ok) {
          errors.push(`Pin ${pin.id}: fetch failed (${mediaRes.status})`);
          continue;
        }

        const buffer = await mediaRes.arrayBuffer();
        const contentType = mediaRes.headers.get("content-type") || "";

        // Determine file extension
        let ext = "jpg";
        if (contentType.includes("png")) ext = "png";
        else if (contentType.includes("gif")) ext = "gif";
        else if (contentType.includes("webp")) ext = "webp";
        else if (contentType.includes("mp4")) ext = "mp4";
        else if (contentType.includes("video")) ext = "mp4";
        else if (downloadUrl.includes(".png")) ext = "png";
        else if (downloadUrl.includes(".gif")) ext = "gif";
        else if (downloadUrl.includes(".webp")) ext = "webp";
        else if (downloadUrl.includes(".mp4")) ext = "mp4";

        const safeName = (pin.title || pin.id).replace(/[^a-z0-9]/gi, "_").slice(0, 50);
        const filename = `${String(i + 1).padStart(4, "0")}_${safeName}.${ext}`;

        folder.file(filename, buffer);
        successCount++;
      } catch (pinErr) {
        errors.push(`Pin ${pin.id}: ${pinErr}`);
      }
    }

    if (successCount === 0) {
      return NextResponse.json({ error: "No files could be downloaded", details: errors }, { status: 500 });
    }

    // Generate ZIP
    const zipBuffer = await zip.generateAsync({
      type: "nodebuffer",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    });

    return new NextResponse(zipBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${boardName.replace(/[^a-z0-9]/gi, "_")}-${Date.now()}.zip"`,
        "X-Download-Count": String(successCount),
        "X-Error-Count": String(errors.length),
      },
    });
  } catch (err) {
    console.error("Download error:", err);
    return NextResponse.json({ error: "Server error creating ZIP" }, { status: 500 });
  }
}
