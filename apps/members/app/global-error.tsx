"use client";

import { useEffect } from "react";

// app/error.tsx doesn't catch a crash in the root layout itself — this is the one Next.js
// requires for that case, and it has to render its own <html>/<body> since the root layout is
// exactly what may have failed. Same chunk-load-after-deploy auto-reload as app/error.tsx (see
// that file's comment for the full reasoning); kept deliberately minimal/self-contained since
// nothing from the app's normal layout (fonts, globals.css) can be assumed to still be safe here.
const CHUNK_ERROR_PATTERN = /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|importing a module script failed/i;
const RELOAD_GUARD_KEY = "fg-error-auto-reload";

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  const isChunkError = CHUNK_ERROR_PATTERN.test(error.message ?? "") || error.name === "ChunkLoadError";
  // Same fix as app/error.tsx, confirmed necessary by actually testing it: only skip the visible
  // UI while a reload is genuinely about to happen — not every time the error merely looks
  // chunk-shaped, or a reload that doesn't help leaves a permanently blank page.
  const alreadyTriedReload = typeof window !== "undefined" && sessionStorage.getItem(RELOAD_GUARD_KEY) === "1";
  const autoReloading = isChunkError && !alreadyTriedReload;

  useEffect(() => {
    if (!autoReloading) return;
    sessionStorage.setItem(RELOAD_GUARD_KEY, "1");
    window.location.reload();
  }, [autoReloading]);

  return (
    <html lang="ru">
      <body style={{ background: "#14110D", color: "#F2EDE4", fontFamily: "sans-serif" }}>
        {!autoReloading && (
          <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 32 }}>
            <div style={{ maxWidth: 420, textAlign: "center" }}>
              <p style={{ fontSize: 24, marginBottom: 12 }}>Что-то пошло не так</p>
              <p style={{ fontSize: 14, marginBottom: 24, color: "#C9BFAE" }}>
                Попробуйте обновить страницу.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  padding: "10px 24px",
                  borderRadius: 999,
                  background: "#C9A15F",
                  color: "#14110D",
                  fontSize: 14,
                  fontWeight: 500,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Обновить страницу
              </button>
            </div>
          </main>
        )}
      </body>
    </html>
  );
}
