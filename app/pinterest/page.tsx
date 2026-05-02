"use client";

import { useState } from "react";
import Link from "next/link";

interface BoardResult {
  board: {
    title: string;
    description: string;
    url: string;
    author?: string;
    pinCountLabel?: string;
  };
  items: Pin[];
}

interface Pin {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  videoUrl?: string | null;
  type: "image" | "video";
  pinUrl: string;
}

export default function PinterestPage() {
  const [boardUrl, setBoardUrl] = useState("");
  const [result, setResult] = useState<BoardResult | null>(null);
  const [selectedPins, setSelectedPins] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "image" | "video">("all");

  async function fetchBoard() {
    const trimmed = boardUrl.trim();
    if (!trimmed) return;

    setLoading(true);
    setResult(null);
    setSelectedPins(new Set());
    setError(null);

    try {
      const res = await fetch(`/api/pinterest/public-board?url=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load board");
      }

      setResult(data);
    } catch (error: unknown) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function getFilteredPins() {
    if (!result) return [];

    return result.items.filter((pin) => {
      if (filter === "all") return true;
      return pin.type === filter;
    });
  }

  function togglePin(id: string) {
    setSelectedPins((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    setSelectedPins(new Set(getFilteredPins().map((pin) => pin.id)));
  }

  function deselectAll() {
    setSelectedPins(new Set());
  }

  async function downloadSelected() {
    if (!result || selectedPins.size === 0) return;

    setDownloading(true);
    setProgress(15);
    setError(null);

    const pinsToDownload = result.items.filter((pin) => selectedPins.has(pin.id));

    try {
      const res = await fetch("/api/pinterest/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pins: pinsToDownload.map((pin) => ({
            id: pin.id,
            title: pin.title || pin.id,
            imageUrl: pin.imageUrl,
            videoUrl: pin.videoUrl,
            type: pin.type,
          })),
          boardName: result.board.title || "pinterest-board",
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Download failed");
      }

      setProgress(75);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${result.board.title || "pinterest-board"}-${Date.now()}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setProgress(100);
    } catch (error: unknown) {
      setError(getErrorMessage(error));
    } finally {
      setDownloading(false);
      window.setTimeout(() => setProgress(0), 1800);
    }
  }

  const filteredPins = getFilteredPins();

  return (
    <main style={{ minHeight: "100vh", padding: "0 24px" }}>
      <nav
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "20px 0",
          borderBottom: "1px solid var(--border)",
          maxWidth: 1100,
          margin: "0 auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Link href="/" style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: 13 }}>
            ← Back
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                background: "rgba(230,0,35,0.15)",
                border: "1px solid rgba(230,0,35,0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width={14} height={14} viewBox="0 0 24 24" fill="#e60023">
                <path d="M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z" />
              </svg>
            </div>
            <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 18 }}>Pinterest Public Boards</span>
          </div>
        </div>
      </nav>

      <div style={{ maxWidth: 1100, margin: "0 auto", paddingTop: 40, paddingBottom: 80 }}>
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontFamily: "DM Serif Display, serif", fontSize: 36, letterSpacing: "-0.02em", marginBottom: 10 }}>
            Download Public Pinterest Boards
          </h1>
          <p style={{ color: "var(--text-secondary)", fontSize: 14, lineHeight: 1.7, maxWidth: 560 }}>
            Paste a public Pinterest board URL and we&apos;ll extract the visible pins into a downloadable gallery. No Pinterest app ID or OAuth flow needed.
          </p>
        </div>

        <div style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 280 }}>
              <input
                type="url"
                value={boardUrl}
                onChange={(e) => setBoardUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchBoard()}
                placeholder="https://www.pinterest.com/pinterest/home-decor/"
                className="dark-input"
                style={{
                  width: "100%",
                  padding: "14px 16px",
                  borderRadius: 12,
                  fontSize: 14,
                  fontFamily: "DM Mono, monospace",
                }}
              />
            </div>
            <button
              onClick={fetchBoard}
              disabled={loading || !boardUrl.trim()}
              className="btn-pinterest"
              style={{
                padding: "14px 24px",
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 600,
                cursor: loading ? "not-allowed" : "pointer",
                border: "none",
                opacity: loading || !boardUrl.trim() ? 0.7 : 1,
                whiteSpace: "nowrap",
              }}
            >
              {loading ? "Fetching board..." : "Fetch Board"}
            </button>
          </div>
          <p style={{ marginTop: 8, fontSize: 12, color: "var(--text-muted)" }}>
            Best with public board URLs like `pinterest.com/username/board-name/`
          </p>
        </div>

        {error && <ErrorBanner message={error} />}

        {loading && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 12 }}>
            {[...Array(8)].map((_, index) => (
              <div
                key={index}
                style={{
                  height: 220,
                  borderRadius: 12,
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  animation: "pulse 1.5s infinite",
                }}
              />
            ))}
          </div>
        )}

        {result && !loading && (
          <div>
            <div
              style={{
                padding: 24,
                borderRadius: 16,
                border: "1px solid var(--border)",
                background: "var(--surface)",
                marginBottom: 24,
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                <div>
                  <h2 style={{ fontFamily: "DM Serif Display, serif", fontSize: 28, marginBottom: 8 }}>{result.board.title}</h2>
                  {result.board.author && (
                    <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 8 }}>
                      By {result.board.author}
                    </p>
                  )}
                  {result.board.description && (
                    <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.7, maxWidth: 620 }}>
                      {result.board.description}
                    </p>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  {result.board.pinCountLabel && (
                    <span
                      style={{
                        fontSize: 11,
                        fontFamily: "DM Mono, monospace",
                        padding: "5px 8px",
                        borderRadius: 6,
                        background: "rgba(230,0,35,0.1)",
                        color: "#fda4af",
                        border: "1px solid rgba(230,0,35,0.2)",
                      }}
                    >
                      {result.board.pinCountLabel}
                    </span>
                  )}
                  <a
                    href={result.board.url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-ghost"
                    style={{ padding: "8px 14px", borderRadius: 8, fontSize: 12, textDecoration: "none" }}
                  >
                    Open on Pinterest
                  </a>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, gap: 12, flexWrap: "wrap" }}>
              <div>
                <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  {filteredPins.length} extracted pin{filteredPins.length !== 1 ? "s" : ""} · {selectedPins.size} selected
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ display: "flex", borderRadius: 8, border: "1px solid var(--border)", overflow: "hidden" }}>
                  {(["all", "image", "video"] as const).map((value) => (
                    <button
                      key={value}
                      onClick={() => setFilter(value)}
                      style={{
                        padding: "7px 14px",
                        fontSize: 12,
                        cursor: "pointer",
                        border: "none",
                        background: filter === value ? "var(--surface-2)" : "transparent",
                        color: filter === value ? "var(--text-primary)" : "var(--text-muted)",
                      }}
                    >
                      {value.charAt(0).toUpperCase() + value.slice(1)}
                    </button>
                  ))}
                </div>
                <button onClick={selectAll} className="btn-ghost" style={{ padding: "7px 14px", borderRadius: 8, fontSize: 12, cursor: "pointer" }}>
                  Select All
                </button>
                {selectedPins.size > 0 && (
                  <button onClick={deselectAll} className="btn-ghost" style={{ padding: "7px 14px", borderRadius: 8, fontSize: 12, cursor: "pointer" }}>
                    Deselect
                  </button>
                )}
                {selectedPins.size > 0 && (
                  <button
                    onClick={downloadSelected}
                    disabled={downloading}
                    className="btn-pinterest"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "8px 18px",
                      borderRadius: 8,
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: downloading ? "not-allowed" : "pointer",
                      border: "none",
                      opacity: downloading ? 0.7 : 1,
                    }}
                  >
                    {downloading ? `Packing ZIP... ${progress}%` : `Download ${selectedPins.size} pins`}
                  </button>
                )}
              </div>
            </div>

            {downloading && (
              <div style={{ marginBottom: 20, height: 4, borderRadius: 2, background: "var(--surface-2)", overflow: "hidden" }}>
                <div
                  className="progress-shimmer"
                  style={{ height: "100%", width: `${progress}%`, background: "var(--pinterest-red)", borderRadius: 2, transition: "width 0.3s" }}
                />
              </div>
            )}

            {filteredPins.length > 0 ? (
              <div className="pin-grid">
                {filteredPins.map((pin) => {
                  const isSelected = selectedPins.has(pin.id);

                  return (
                    <div
                      key={pin.id}
                      className={`pin-card ${isSelected ? "selected" : ""}`}
                      onClick={() => togglePin(pin.id)}
                      style={{ background: "var(--surface)", minHeight: 180 }}
                    >
                      {pin.imageUrl ? (
                        <img
                          src={pin.imageUrl}
                          alt={pin.title || "pin"}
                          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", minHeight: 180 }}
                        />
                      ) : (
                        <div style={{ width: "100%", minHeight: 180, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>
                          {pin.type === "video" ? "🎬" : "🖼"}
                        </div>
                      )}
                      <div className="overlay" />
                      <div className="pin-checkbox">
                        {isSelected && (
                          <svg width={12} height={12} viewBox="0 0 12 12" fill="white">
                            <path d="M2 6l3 3 5-5" stroke="white" strokeWidth={1.5} fill="none" strokeLinecap="round" />
                          </svg>
                        )}
                      </div>
                      <div
                        style={{
                          position: "absolute",
                          left: 8,
                          right: 8,
                          bottom: 8,
                          display: "flex",
                          gap: 6,
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <span
                          style={{
                            padding: "3px 7px",
                            borderRadius: 4,
                            background: "rgba(0,0,0,0.6)",
                            backdropFilter: "blur(4px)",
                            fontSize: 10,
                            fontFamily: "DM Mono, monospace",
                            color: "white",
                            maxWidth: "70%",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {pin.title || pin.id}
                        </span>
                        <a
                          href={pin.pinUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(event) => event.stopPropagation()}
                          style={{
                            padding: "3px 7px",
                            borderRadius: 4,
                            background: "rgba(255,255,255,0.92)",
                            color: "#111",
                            fontSize: 10,
                            textDecoration: "none",
                            fontWeight: 600,
                          }}
                        >
                          View
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: 60, color: "var(--text-muted)" }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
                <p>No pins matched this filter.</p>
              </div>
            )}
          </div>
        )}

        {!result && !loading && (
          <div style={{ marginTop: 48 }}>
            <p
              style={{
                fontFamily: "DM Mono, monospace",
                fontSize: 11,
                color: "var(--text-muted)",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                marginBottom: 16,
              }}
            >
              Notes
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              {[
                { title: "Public boards only", desc: "Private or secret boards still need account-level access." },
                { title: "Best-effort extraction", desc: "Pinterest sometimes serves trimmed HTML, so some boards may return fewer pins than the site shows." },
                { title: "ZIP downloads", desc: "Once pins load, you can bulk-download the selected media into one archive." },
              ].map((item) => (
                <div key={item.title} style={{ padding: "16px 18px", borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface)" }}>
                  <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{item.title}</p>
                  <p style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6 }}>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      style={{
        padding: "12px 16px",
        borderRadius: 10,
        background: "rgba(239,68,68,0.1)",
        border: "1px solid rgba(239,68,68,0.2)",
        color: "#fca5a5",
        fontSize: 13,
        marginBottom: 20,
      }}
    >
      ⚠ {message}
    </div>
  );
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong";
}
