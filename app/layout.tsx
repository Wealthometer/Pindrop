import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PinDrop — Pinterest & LinkedIn Downloader",
  description: "Download Pinterest boards, storyboards, and LinkedIn posts with ease",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="mesh-bg" />
        <div className="grid-bg" />
        <div style={{ position: "relative", zIndex: 1 }}>
          {children}
        </div>
      </body>
    </html>
  );
}
