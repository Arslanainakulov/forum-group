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
          justifyContent: "center",
          alignItems: "flex-start",
          background: "#F0EDE4",
          padding: "80px 100px",
        }}
      >
        <div
          style={{
            fontSize: 120,
            fontWeight: 800,
            letterSpacing: "0.02em",
            color: "#004741",
            fontFamily: "serif",
          }}
        >
          БЕСЕДА
        </div>
        <div
          style={{
            marginTop: 24,
            fontSize: 36,
            color: "#06685E",
            fontFamily: "sans-serif",
          }}
        >
          Говорить с другим. Услышать себя.
        </div>
        <div
          style={{
            marginTop: 64,
            fontSize: 24,
            color: "#42504B",
            fontFamily: "sans-serif",
          }}
        >
          Астана · год, 12 модулей · с 7–8 ноября
        </div>
      </div>
    ),
    { ...size }
  );
}
