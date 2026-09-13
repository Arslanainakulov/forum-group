// Empty state — replaces the bare "Пока нет..." <p> tags scattered across /cycle
// (documents, commitments, primary goal) and the "этот аккаунт не является..."
// messages on admin/facilitator/cycle. A quiet moment, not a dead end: icon +
// message, optional action. Kept still (no motion) — per the SaaS-dashboard motion
// weighting, empty states are the one place a touch of Jhey-style warmth is
// appropriate, but this app's emptiness is mostly "nothing assigned yet", not a
// delight moment, so restraint wins here too.

import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  action,
}: {
  icon?: ReactNode;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center gap-2 py-6 text-mute">
      {icon && <span className="text-sand/60 mb-1">{icon}</span>}
      <p className="text-sm text-sand">{title}</p>
      {action}
    </div>
  );
}
