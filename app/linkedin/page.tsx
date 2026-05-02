"use client";

import { useState } from "react";
import Link from "next/link";

interface MediaItem {
  url: string;
  type: "image" | "video";
  filename: string;
}

interface PostResult {
  type: "single_image" | "single_video" | "carousel" | "unknown";
  author?: string;
  content?: string;
  mediaItems: MediaItem[];
  thumbnailUrl?: string;
}

export default function LinkedInPage() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PostResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<Set<string>>(new Set());
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());

  async function fetchPost() {
    const trimmed = url.trim();
    if (!trimmed) return;
    if (!trimmed.includes("linkedin.com")) {
      setError("Please enter a valid LinkedIn post URL");
      return;
    }

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const res = await fetch("/api/linkedin/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch post");
      setResult(data);
    } catch (error: unknown) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function downloadItem(item: MediaItem) {
    setDownloading(prev => new Set(prev).add(item.url));
    try {
      const res = await fetch("/api/linkedin/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ downloadUrl: item.url, filename: item.filename }),
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = item.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setDownloaded(prev => new Set(prev).add(item.url));
    } catch (error: unknown) {
      setError(getErrorMessage(error));
    } finally {
      setDownloading(prev => { const n = new Set(prev); n.delete(item.url); return n; });
    }
  }

  async function downloadAll() {
    if (!result) return;
    for (const item of result.mediaItems) {
      await downloadItem(item);
    }
  }

  function getTypeLabel(type: string) {
    switch (type) {
      case "single_image": return "Single Image";
      case "single_video": return "Video Post";
      case "carousel": return "Carousel Post";
      default: return "Post";
    }
  }

  function getTypeColor(type: string) {
    switch (type) {
      case "single_video": return { bg: "rgba(239,68,68,0.1)", text: "#fca5a5", border: "rgba(239,68,68,0.2)" };
      case "carousel": return { bg: "rgba(192,132,252,0.1)", text: "#c084fc", border: "rgba(192,132,252,0.2)" };
      default: return { bg: "rgba(10,102,194,0.1)", text: "#60a5fa", border: "rgba(10,102,194,0.2)" };
    }
  }

  return (
    <main style={{ minHeight: "100vh", padding: "0 24px" }}>
      {/* Nav */}
      <nav style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "20px 0", borderBottom: "1px solid var(--border)",
        maxWidth: 900, margin: "0 auto",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Link href="/" style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: 13 }}>← Back</Link>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 8,
              background: "rgba(10,102,194,0.15)", border: "1px solid rgba(10,102,194,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width={14} height={14} viewBox="0 0 24 24" fill="#0a66c2"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
            </div>
            <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 18 }}>LinkedIn Downloader</span>
          </div>
        </div>
      </nav>

      <div style={{ maxWidth: 900, margin: "0 auto", paddingTop: 48, paddingBottom: 80 }}>
        {/* Header */}
        <div style={{ marginBottom: 40 }}>
          <h1 style={{ fontFamily: "DM Serif Display, serif", fontSize: 36, letterSpacing: "-0.02em", marginBottom: 10 }}>
            Download LinkedIn Posts
          </h1>
          <p style={{ color: "var(--text-secondary)", fontSize: 14, lineHeight: 1.7 }}>
            Paste any LinkedIn post URL to download single images, videos, or full carousel posts.
          </p>
        </div>

        {/* URL Input */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1, position: "relative" }}>
              <input
                type="url"
                value={url}
                onChange={e => setUrl(e.target.value)}
                onKeyDown={e => e.key === "Enter" && fetchPost()}
                placeholder="https://www.linkedin.com/posts/..."
                className="dark-input"
                style={{
                  width: "100%", padding: "14px 16px", borderRadius: 12,
                  fontSize: 14, fontFamily: "DM Mono, monospace",
                }}
              />
            </div>
            <button onClick={fetchPost} disabled={loading || !url.trim()} className="btn-linkedin" style={{
              padding: "14px 24px", borderRadius: 12, fontSize: 14, fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer", border: "none",
              opacity: loading || !url.trim() ? 0.7 : 1, whiteSpace: "nowrap",
              display: "flex", alignItems: "center", gap: 8,
            }}>
              {loading ? (
                <>
                  <span style={{ display: "inline-block", width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "white", borderRadius: "50%", animation: "spin 0.6s linear infinite" }} />
                  Fetching...
                </>
              ) : "Fetch Post →"}
            </button>
          </div>
          <p style={{ marginTop: 8, fontSize: 12, color: "var(--text-muted)" }}>
            Works with /posts/, /feed/update/, and /pulse/ URLs
          </p>
        </div>

        {/* Error */}
        {error && (
          <div style={{ padding: "14px 18px", borderRadius: 12, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#fca5a5", fontSize: 13, marginBottom: 24 }}>
            ⚠ {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div style={{ padding: 32, borderRadius: 16, border: "1px solid var(--border)", background: "var(--surface)" }}>
            <div style={{ height: 16, width: 200, borderRadius: 4, background: "var(--surface-2)", marginBottom: 12 }} />
            <div style={{ height: 12, width: "80%", borderRadius: 4, background: "var(--surface-2)", marginBottom: 8 }} />
            <div style={{ height: 12, width: "60%", borderRadius: 4, background: "var(--surface-2)", marginBottom: 24 }} />
            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ width: 200, height: 180, borderRadius: 12, background: "var(--surface-2)" }} />
              <div style={{ width: 200, height: 180, borderRadius: 12, background: "var(--surface-2)" }} />
            </div>
          </div>
        )}

        {/* Result */}
        {result && !loading && (
          <div style={{ padding: 28, borderRadius: 16, border: "1px solid var(--border)", background: "var(--surface)", animation: "fadeUp 0.3s ease" }}>
            {/* Post info */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
              <div>
                {result.author && (
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 6 }}>
                    <span style={{ color: "var(--text-muted)" }}>by</span> {result.author}
                  </p>
                )}
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{
                    fontFamily: "DM Mono, monospace", fontSize: 10, padding: "3px 8px",
                    borderRadius: 4, border: `1px solid ${getTypeColor(result.type).border}`,
                    background: getTypeColor(result.type).bg, color: getTypeColor(result.type).text,
                    textTransform: "uppercase", letterSpacing: "0.08em",
                  }}>
                    {getTypeLabel(result.type)}
                  </span>
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{result.mediaItems.length} file{result.mediaItems.length !== 1 ? "s" : ""}</span>
                </div>
              </div>
              {result.mediaItems.length > 1 && (
                <button onClick={downloadAll} className="btn-linkedin" style={{
                  padding: "10px 20px", borderRadius: 10, fontSize: 13, fontWeight: 600,
                  cursor: "pointer", border: "none", display: "flex", alignItems: "center", gap: 8,
                }}>
                  ↓ Download All ({result.mediaItems.length})
                </button>
              )}
            </div>

            {result.content && (
              <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: 20, padding: "12px 14px", borderRadius: 8, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
                {result.content.slice(0, 200)}{result.content.length > 200 ? "..." : ""}
              </p>
            )}

            {/* Media grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
              {result.mediaItems.map((item, i) => {
                const isDl = downloading.has(item.url);
                const isDone = downloaded.has(item.url);
                return (
                  <div key={i} style={{
                    borderRadius: 12, overflow: "hidden", border: "1px solid var(--border)",
                    background: "var(--surface-2)", position: "relative",
                  }}>
                    {item.type === "image" ? (
                      <img src={item.url} alt={`media-${i}`} style={{ width: "100%", height: 180, objectFit: "cover", display: "block" }} />
                    ) : (
                      <div style={{ width: "100%", height: 180, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                        {result.thumbnailUrl ? (
                          <img src={result.thumbnailUrl} alt="thumbnail" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                          <span style={{ fontSize: 40 }}>🎬</span>
                        )}
                        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.4)" }}>
                          <div style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(255,255,255,0.9)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <svg width={16} height={16} viewBox="0 0 16 16" fill="#000"><path d="M4 3l10 5-10 5V3z"/></svg>
                          </div>
                        </div>
                      </div>
                    )}
                    <div style={{ padding: "10px 12px" }}>
                      <p style={{ fontSize: 11, fontFamily: "DM Mono, monospace", color: "var(--text-muted)", marginBottom: 8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {item.filename}
                      </p>
                      <button onClick={() => downloadItem(item)} disabled={isDl} style={{
                        width: "100%", padding: "8px", borderRadius: 8, fontSize: 12, fontWeight: 600,
                        cursor: isDl ? "not-allowed" : "pointer",
                        background: isDone ? "rgba(34,197,94,0.15)" : "rgba(10,102,194,0.15)",
                        color: isDone ? "#4ade80" : "#60a5fa",
                        border: `1px solid ${isDone ? "rgba(34,197,94,0.2)" : "rgba(10,102,194,0.2)"}`,
                        transition: "all 0.15s",
                      } as React.CSSProperties}>
                        {isDl ? "Downloading..." : isDone ? "✓ Downloaded" : `↓ Download ${item.type}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tips */}
        {!result && !loading && (
          <div style={{ marginTop: 48 }}>
            <p style={{ fontFamily: "DM Mono, monospace", fontSize: 11, color: "var(--text-muted)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 16 }}>Supported post types</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
              {[
                { icon: "🖼", title: "Single Image", desc: "Posts with one attached image" },
                { icon: "🎬", title: "Video Post", desc: "Native videos uploaded to LinkedIn" },
                { icon: "📚", title: "Carousel / Document", desc: "Multi-image PDF carousel posts" },
              ].map(t => (
                <div key={t.title} style={{ padding: "16px 18px", borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface)" }}>
                  <div style={{ fontSize: 22, marginBottom: 8 }}>{t.icon}</div>
                  <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{t.title}</p>
                  <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>{t.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </main>
  );
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong";
}
