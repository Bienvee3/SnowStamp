import { ImageResponse } from "next/og";

export const alt = "SnowStamp - tu pasaporte de esquí y snowboard";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Shown when the site is shared (WhatsApp, TikTok bio link, X). Plain brand colours, no external assets.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: 72,
          background: "#06192c",
          color: "#eaf3fb",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 6, color: "#2699db", textTransform: "uppercase" }}>
          Tu pasaporte de esquí y snowboard
        </div>
        <div style={{ fontSize: 120, fontWeight: 800, lineHeight: 1, marginTop: 20 }}>Cada estación es un sello.</div>
        <div style={{ fontSize: 36, marginTop: 28, color: "#9db6c9" }}>SnowStamp · Lista de espera</div>
      </div>
    ),
    size,
  );
}
