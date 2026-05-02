import { load } from "cheerio";

export interface PublicBoardPin {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  videoUrl?: string | null;
  type: "image" | "video";
  pinUrl: string;
}

export interface PublicBoardResult {
  board: {
    title: string;
    description: string;
    url: string;
    author?: string;
    pinCountLabel?: string;
  };
  items: PublicBoardPin[];
}

export interface PinterestBoardIdentity {
  username: string;
  boardSlug: string;
}

export function normalizePinterestBoardUrl(input: string): string | null {
  try {
    const url = new URL(input.trim());
    if (!url.hostname.includes("pinterest.")) return null;

    const segments = url.pathname.split("/").filter(Boolean);
    if (segments.length < 2 || segments[0] === "pin") return null;

    url.protocol = "https:";
    url.hash = "";
    url.search = "";
    url.pathname = `/${segments[0]}/${segments[1]}/`;

    return url.toString();
  } catch {
    return null;
  }
}

export function getPinterestBoardIdentity(input: string): PinterestBoardIdentity | null {
  try {
    const url = new URL(input.trim());
    if (!url.hostname.includes("pinterest.")) return null;

    const segments = url.pathname.split("/").filter(Boolean);
    if (segments.length < 2 || segments[0] === "pin") return null;

    return {
      username: decodeURIComponent(segments[0]),
      boardSlug: decodeURIComponent(segments[1]),
    };
  } catch {
    return null;
  }
}

export function parsePublicBoardHtml(html: string, boardUrl: string): PublicBoardResult {
  const $ = load(html);
  const boardTitle = firstNonEmpty([
    $('meta[property="og:title"]').attr("content"),
    $("title").text(),
    $("h1").first().text(),
  ]) || "Pinterest Board";

  const boardDescription = firstNonEmpty([
    $('meta[property="og:description"]').attr("content"),
    $('meta[name="description"]').attr("content"),
  ]) || "";

  const author = firstNonEmpty([
    $('meta[name="pinterestapp:owner"]').attr("content"),
    extractAuthorFromTitle(boardTitle),
  ]);

  const pinCountLabel = extractPinCountLabel($.text());
  const pins = new Map<string, PublicBoardPin>();

  $("a[href*='/pin/']").each((_, element) => {
    const anchor = $(element);
    const normalizedPinUrl = normalizePinUrl(anchor.attr("href"));
    if (!normalizedPinUrl) return;

    const pinId = extractPinId(normalizedPinUrl);
    if (!pinId) return;

    const image = anchor.find("img").first();
    const imageUrl = extractBestImageUrl(image);
    const title = firstNonEmpty([
      anchor.attr("aria-label"),
      image.attr("alt"),
      image.attr("title"),
    ]) || `Pin ${pinId}`;

    upsertPin(pins, {
      id: pinId,
      title: cleanWhitespace(title),
      imageUrl,
      type: "image",
      pinUrl: normalizedPinUrl,
    });
  });

  for (const jsonText of getJsonLdBlocks($)) {
    try {
      const parsed = JSON.parse(jsonText);
      for (const node of Array.isArray(parsed) ? parsed : [parsed]) {
        collectJsonLdPins(node, pins);
      }
    } catch {
      // Pinterest frequently mixes multiple schemas; ignore malformed blocks.
    }
  }

  if (pins.size === 0) {
    collectPinsFromRegex(html, pins);
  }

  return {
    board: {
      title: cleanBoardTitle(boardTitle),
      description: cleanWhitespace(boardDescription),
      url: boardUrl,
      author: author ? cleanWhitespace(author) : undefined,
      pinCountLabel: pinCountLabel || undefined,
    },
    items: Array.from(pins.values()).slice(0, 250),
  };
}

export function parsePidgetsPins(payload: unknown, boardUrl: string): PublicBoardResult | null {
  if (!payload || typeof payload !== "object") return null;

  const root = payload as Record<string, unknown>;
  const data = asRecord(root.data);
  if (!data) return null;

  const pins = Array.isArray(data.pins) ? data.pins : [];
  const board = asRecord(data.board) || {};

  const items = pins
    .map((pin) => mapPidgetPin(pin))
    .filter((pin): pin is PublicBoardPin => pin !== null);

  if (items.length === 0) return null;

  return {
    board: {
      title: cleanWhitespace(
        stringValue(board.name) ||
        stringValue(board.title) ||
        stringValue(data.title) ||
        "Pinterest Board"
      ),
      description: cleanWhitespace(stringValue(board.description) || ""),
      url: boardUrl,
      author: cleanWhitespace(
        stringValue(asRecord(board.owner)?.full_name) ||
        stringValue(asRecord(data.user)?.full_name) ||
        stringValue(asRecord(data.user)?.username)
      ) || undefined,
      pinCountLabel: buildPinCountLabel(board.pin_count),
    },
    items,
  };
}

function getJsonLdBlocks($: ReturnType<typeof load>) {
  return $("script[type='application/ld+json']")
    .map((_, element) => $(element).html() || "")
    .get()
    .filter(Boolean);
}

function collectJsonLdPins(node: unknown, pins: Map<string, PublicBoardPin>) {
  if (!node || typeof node !== "object") return;

  const record = node as Record<string, unknown>;
  const maybeUrl = typeof record.url === "string" ? record.url : undefined;
  const normalizedPinUrl = maybeUrl ? normalizePinUrl(maybeUrl) : null;
  const pinId = normalizedPinUrl ? extractPinId(normalizedPinUrl) : null;

  if (pinId && normalizedPinUrl) {
    const imageCandidate = extractImageFromJsonLd(record.image);
    upsertPin(pins, {
      id: pinId,
      title: cleanWhitespace(stringValue(record.name) || stringValue(record.headline) || `Pin ${pinId}`),
      description: cleanWhitespace(stringValue(record.description) || ""),
      imageUrl: imageCandidate || undefined,
      type: "image",
      pinUrl: normalizedPinUrl,
    });
  }

  if (Array.isArray(record.itemListElement)) {
    for (const item of record.itemListElement) {
      collectJsonLdPins(item, pins);
    }
  }

  if (record.item && typeof record.item === "object") {
    collectJsonLdPins(record.item, pins);
  }
}

function collectPinsFromRegex(html: string, pins: Map<string, PublicBoardPin>) {
  const absolutePinUrls = html.match(/https?:\/\/www\.pinterest\.[^"'\\\s]+\/pin\/\d+\/?/g) || [];
  const relativePinUrls = html.match(/\/pin\/\d+\/?/g) || [];
  const pinUrls = Array.from(new Set([...absolutePinUrls, ...relativePinUrls]));
  const imageUrls = Array.from(new Set(html.match(/https:\/\/i\.pinimg\.com\/[^"'\\\s)]+/g) || []))
    .filter((url) => !url.includes("/avatars/"));

  pinUrls.forEach((pinUrl, index) => {
    const normalizedPinUrl = normalizePinUrl(pinUrl);
    if (!normalizedPinUrl) return;

    const pinId = extractPinId(normalizedPinUrl);
    if (!pinId) return;

    upsertPin(pins, {
      id: pinId,
      title: `Pin ${pinId}`,
      imageUrl: imageUrls[index],
      type: "image",
      pinUrl: normalizedPinUrl,
    });
  });
}

function upsertPin(pins: Map<string, PublicBoardPin>, candidate: PublicBoardPin) {
  const existing = pins.get(candidate.id);
  if (!existing) {
    pins.set(candidate.id, candidate);
    return;
  }

  pins.set(candidate.id, {
    ...existing,
    ...candidate,
    title: existing.title !== `Pin ${candidate.id}` ? existing.title : candidate.title,
    description: existing.description || candidate.description,
    imageUrl: existing.imageUrl || candidate.imageUrl,
    videoUrl: existing.videoUrl || candidate.videoUrl,
  });
}

function extractBestImageUrl(image: ReturnType<ReturnType<typeof load>["find"]>) {
  const srcSet = image.attr("srcset");
  if (srcSet) {
    const urls = srcSet
      .split(",")
      .map((entry) => entry.trim().split(" ")[0])
      .filter(Boolean);
    if (urls.length > 0) return urls[urls.length - 1];
  }

  const attrs = ["src", "data-src", "data-pin-media"];
  for (const attr of attrs) {
    const value = image.attr(attr);
    if (value?.startsWith("http")) return value;
  }

  return undefined;
}

function extractImageFromJsonLd(input: unknown): string | null {
  if (!input) return null;
  if (typeof input === "string") return input;
  if (Array.isArray(input)) {
    for (const entry of input) {
      const found = extractImageFromJsonLd(entry);
      if (found) return found;
    }
    return null;
  }
  if (typeof input === "object") {
    const record = input as Record<string, unknown>;
    return stringValue(record.url) || stringValue(record.contentUrl) || null;
  }
  return null;
}

function mapPidgetPin(input: unknown): PublicBoardPin | null {
  const pin = asRecord(input);
  if (!pin) return null;

  const id = stringValue(pin.id) || stringValue(pin.pin_id);
  if (!id) return null;

  const images = asRecord(pin.images);
  const imageUrl =
    stringValue(asRecord(images?.originals)?.url) ||
    stringValue(asRecord(images?.orig)?.url) ||
    stringValue(asRecord(images?.["736x"])?.url) ||
    stringValue(asRecord(images?.["564x"])?.url) ||
    stringValue(asRecord(images?.["474x"])?.url) ||
    stringValue(asRecord(images?.["237x"])?.url);

  const description = cleanWhitespace(stringValue(pin.description) || "");
  const title = cleanWhitespace(
    stringValue(pin.title) ||
    description ||
    `Pin ${id}`
  );

  const videoUrl = extractPidgetVideoUrl(pin);

  return {
    id,
    title,
    description: description || undefined,
    imageUrl: imageUrl || undefined,
    videoUrl,
    type: videoUrl ? "video" : "image",
    pinUrl: `https://www.pinterest.com/pin/${id}/`,
  };
}

function extractPidgetVideoUrl(pin: Record<string, unknown>) {
  const videos = [
    asRecord(pin.videos),
    asRecord(pin.video_list),
    asRecord(asRecord(pin.rich_metadata)?.video),
  ];

  for (const collection of videos) {
    if (!collection) continue;
    const keys = Object.keys(collection);
    for (const key of keys) {
      const candidate = asRecord(collection[key]);
      const url = stringValue(candidate?.url) || stringValue(candidate?.mp4?.url);
      if (url) return url;
    }
  }

  return null;
}

function normalizePinUrl(input: string | undefined) {
  if (!input) return null;

  let raw = input.startsWith("http") ? input : `https://www.pinterest.com${input}`;
  raw = raw.replace(/\\u002F/g, "/").replace(/\\\//g, "/");

  try {
    const url = new URL(raw);
    if (!url.pathname.includes("/pin/")) return null;
    const pinId = extractPinId(url.toString());
    if (!pinId) return null;
    return `https://www.pinterest.com/pin/${pinId}/`;
  } catch {
    return null;
  }
}

function extractPinId(input: string) {
  return input.match(/\/pin\/(\d+)/)?.[1] || null;
}

function extractPinCountLabel(pageText: string) {
  return pageText.match(/([\d,]+)\s+Pins/i)?.[0] || null;
}

function extractAuthorFromTitle(title: string) {
  const match = title.match(/\|\s*([^|]+)$/);
  return match?.[1]?.trim() || null;
}

function cleanBoardTitle(title: string) {
  return cleanWhitespace(
    title
      .replace(/\|\s*Pinterest.*$/i, "")
      .replace(/\s+ideas in \d{4}.*$/i, "")
  );
}

function cleanWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function asRecord(value: unknown) {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function buildPinCountLabel(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return `${value.toLocaleString("en-US")} Pins`;
  if (typeof value === "string" && value.trim()) return `${value.trim()} Pins`;
  return undefined;
}

function firstNonEmpty(values: Array<string | undefined | null>) {
  return values.find((value) => typeof value === "string" && value.trim().length > 0) || null;
}
