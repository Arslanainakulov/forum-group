import fs from "node:fs";
import path from "node:path";
import Script from "next/script";
import { MODULES } from "./calendar-data";

function buildCalendarHtml() {
  const now = new Date();
  const items = MODULES.map((m) => {
    const isPast = now > new Date(`${m.endIso}T23:59:59`);
    return `<li${isPast ? ' class="is-past"' : ""}><b>${m.n}</b><span>${m.label}</span></li>`;
  }).join("");
  return `<div class="calendar"><h3>Даты всего года</h3><ul class="calendar-list">${items}</ul></div>`;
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
