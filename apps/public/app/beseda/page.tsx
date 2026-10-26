import fs from "node:fs";
import path from "node:path";
import Script from "next/script";

export default function BesedaPage() {
  const html = fs.readFileSync(path.join(process.cwd(), "app/beseda/content.html"), "utf8");
  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <Script src="/beseda/app.js" strategy="afterInteractive" />
    </>
  );
}
