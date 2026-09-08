import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt =
  "Психологически здоровый предприниматель · 30 мая · Астана";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OG() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#14110D",
          color: "#EDE3CA",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          fontFamily: "Georgia, serif",
          position: "relative",
        }}
      >
        {/* Orbit accent */}
        <div
          style={{
            position: "absolute",
            right: -180,
            top: -180,
            width: 640,
            height: 640,
            border: "1px solid #B58A4F",
            borderRadius: "9999px",
            opacity: 0.25,
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -100,
            top: -100,
            width: 480,
            height: 480,
            border: "1px solid #B58A4F",
            borderRadius: "9999px",
            opacity: 0.18,
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 60,
            top: 60,
            width: 14,
            height: 14,
            background: "#B58A4F",
            borderRadius: "9999px",
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 18,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "#A39A82",
            fontFamily: "monospace",
          }}
        >
          <span>Совет Директоров</span>
          <span>·</span>
          <span>By Arslan Ainakulov</span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 28,
            maxWidth: 980,
          }}
        >
          <div
            style={{
              fontSize: 76,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
              color: "#EDE3CA",
              display: "flex",
              flexWrap: "wrap",
            }}
          >
            Место, где красивые объяснения{" "}
            <span style={{ color: "#B58A4F", fontStyle: "italic" }}>
              &nbsp;заканчиваются.
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 18,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "#A39A82",
            fontFamily: "monospace",
            borderTop: "1px solid #2D281F",
            paddingTop: 28,
          }}
        >
          <span>30 мая 2026 · Sheraton Astana</span>
          <span style={{ color: "#B58A4F" }}>Закрытая встреча</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
