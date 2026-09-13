"use client";

import { useEffect } from "react";
import { trackBoardEvent } from "./analytics";

export function BoardAnalytics() {
  useEffect(() => {
    const fired = new Set<number>();
    const onScroll = () => {
      const range = document.documentElement.scrollHeight - window.innerHeight;
      const depth = range > 0 ? Math.round((window.scrollY / range) * 100) : 100;
      for (const mark of [25, 50, 75, 100]) {
        if (depth >= mark && !fired.has(mark)) {
          fired.add(mark);
          trackBoardEvent("scroll_depth", { depth: mark });
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return null;
}
