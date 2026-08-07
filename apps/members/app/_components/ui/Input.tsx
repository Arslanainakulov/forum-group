// Shared text input styling — this exact class already existed inside QuizFields.tsx
// (the best-styled inputs in the app) as a local const. Promoted here so login/
// onboarding/account/admin forms match the quiz forms instead of each page
// inventing its own input look. QuizFields now imports `inputClass` from here
// instead of defining it locally, so the two can't drift apart again.
//
// Two background variants, not one — deliberately. An input's background must contrast
// against whatever it sits directly on: `inputClass` (bg-ink) is for inputs inside an
// anthracite Card (QuizFields' quiz fields, /cycle). `inputClassOnPage` (bg-anthracite)
// is for inputs sitting straight on the page body, which is itself bg-ink (login,
// onboarding) — reusing the card variant there would flatten the input into the page
// background with only the border left for contrast. Tailwind class strings don't
// reliably override each other by string order, so this is two named constants rather
// than one string plus a "just append a different bg-* class" convention.
const shared =
  "w-full px-4 py-3 rounded-lg border border-line text-paper text-base " +
  "transition-colors focus:outline-none focus:border-brass focus:ring-1 focus:ring-brass/40 " +
  "placeholder:text-mute";

export const inputClass = `${shared} bg-ink`;
export const inputClassOnPage = `${shared} bg-anthracite`;

// Compact variant — admin's inline row-level controls (add participant, edit name, create
// cycle, individual-pacing picker) sit inline next to a small button, not stacked in a
// full-size form. Same visual language (bg-ink, border-line, brass focus ring), smaller
// scale. Replaces four near-identical "px-2 py-1 rounded bg-ink border..." literals that
// had drifted to slightly different padding/text-size across AddParticipantForm,
// AdminEditParticipantForm and CreateCycleForm.
export const inputClassCompact =
  "px-2.5 py-1.5 rounded-md bg-ink border border-line text-sand text-xs " +
  "transition-colors focus:outline-none focus:border-brass focus:ring-1 focus:ring-brass/40 " +
  "placeholder:text-mute";

export function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block font-mono text-[11px] tracking-[0.14em] uppercase text-mute mb-2">
      {children}
    </label>
  );
}

export function FieldError({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-[#e0a08f] mt-1.5">{children}</p>;
}

export function HelperText({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-mute mt-1.5">{children}</p>;
}
