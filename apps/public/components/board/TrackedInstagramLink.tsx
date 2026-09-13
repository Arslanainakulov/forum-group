"use client";

import { trackBoardEvent } from "./analytics";

export function TrackedInstagramLink({ place, children, className }: { place: string; children: React.ReactNode; className?: string }) {
  return <a href="https://www.instagram.com/private_advisory_board/" target="_blank" rel="noopener noreferrer" onClick={() => trackBoardEvent("instagram_click", { place })} className={className}>{children}</a>;
}
