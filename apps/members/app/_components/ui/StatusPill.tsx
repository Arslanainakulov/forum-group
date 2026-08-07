// Status pill — replaces the plain text statuses scattered across admin/facilitator/
// cycle ("Доступен", "Оплачено", "Просрочено" as bare <p> text with no visual weight).
// Deliberately decoupled from any one domain's status strings: pages map their own
// status ("available" | "paid" | "overdue" | ...) to a tone via the helpers below,
// the pill itself only knows about tones. Colors are the existing brand tokens only
// (no new hex values) — brass stays the one accent, per the brand book's own
// "brass max 8% of any surface" rule, so it's reserved for the positive/active tone.

import type { ReactNode } from "react";

export type Tone = "positive" | "neutral" | "warning" | "muted";

const toneClasses: Record<Tone, string> = {
  positive: "bg-brass/15 text-brass border-brass/30",
  neutral: "bg-sand/10 text-sand border-line",
  warning: "bg-bordeaux/20 text-[#e0a08f] border-bordeaux/40",
  muted: "bg-transparent text-mute border-line",
};

export function StatusPill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-mono uppercase tracking-[0.08em] ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}

// --- Domain -> tone mappings, one per status family already in server/format/labels.ts ---

export function assignmentTone(status: "unavailable" | "available" | "draft" | "completed" | "overdue"): Tone {
  switch (status) {
    case "completed":
      return "positive";
    case "available":
    case "draft":
      return "neutral";
    case "overdue":
      return "warning";
    case "unavailable":
      return "muted";
  }
}

export function paymentTone(status: string): Tone {
  switch (status) {
    case "paid":
      return "positive";
    case "overdue":
      return "warning";
    case "pending":
    default:
      return "neutral";
  }
}

export function commitmentTone(status: string): Tone {
  switch (status) {
    case "completed":
      return "positive";
    case "overdue":
      return "warning";
    case "cancelled":
      return "muted";
    case "open":
    default:
      return "neutral";
  }
}
