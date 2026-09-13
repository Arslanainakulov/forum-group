import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#14110D", color: "#EDE3CA", padding: 88, alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", flexDirection: "column", maxWidth: 900 }}>
        <div style={{ fontSize: 23, letterSpacing: 7, color: "#A8874B", textTransform: "uppercase" }}>Private Advisory Board · Астана</div>
        <div style={{ marginTop: 58, fontSize: 96, lineHeight: 1.06, fontFamily: "Georgia" }}>Совет Директоров</div>
        <div style={{ marginTop: 32, fontSize: 37, color: "#C9BFA7" }}>Для решений, которые стоят дорого.</div>
      </div>
      <div style={{ width: 72, height: 72, border: "2px solid #A8874B", borderRadius: 36, alignSelf: "flex-start" }} />
    </div>,
    size,
  );
}
