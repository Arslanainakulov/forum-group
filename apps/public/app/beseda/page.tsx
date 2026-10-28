import fs from "node:fs";
import path from "node:path";
import Script from "next/script";
import { MODULES } from "./calendar-data";

function buildCalendarHtml() {
  const now = new Date();
  let highlightedNext = false;
  const items = MODULES.map((m) => {
    const isPast = now > new Date(`${m.endIso}T23:59:59`);
    const isNext = !isPast && !highlightedNext;
    if (isNext) highlightedNext = true;
    const classes = ["chip"];
    if (isNext) classes.push("first");
    if (isPast) classes.push("is-past");
    return `<span class="${classes.join(" ")}">${m.n} · ${m.label}</span>`;
  }).join("");
  return `<div class="schedule-strip">${items}</div>`;
}

export default function BesedaPage() {
  const html = fs.readFileSync(path.join(process.cwd(), "app/beseda/content.html"), "utf8");
  const withCalendar = html.replace("<!-- calendar-slot -->", buildCalendarHtml());
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: withCalendar }} />
      <Script src="/beseda/app.js" strategy="afterInteractive" />
    </>
  );
}
