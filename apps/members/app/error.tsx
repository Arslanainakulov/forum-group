"use client";

import { useEffect } from "react";

// Before this file existed, ANY uncaught client-side exception fell through to Next.js's default
// error page — the bare English "Application error: a client-side exception has occurred (see
// the browser console for more information)" a real participant hit (2026-08-06). No recovery
// action, no explanation, in a language most participants don't read technical English in.
//
// The single most likely cause of exactly that message, at exactly this point in the app's life
// (several production deploys happening the same day participants are actively using it), is a
// stale page: the browser loaded the HTML/JS for an OLD deployment, then tried to fetch a chunk
// that a NEWER deployment's build renamed/removed — a "ChunkLoadError" / "Failed to fetch
// dynamically imported module". That's not a real bug in the page the participant was on; it's
// fixed by simply reloading, which fetches the current deployment's files. Detect that specific
// case and reload automatically — most participants would never guess "reload the page" is the
// fix for a scary red error screen. A sessionStorage guard stops an infinite reload loop if a
// reload genuinely doesn't help (e.g. an actual persistent network problem).
const CHUNK_ERROR_PATTERN = /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|importing a module script failed/i;
const RELOAD_GUARD_KEY = "fg-error-auto-reload";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const isChunkError = CHUNK_ERROR_PATTERN.test(error.message ?? "") || error.name === "ChunkLoadError";
  // Confirmed by actually testing this locally, not just reasoning through it: if the reload
  // already happened once (guard set) and the SAME chunk-shaped error fires again, that's no
  // longer "the normal one-time stale-page case" — it's something a reload doesn't fix. Falling
  // through to the visible manual UI in that case is the fix; returning null unconditionally
  // whenever isChunkError is true left a permanently blank page with no way out once a reload
  // didn't resolve it.
  const alreadyTriedReload = typeof window !== "undefined" && sessionStorage.getItem(RELOAD_GUARD_KEY) === "1";
  const autoReloading = isChunkError && !alreadyTriedReload;

  useEffect(() => {
    if (!autoReloading) return;
    sessionStorage.setItem(RELOAD_GUARD_KEY, "1");
    window.location.reload();
  }, [autoReloading]);

  if (autoReloading) {
    // Reload is already in flight (or about to be) — a blank moment is less alarming than the
    // full red error screen for what's about to self-resolve.
    return null;
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-8">
      <div className="max-w-[420px] text-center">
        <p className="font-serif text-2xl mb-3">Что-то пошло не так</p>
        <p className="text-sand text-sm mb-6">
          Произошла ошибка. Ваши уже введённые ответы не потеряны — при следующем открытии этой
          анкеты они будут на месте. Попробуйте обновить страницу.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="px-6 py-2.5 rounded-full bg-brass text-ink text-sm font-medium tracking-wide hover:bg-[#caa162] transition-colors"
          >
            Обновить страницу
          </button>
          <a href="/cycle" className="text-sm text-mute underline hover:text-sand transition-colors">
            К моему циклу
          </a>
        </div>
      </div>
    </main>
  );
}
