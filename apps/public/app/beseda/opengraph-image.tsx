import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#F0EDE4",
          padding: "88px 100px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <svg width="108" height="110" viewBox="-10.2 -10.2 163.0 166.4">
            <g transform="translate(-28.7, -27.0)">
              <path d="M 82 34 A 70 70 0 0 0 82 166" fill="none" stroke="#004741" strokeWidth="14" />
              <path d="M 118 34 A 70 70 0 0 1 118 166" fill="none" stroke="#C9603C" strokeWidth="14" />
            </g>
          </svg>
          <div
            style={{
              fontSize: 104,
              fontWeight: 800,
              letterSpacing: "0.02em",
              color: "#004741",
              fontFamily: "serif",
            }}
          >
            БЕСЕДА
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 40,
              fontStyle: "italic",
              fontWeight: 600,
              color: "#004741",
              fontFamily: "serif",
              maxWidth: 820,
            }}
          >
            Говорить с другим. Услышать себя.
          </div>
          <div style={{ width: 120, height: 4, background: "#C9603C", margin: "32px 0 28px" }} />
          <div
            style={{
              fontSize: 26,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              color: "#42504B",
              fontFamily: "sans-serif",
            }}
          >
            Астана · год, 12 модулей · с 7–8 ноября
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
