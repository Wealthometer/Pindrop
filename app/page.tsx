"use client";

import Link from "next/link";
import { useState } from "react";

export default function Home() {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <main style={{ minHeight: "100vh", padding: "0 24px" }}>
      <nav
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "24px 0",
          borderBottom: "1px solid var(--border)",
          maxWidth: 1100,
          margin: "0 auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "linear-gradient(135deg, #e60023, #0a66c2)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 14,
              fontWeight: 700,
              color: "white",
            }}
          >
            P
          </div>
          <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 20, letterSpacing: "-0.02em" }}>PinDrop</span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link href="/pinterest" style={{ padding: "8px 16px", borderRadius: 8, fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", textDecoration: "none", border: "1px solid var(--border)" }}>
            Pinterest
          </Link>
          <Link href="/linkedin" style={{ padding: "8px 16px", borderRadius: 8, fontSize: 13, fontWeight: 500, color: "var(--text-secondary)", textDecoration: "none", border: "1px solid var(--border)" }}>
            LinkedIn
          </Link>
        </div>
      </nav>

      <div style={{ maxWidth: 1100, margin: "0 auto", paddingTop: 80, paddingBottom: 80, textAlign: "center" }}>
        <div
          className="fade-up-1 fade-up"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 14px",
            borderRadius: 20,
            border: "1px solid var(--border-bright)",
            background: "var(--surface)",
            marginBottom: 28,
          }}
        >
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--accent)", display: "inline-block" }} />
          <span style={{ fontFamily: "DM Mono, monospace", fontSize: 11, color: "var(--text-secondary)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Pinterest · LinkedIn · Boards · Posts
          </span>
        </div>

        <h1
          className="fade-up-2 fade-up"
          style={{
            fontFamily: "DM Serif Display, serif",
            fontSize: "clamp(42px, 7vw, 80px)",
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            marginBottom: 20,
            background: "linear-gradient(135deg, var(--text-primary) 0%, var(--text-secondary) 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Save everything
          <br />
          <em>you love.</em>
        </h1>

        <p className="fade-up-3 fade-up" style={{ fontSize: 16, color: "var(--text-secondary)", maxWidth: 540, margin: "0 auto 40px", lineHeight: 1.7 }}>
          Download public Pinterest boards and LinkedIn posts in bulk. Grab images, videos, and carousels without setting up Pinterest app credentials.
        </p>

        <div className="fade-up-4 fade-up" style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link
            href="/pinterest"
            className="btn-pinterest"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "12px 24px",
              borderRadius: 10,
              fontSize: 14,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <svg width={16} height={16} viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z" />
            </svg>
            Pinterest Boards
          </Link>
          <Link
            href="/linkedin"
            className="btn-linkedin"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "12px 24px",
              borderRadius: 10,
              fontSize: 14,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <svg width={16} height={16} viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
            LinkedIn Posts
          </Link>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto 80px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
        {[
          { id: "a", icon: "📌", bg: "rgba(230,0,35,0.15)", glow: "0 8px 40px rgba(230,0,35,0.1)", title: "Public Pinterest Boards", desc: "Paste any public board URL and extract visible pins without a Pinterest app setup." },
          { id: "b", icon: "🎬", bg: "rgba(10,102,194,0.15)", glow: "0 8px 40px rgba(10,102,194,0.1)", title: "LinkedIn Single Posts", desc: "Paste any LinkedIn post URL to download single images, videos, or full carousel posts." },
          { id: "c", icon: "📦", bg: "rgba(192,132,252,0.15)", glow: "0 8px 40px rgba(192,132,252,0.1)", title: "Bulk ZIP Downloads", desc: "Select multiple pins and download them all in one organized ZIP file in a single click." },
          { id: "d", icon: "🔐", bg: "rgba(250,204,21,0.1)", glow: "0 8px 40px rgba(250,204,21,0.08)", title: "No Pinterest OAuth", desc: "The Pinterest board flow now works from public board links instead of OAuth credentials." },
        ].map((feature) => (
          <div
            key={feature.id}
            onMouseEnter={() => setHovered(feature.id)}
            onMouseLeave={() => setHovered(null)}
            style={{
              padding: 24,
              borderRadius: 16,
              border: `1px solid ${hovered === feature.id ? "var(--border-bright)" : "var(--border)"}`,
              background: "rgba(17,17,24,0.6)",
              backdropFilter: "blur(12px)",
              transition: "all 0.2s",
              transform: hovered === feature.id ? "translateY(-2px)" : "none",
              boxShadow: hovered === feature.id ? feature.glow : "none",
            }}
          >
            <div style={{ width: 40, height: 40, borderRadius: 10, background: feature.bg, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, fontSize: 18 }}>
              {feature.icon}
            </div>
            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>{feature.title}</h3>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>{feature.desc}</p>
          </div>
        ))}
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto 80px", padding: 32, borderRadius: 20, border: "1px solid var(--border)", background: "var(--surface)" }}>
        <h2 style={{ fontFamily: "DM Serif Display, serif", fontSize: 22, marginBottom: 16 }}>Quick Setup</h2>
        <p style={{ color: "var(--text-secondary)", fontSize: 13, lineHeight: 1.7, marginBottom: 20 }}>
          Pinterest public boards no longer need app credentials. The only base configuration you still need in <code style={{ fontFamily: "DM Mono, monospace", background: "#18181f", padding: "2px 6px", borderRadius: 4, fontSize: 12 }}>.env.local</code> is:
        </p>
        <div style={{ background: "#0d0d14", borderRadius: 12, padding: 20, fontFamily: "DM Mono, monospace", fontSize: 12, lineHeight: 1.8, color: "#8b8aa0", border: "1px solid var(--border)" }}>
          <div>
            <span style={{ color: "#4a4960" }}># App base URL</span>
          </div>
          <div>
            <span style={{ color: "#c084fc" }}>NEXT_PUBLIC_BASE_URL</span>=<span style={{ color: "#86efac" }}>http://localhost:3000</span>
          </div>
          <div style={{ marginTop: 8 }}>
            <span style={{ color: "#4a4960" }}># LinkedIn env vars are optional with the current scraper flow</span>
          </div>
        </div>
      </div>

      <footer style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 0", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <span style={{ fontFamily: "DM Mono, monospace", fontSize: 11, color: "var(--text-muted)", letterSpacing: "0.05em" }}>PINDROP v1.0</span>
        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>For personal use only. Respect content creators&apos; rights.</span>
      </footer>
    </main>
  );
}
