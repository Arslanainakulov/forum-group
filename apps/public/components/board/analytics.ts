export type BoardEvent = "cta_click" | "form_start" | "form_submit" | "whatsapp_open" | "scroll_depth" | "instagram_click" | "faq_open";

declare global {
  interface Window {
    ym?: (id: number, method: string, name: string, params?: Record<string, string | number>) => void;
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function trackBoardEvent(name: BoardEvent, params: Record<string, string | number> = {}) {
  if (typeof window === "undefined") return;
  if (!["forumgroups.kz", "www.forumgroups.kz"].includes(window.location.hostname)) return;
  window.ym?.(111393520, "reachGoal", name, params);
  window.gtag?.("event", name, params);
}
