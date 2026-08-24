// Two-page-per-participant weekly report, matching the "Орбита" brand's print/light variant
// (the example PDF the admin/organizer already uses — light paper background, brass accent,
// serif headings — as opposed to the app's own dark UI theme). @react-pdf/renderer, not a
// headless browser: no Chromium to bundle/cold-start on Vercel, just a React tree that renders
// straight to a PDF stream.
//
// Two pages, not one (2026-08-18 redesign): the original one-page layout forced goal, deep-dive
// flag, a 9-cell grid, and the closing insight to all fight over the same page height, which
// meant real-length submissions constantly hit the smallest, hardest-to-read-from-a-distance
// tiers. Splitting into "Обзор" (goal + deep-dive ask + closing insight — the narrative, read
// first) and "Неделя в деталях" (the 9-cell grid, alone on its own page) means each page's fit
// math only has to solve for its own content, not four competing regions at once — every size
// below went up accordingly, and both pages' layout-fit guarantees are now independent of each
// other (see planPage1/planPage2).
//
// Field mapping for "что обещал" is deliberate, not a guess: the example PDF the admin sent to
// spec this out had it swapped with the next-week field relative to what the source spreadsheet's
// own column headers say those two fields mean (verified cell-by-cell against the original data
// during the Группа 2 import) — this renders what_promised under "что обещал", not the example's
// swap. The next-week field itself is labeled with its real, live question text ("Предварительный
// фокус на следующую неделю" — weekly.ts's next_week_focus) rather than the historical paper
// form's "закроет к вторнику" phrasing the example PDF used.
import React from "react";
import { Document, Page, View, Text, Font, StyleSheet } from "@react-pdf/renderer";
import path from "node:path";
import { EMPTY, type WeeklyReportData } from "./weeklyReportData";

const FONT_DIR = path.join(process.cwd(), "server", "reports", "fonts");

Font.register({
  family: "Cormorant Garamond",
  fonts: [
    { src: path.join(FONT_DIR, "CormorantGaramond-Medium.ttf"), fontWeight: 500 },
    { src: path.join(FONT_DIR, "CormorantGaramond-SemiBold.ttf"), fontWeight: 600 },
    { src: path.join(FONT_DIR, "CormorantGaramond-MediumItalic.ttf"), fontWeight: 500, fontStyle: "italic" },
  ],
});
Font.register({
  family: "Manrope",
  fonts: [
    { src: path.join(FONT_DIR, "Manrope-Regular.ttf"), fontWeight: 400 },
    { src: path.join(FONT_DIR, "Manrope-Medium.ttf"), fontWeight: 500 },
    { src: path.join(FONT_DIR, "Manrope-SemiBold.ttf"), fontWeight: 600 },
  ],
});
Font.register({
  family: "JetBrains Mono",
  fonts: [{ src: path.join(FONT_DIR, "JetBrainsMono-Medium.ttf"), fontWeight: 500 }],
});

// Орбита brand tokens (packages/brand/src/tokens.ts) — this is the print/light pairing: paper
// background instead of ink, ink text instead of paper, same brass accent either way (brand
// book's "max 8% of any surface, never a fill" rule — used here only as a thin highlight-box
// tint, cell hairlines, and small text accents, same restraint as the app UI's dark theme).
const color = {
  paper: "#EDE3CA",
  ink: "#14110D",
  brass: "#B58A4F",
  mute: "#8A7F63",
  line: "#D9CDAD",
  highlightBg: "#E4D8B8",
};

// Sized for projection, not just paper — this report gets read off a screen at the back of a
// room, not held in a hand, so "fits on one page" alone isn't the bar; the smallest text on the
// page (labels, grid body at its densest tier) has to survive that distance too. Every size below
// is shared between the visual styles and the layout-fit math further down (LABEL_FONT_SIZE etc.
// feed estimateTextHeight calls directly) so the two can't silently drift apart.
// An earlier pass here (46/23/15/21) caused two real bugs — a long company name overlapping
// the participant's name, and the shrink loop dropping the deep-dive reason and insight to
// nothing — because neither the title nor the shrink loop had a floor yet. Both are fixed now
// (planTitle's own estimate-and-truncate pass; DEEP_DIVE_REASON_MIN_CHARS/INSIGHT_MIN_CHARS
// below), so these sizes can push past that first attempt with actual confidence: the worst
// case for a very long submission is now more aggressive truncation, never an overlap or a
// vanished block. Still re-verified against the same stress fixture after every bump here —
// "the safety net will catch it" is a reason to push size, not a reason to stop checking.
const TITLE_FONT_SIZE = 48;
const LABEL_FONT_SIZE = 12; // all small uppercase mono labels: eyebrow, selfScore, goalLabel, cellLabel, footerText
const GOAL_FONT_SIZE = 24;
const GOAL_LINE_HEIGHT = 1.28;
const DEEP_DIVE_FONT_SIZE = 16;
const DEEP_DIVE_LINE_HEIGHT = 1.26;
const INSIGHT_FONT_SIZE = 22;
const INSIGHT_LINE_HEIGHT = 1.32;

// Named (not inlined) because computeExtras' height estimate below has to match these exactly —
// the pre-redesign file inlined its own rough approximations of this chrome directly into the
// math (e.g. a bare "24 + 12") that had already drifted from the actual style values by the time
// this redesign started (caught while chasing the centering bug below, not by inspection).
// Bigger than the pre-redesign numbers on purpose too: page 1 now only ever holds these three
// blocks (see file header), so roomier boxes are real, guaranteed page-filling — unlike a
// computed centering offset, which turned out to need conservative estimates of real text height
// that this file has no reliable way to produce (see the marginTop comment further down).
// Deliberately close to the pre-redesign box spacing, not bigger — a first attempt at visibly
// roomier padding/margins here (paddingVertical 24/20, marginBottom 32) pushed the page-1 fit
// estimate over PAGE1_BODY_HEIGHT_PT for perfectly ordinary short content and truncated the
// closing insight ("...потому что боюсь…", dropping "показаться навязчивым" — caught rendering
// this redesign's own short fixture, not by inspection). Bigger fonts (GOAL_FONT_SIZE etc.,
// already roughly +35% over the pre-redesign sizes) are what actually deliver "bigger, more
// visible text" here; stacking generous box padding on top of that too ate the very budget the
// two-page split freed up, which is a worse trade than a little residual blank space below a
// short report.
const GOAL_BOX_PAD_V = 16;
const GOAL_BOX_MARGIN_B = 22;
const DEEP_DIVE_PAD_V = 12;
const DEEP_DIVE_MARGIN_B = 22;
const INSIGHT_PAD_T = 14;
const INSIGHT_MARGIN_T = 6;
const BOX_LABEL_CHROME_PT = LABEL_FONT_SIZE * 1.2 + 8; // label's own line height + its marginBottom

const styles = StyleSheet.create({
  page: {
    backgroundColor: color.paper,
    color: color.ink,
    fontFamily: "Manrope",
    padding: 40,
    fontSize: 11,
  },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  eyebrow: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 2, color: color.mute, textTransform: "uppercase" },
  selfScore: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 2, color: color.mute, textTransform: "uppercase" },
  divider: { height: 1, backgroundColor: color.line, marginBottom: 14 },
  titleRow: { flexDirection: "row", alignItems: "baseline", marginBottom: 18 },
  titleName: { fontFamily: "Cormorant Garamond", fontWeight: 600, fontSize: TITLE_FONT_SIZE, color: color.ink },
  titleSep: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontSize: TITLE_FONT_SIZE, color: color.brass, marginHorizontal: 8 },
  titleCompany: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", fontSize: TITLE_FONT_SIZE, color: color.brass },
  goalBox: { backgroundColor: color.highlightBg, paddingVertical: GOAL_BOX_PAD_V, paddingHorizontal: 24, marginBottom: GOAL_BOX_MARGIN_B },
  goalLabel: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 2, color: color.mute, textTransform: "uppercase", marginBottom: 8 },
  goalText: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", fontSize: GOAL_FONT_SIZE, lineHeight: GOAL_LINE_HEIGHT },
  // Deep-dive callout — only rendered when the participant actually asked for meeting time, so
  // it reads as a flag for whoever preps the meeting, not routine content. Same brass-tint
  // language as goalBox (brand's own restrained highlight treatment) but upright/mono body text
  // instead of the goal's italic serif quote — this is a practical note, not an aspiration.
  deepDiveBox: { backgroundColor: color.highlightBg, paddingVertical: DEEP_DIVE_PAD_V, paddingHorizontal: 24, marginBottom: DEEP_DIVE_MARGIN_B },
  deepDiveText: { fontFamily: "Manrope", fontSize: DEEP_DIVE_FONT_SIZE, lineHeight: DEEP_DIVE_LINE_HEIGHT, color: color.ink },
  // Closing pull-quote for the week's insight — full width, its own block on page 1 below the
  // goal/deep-dive, bookending the goal quote instead of competing with a 9-cell grid for space.
  insightBlock: { borderTopWidth: 1, borderTopColor: color.line, paddingTop: INSIGHT_PAD_T, marginTop: INSIGHT_MARGIN_T },
  insightLabel: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 2, color: color.mute, textTransform: "uppercase", marginBottom: 8 },
  insightText: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", fontSize: INSIGHT_FONT_SIZE, lineHeight: INSIGHT_LINE_HEIGHT, color: color.ink },
  // Grid cells (page 2): a hairline border box per cell, not just floating text with a right
  // gutter — with the grid now owning a full page to itself, a short answer left a lot of bare
  // paper below it and read as "empty" even though the column technically spanned full width.
  // A drawn boundary makes each cell visually claim its slot regardless of how much text is in
  // it. Rows are rendered as three explicit Views (see gridRow), not one flex-wrap container —
  // @react-pdf/renderer's Yoga binding doesn't distribute space via alignContent (tested: silently
  // a no-op), so vertical spreading is computed and applied by hand instead (see planPage2's
  // rowGap, applied as Cell's own marginBottom).
  gridRow: { flexDirection: "row", justifyContent: "space-between" },
  cell: { width: "31%", padding: 14, borderWidth: 1, borderColor: color.line, borderRadius: 3 },
  cellLabel: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 1.2, color: color.mute, textTransform: "uppercase", marginBottom: 6 },
  footerRow: {
    position: "absolute",
    bottom: 28,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: color.line,
  },
  footerText: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 1, color: color.mute },
});

function formatDate(d: Date | null): string {
  if (!d) return "";
  return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Almaty" }).format(d);
}

// Manrope's font file has no glyph for ₸ (Kazakhstani tenge sign, U+20B8) — real participants
// type it often enough (goal/metrics free-text fields; it's a dedicated key on common KZ
// keyboard layouts) that @react-pdf/renderer's missing-glyph fallback showed up as a stray
// unrelated mark in a live report (caught rendering this redesign's own fixtures). Swapped for
// the common informal Cyrillic abbreviation at render time only — the stored answer itself, and
// every other place that displays it (the app's own submission viewer), is untouched.
function sanitizeForPdf(text: string): string {
  return text.replace(/₸/g, "тг");
}

// --- One-page-guarantee layout math --------------------------------------------------------
//
// @react-pdf/renderer has no "shrink to fit" or measure-before-render API: give it text that
// doesn't fit the page and it silently spills to extra pages (and, with a fixed grid of
// wrapping cells, a long cell can visually read as bleeding into its neighbours across the page
// break). Real submissions vary a lot in length — most participants write a sentence or two per
// field, some write several paragraphs — and each of the two pages below must independently
// still be exactly one page, so font size has to adapt to content instead of being fixed.
//
// Page 1 (goal / deep-dive / closing insight) and page 2 (the 9-cell grid) each get their own
// budget and their own fit computation — planPage1 and planPage2 below — because as of the
// two-page redesign neither has to share height with the other any more. Same estimate-then-pick
// approach either way: estimate rendered height per density tier using an average glyph-width
// ratio, pick the largest tier whose estimate fits, and — only for the rare outlier that still
// wouldn't fit even at the smallest tier — truncate to a computed character budget with "…".
// Estimates are deliberately conservative (wider assumed glyphs than Manrope actually renders)
// so the common case comfortably fits; truncation is a last-resort safety net, not the normal path.
const PAGE_WIDTH_PT = 841.89; // A4 landscape
const PAGE_HEIGHT_PT = 595.28;
const PAGE_PADDING_PT = 40;
const CONTENT_WIDTH_PT = PAGE_WIDTH_PT - PAGE_PADDING_PT * 2;
const CELL_OUTER_WIDTH_PT = CONTENT_WIDTH_PT * 0.31; // matches cell style's width: "31%"
const CELL_PADDING_PT = 14;
const CELL_BORDER_PT = 1;
const CELL_WIDTH_PT = CELL_OUTER_WIDTH_PT - CELL_PADDING_PT * 2 - CELL_BORDER_PT * 2; // inner text width
const GOAL_BOX_WIDTH_PT = CONTENT_WIDTH_PT - 48; // minus its own horizontal padding (24pt each side)
const CHAR_WIDTH_RATIO = 0.56; // conservative average glyph width for Manrope body copy, as a
// fraction of font size — deliberately generous so height estimates skew tall, not short.
const HEADER_CHROME_PT = LABEL_FONT_SIZE * 1.2 + 4 + 15; // headerRow (label line height + margin) + divider
const TITLE_CHROME_PT = TITLE_FONT_SIZE * 1.15 + 18; // titleRow line height + marginBottom
const FOOTER_RESERVE_PT = 58; // fixed footer's own box plus breathing room above it

function estimateTextHeight(text: string, fontSize: number, lineHeight: number, widthPt: number): number {
  const charsPerLine = Math.max(1, Math.floor(widthPt / (fontSize * CHAR_WIDTH_RATIO)));
  const paragraphs = (text || "—").split("\n");
  let lines = 0;
  for (const p of paragraphs) lines += Math.max(1, Math.ceil(p.length / charsPerLine));
  return lines * fontSize * lineHeight;
}

// Grid cell labels are static text known at module load — not part of WeeklyReportData — so their
// wrap behavior can be precomputed once instead of re-measured per report. "Твои показатели за
// неделю" (renamed 2026-08-18 from the bare, out-of-place "Метрики" — every other label here
// describes content in a plain sentence, and a lone technical noun broke that pattern) reads as a
// recap of what the participant themselves filled in the quiz's leading-indicators question, not
// an analytics-dashboard heading.
const CELL_LABELS = [
  "Что обещал",
  "Что сделал",
  "Что не сделал — и почему",
  "Главный результат недели",
  "Предварительный фокус на следующую неделю",
  "Затык",
  "Запрос к группе",
  "Твои показатели за неделю",
  "Тело и режим",
] as const;

function labelLines(label: string, widthPt: number): number {
  // cellLabel adds letterSpacing:1.2 on top of each glyph's own width, unlike body copy —
  // CHAR_WIDTH_RATIO alone (calibrated for body text) would under-count how wide this text runs.
  const perCharWidth = LABEL_FONT_SIZE * CHAR_WIDTH_RATIO + 1.2;
  const charsPerLine = Math.max(1, Math.floor(widthPt / perCharWidth));
  return Math.max(1, Math.ceil(label.length / charsPerLine));
}

const ROW_LABEL_RESERVE_PT = [0, 1, 2].map((row) => {
  const rowLabels = CELL_LABELS.slice(row * 3, row * 3 + 3);
  const lines = Math.max(...rowLabels.map((l) => labelLines(l, CELL_WIDTH_PT)));
  return lines * LABEL_FONT_SIZE * 1.2 + 6; // + cellLabel's marginBottom
});
const MAX_LABEL_RESERVE_PT = Math.max(...ROW_LABEL_RESERVE_PT);

// Readable-at-a-distance floor: even the densest tier (used only for genuinely long real
// submissions) bottoms out at 10pt now, not the 8.5pt this used to shrink to — legible on paper
// isn't the same bar as legible projected on a screen at the back of a room. The tradeoff is
// real: a higher floor means outlier-length content hits the character-budget safety net sooner
// (see planPage2) instead of shrinking further to fit — deliberate, since a truncated-but-readable
// report beats a complete-but-squinting one for something meant to be read off a projector. In
// practice this floor is a rare fallback now, not a common outcome: giving the grid a full page
// to itself (see file header) means most real submissions land on the largest tier outright.
type DensityTier = { fontSize: number; lineHeight: number; marginBottom: number };
const DENSITY_TIERS: DensityTier[] = [
  { fontSize: 19, lineHeight: 1.38, marginBottom: 26 },
  { fontSize: 17, lineHeight: 1.33, marginBottom: 22 },
  { fontSize: 15, lineHeight: 1.28, marginBottom: 18 },
  { fontSize: 13, lineHeight: 1.26, marginBottom: 14 },
  { fontSize: 11, lineHeight: 1.2, marginBottom: 11 },
];

// Cell's own padding+border (top+bottom) — real rendered space the bordered-card treatment
// consumes that the pre-redesign plain-text cells never had to budget for. Missing this was a
// genuine fit-guarantee bug (caught while working out row spacing below, not by inspection):
// GRID_AVAILABLE_HEIGHT_PT checks would silently under-count required height by ~30pt/row.
const CELL_CHROME_PT = CELL_PADDING_PT * 2 + CELL_BORDER_PT * 2;

function rowHeightAtTier(rowTexts: string[], row: number, tier: DensityTier): number {
  const rowTextHeight = Math.max(...rowTexts.map((t) => estimateTextHeight(t, tier.fontSize, tier.lineHeight, CELL_WIDTH_PT)));
  return ROW_LABEL_RESERVE_PT[row] + rowTextHeight + CELL_CHROME_PT;
}

function gridHeightAtTier(cellTexts: string[], tier: DensityTier): number {
  let total = 0;
  for (let row = 0; row < 3; row++) {
    total += rowHeightAtTier(cellTexts.slice(row * 3, row * 3 + 3), row, tier) + tier.marginBottom;
  }
  return total;
}

function truncateToChars(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > maxChars * 0.6 ? lastSpace : maxChars)}…`;
}

// The name — company title row has no width guard at all otherwise: a real, unremarkable
// company name ("Serikov Logistics & Distribution Group") rendered directly on top of the
// participant's own name at TITLE_FONT_SIZE — caught rendering this redesign's own long-content
// fixture, not by inspection. flexShrink/flexWrap were the first thing tried and don't reliably
// wrap a Text this way on this Yoga binding (consistent with justifyContent:"center" and
// alignContent both being no-ops elsewhere in this file), so the fix is the same
// estimate-a-width-then-truncate approach already used for every other text region here, not a
// CSS layout property. Participant name itself also gets a generous defensive cap — real names
// are always far under it, this only exists so a future data anomaly can't reproduce the bug on
// the one field this function doesn't otherwise touch.
// CHAR_WIDTH_RATIO itself is calibrated for Manrope body copy and deliberately wide/safe for
// that use. Reused as-is here it was overcounting Cormorant Garamond's real width badly enough
// to truncate a plain, short company name ("Abenov Trading", 14 characters) that was nowhere
// close to actually overflowing — caught rendering the redesign's own "short" fixture after the
// font-size bump, not by inspection. A tighter, Cormorant-calibrated ratio fixes the false
// truncation while still leaving real margin before the original overlap bug this whole function
// exists to prevent (the true worst case — a very long company name — still gets truncated, just
// later than before).
const TITLE_CHAR_WIDTH_RATIO = 0.44;
const TITLE_NAME_MAX_CHARS = 60;
const TITLE_SEP_WIDTH_PT = TITLE_FONT_SIZE * TITLE_CHAR_WIDTH_RATIO + 16; // glyph + marginHorizontal:8 both sides
const TITLE_COMPANY_MIN_CHARS = 6; // below this a truncated company reads as noise — drop it instead

function planTitle(participantName: string, company: string | null) {
  const name = truncateToChars(participantName, TITLE_NAME_MAX_CHARS);
  if (!company) return { name, companyText: null };

  const nameWidthPt = name.length * TITLE_FONT_SIZE * TITLE_CHAR_WIDTH_RATIO;
  const companyBudgetPt = CONTENT_WIDTH_PT - nameWidthPt - TITLE_SEP_WIDTH_PT;
  const companyMaxChars = Math.floor(companyBudgetPt / (TITLE_FONT_SIZE * TITLE_CHAR_WIDTH_RATIO));
  if (companyMaxChars < TITLE_COMPANY_MIN_CHARS) return { name, companyText: null };

  return { name, companyText: truncateToChars(company, companyMaxChars) };
}

const DEEP_DIVE_REASON_MAX_CHARS = 260; // ~2-3 lines at the box's fixed size — a flag, not an essay
const INSIGHT_MAX_CHARS = 420; // full-width closing pull-quote, ~4-5 lines at its fixed size
const GOAL_MAX_CHARS = 420;
const GOAL_MIN_CHARS = 180; // never shrunk past this — the goal is the one field every reader needs intact
// Deep-dive reason and insight used to shrink all the way to 0 (i.e. vanish completely) under
// real pressure — caught rendering a long-but-ordinary stress fixture (long goal + a genuine
// deep-dive reason + a genuine insight), where both silently disappeared even though nothing
// about that content was actually extreme. Floors matching GOAL_MIN_CHARS's own logic: shrink
// as far as needed to fit, but always leave a real, present snippet rather than nothing —
// consistent with "a truncated-but-readable report beats a complete-but-squinting one" already
// applied everywhere else in this file.
const DEEP_DIVE_REASON_MIN_CHARS = 70;
const INSIGHT_MIN_CHARS = 90;

// Page 1: goal, deep-dive flag, closing insight — three variable-height regions sharing one
// page's budget (header + title + footer reserved). Shrink priority mirrors the pre-redesign
// logic exactly: insight first (its full text already lives in the app), then deep-dive reason,
// then the goal only as a last resort and never past its floor.
//
// Module-scoped (not local to planPage1) because the JSX below also needs it: the body content
// renders inside a fixed-height, vertically-centered wrapper matching this exact budget, so short
// content centers in the leftover room instead of stacking at the top with the rest of the page
// left bare — same reasoning for GRID_AVAILABLE_HEIGHT_PT further down.
const PAGE1_BODY_HEIGHT_PT = PAGE_HEIGHT_PT - PAGE_PADDING_PT * 2 - HEADER_CHROME_PT - TITLE_CHROME_PT - FOOTER_RESERVE_PT;

function planPage1(d: {
  primaryGoalText: string | null;
  needsDeepDive: string;
  deepDiveReason: string;
  weekInsight: string;
}) {
  const showDeepDive = d.needsDeepDive === "да" || d.needsDeepDive === "не уверен — решу с ведущим";
  const hasDeepDiveReason = showDeepDive && d.deepDiveReason !== EMPTY;
  const hasInsight = d.weekInsight !== EMPTY;

  function computeExtras(goalCap: number, deepDiveCap: number, insightCap: number) {
    const goalText = d.primaryGoalText ? truncateToChars(d.primaryGoalText, goalCap) : null;
    const goalHeight = goalText
      ? GOAL_BOX_PAD_V * 2 + BOX_LABEL_CHROME_PT + GOAL_BOX_MARGIN_B + estimateTextHeight(goalText, GOAL_FONT_SIZE, GOAL_LINE_HEIGHT, GOAL_BOX_WIDTH_PT)
      : 0;

    const deepDiveReasonText = hasDeepDiveReason && deepDiveCap > 0 ? truncateToChars(d.deepDiveReason, deepDiveCap) : null;
    const deepDiveHeight = showDeepDive
      ? DEEP_DIVE_PAD_V * 2 +
        BOX_LABEL_CHROME_PT +
        DEEP_DIVE_MARGIN_B +
        (deepDiveReasonText ? estimateTextHeight(deepDiveReasonText, DEEP_DIVE_FONT_SIZE, DEEP_DIVE_LINE_HEIGHT, GOAL_BOX_WIDTH_PT) : 0)
      : 0;

    const insightText = hasInsight && insightCap > 0 ? truncateToChars(d.weekInsight, insightCap) : null;
    const insightHeight = insightText
      ? INSIGHT_PAD_T + INSIGHT_MARGIN_T + BOX_LABEL_CHROME_PT + estimateTextHeight(insightText, INSIGHT_FONT_SIZE, INSIGHT_LINE_HEIGHT, CONTENT_WIDTH_PT)
      : 0;

    return { goalText, goalHeight, deepDiveReasonText, deepDiveHeight, insightText, insightHeight };
  }

  let goalCap = GOAL_MAX_CHARS;
  let deepDiveCap = DEEP_DIVE_REASON_MAX_CHARS;
  let insightCap = INSIGHT_MAX_CHARS;

  let extras = computeExtras(goalCap, deepDiveCap, insightCap);
  for (let guard = 0; guard < 14 && extras.goalHeight + extras.deepDiveHeight + extras.insightHeight > PAGE1_BODY_HEIGHT_PT; guard++) {
    if (insightCap > INSIGHT_MIN_CHARS) insightCap = Math.max(INSIGHT_MIN_CHARS, insightCap - 80);
    else if (deepDiveCap > DEEP_DIVE_REASON_MIN_CHARS) deepDiveCap = Math.max(DEEP_DIVE_REASON_MIN_CHARS, deepDiveCap - 60);
    else if (goalCap > GOAL_MIN_CHARS) goalCap = Math.max(GOAL_MIN_CHARS, goalCap - 60);
    else break; // everything already at its floor — accept as-is, never drop a block to nothing
    extras = computeExtras(goalCap, deepDiveCap, insightCap);
  }

  const deepDiveLabel = showDeepDive
    ? `Просит глубокий разбор · 30–45 мин${d.needsDeepDive.startsWith("не увер") ? " (не уверен, решит с ведущим)" : ""}`
    : null;

  return {
    goalText: extras.goalText,
    showDeepDive,
    deepDiveLabel,
    deepDiveReasonText: extras.deepDiveReasonText,
    insightText: extras.insightText,
    // @react-pdf/renderer's justifyContent:"center" is also a no-op here (same Yoga gap as
    // alignContent above) — centering is done by hand in the JSX via marginTop, using this
    // estimate. Same conservative-estimate tradeoff as everywhere else in this file: real
    // rendered content tends to be a little shorter than estimated, so the true centering is
    // very slightly bottom-heavy rather than exact — imperceptible, and it never overshoots
    // into the footer, since this is the same total the shrink loop above already bounded.
    bodyHeight: extras.goalHeight + extras.deepDiveHeight + extras.insightHeight,
  };
}

// Page 2: the 9-cell grid alone on its own page — a single-region fit problem now that it isn't
// sharing height with goal/deep-dive/insight, so this is just tier selection plus the same
// last-resort per-cell safety net as before, against a much larger, page-2-only budget.
const PAGE2_HEADER_CHROME_PT = LABEL_FONT_SIZE * 1.2 + 4 + 15;
const GRID_AVAILABLE_HEIGHT_PT = PAGE_HEIGHT_PT - PAGE_PADDING_PT * 2 - PAGE2_HEADER_CHROME_PT - FOOTER_RESERVE_PT;

function planPage2(cellValues: string[]) {
  const cells: { label: string; text: string }[] = CELL_LABELS.map((label, i) => ({ label, text: cellValues[i] }));
  const cellTexts = cells.map((c) => c.text);

  let tier = DENSITY_TIERS[DENSITY_TIERS.length - 1];
  for (const candidate of DENSITY_TIERS) {
    if (gridHeightAtTier(cellTexts, candidate) <= GRID_AVAILABLE_HEIGHT_PT) {
      tier = candidate;
      break;
    }
  }

  // Safety net: even the smallest tier didn't fit (extreme outlier answers) — cap every cell to
  // the character budget that provably fits a 3-row grid at this tier, so the page never spills.
  if (gridHeightAtTier(cellTexts, tier) > GRID_AVAILABLE_HEIGHT_PT) {
    const perRowBudget = GRID_AVAILABLE_HEIGHT_PT / 3 - MAX_LABEL_RESERVE_PT - tier.marginBottom;
    const maxLines = Math.max(1, Math.floor(perRowBudget / (tier.fontSize * tier.lineHeight)));
    const charsPerLine = Math.max(1, Math.floor(CELL_WIDTH_PT / (tier.fontSize * CHAR_WIDTH_RATIO)));
    const maxChars = maxLines * charsPerLine;
    for (const c of cells) c.text = truncateToChars(c.text, maxChars);
  }

  // Vertical spread: @react-pdf/renderer's alignContent is a no-op (tested), so the gap between
  // the 3 rows is computed by hand instead — tier.marginBottom is the guaranteed floor the
  // fit-math above already accounts for; any real leftover (the common case, now that the grid
  // owns a full page — see file header) is split across the 2 inter-row gaps on top of that
  // floor, so the 3 rows spread across the full page rather than clustering at the top.
  const finalTexts = cells.map((c) => c.text);
  const naturalHeight = [0, 1, 2].reduce((sum, row) => sum + rowHeightAtTier(finalTexts.slice(row * 3, row * 3 + 3), row, tier), 0);
  const leftover = Math.max(0, GRID_AVAILABLE_HEIGHT_PT - naturalHeight - tier.marginBottom * 2);
  const rowGap = tier.marginBottom + leftover / 2;

  return { cells, tier, rowGap };
}
// ---------------------------------------------------------------------------------------------

function Cell({ label, text, tier }: { label: string; text: string; tier: DensityTier }) {
  return (
    <View style={styles.cell}>
      <Text style={styles.cellLabel}>{label}</Text>
      <Text style={{ fontSize: tier.fontSize, lineHeight: tier.lineHeight }}>{text || "—"}</Text>
    </View>
  );
}

function Footer({ participantName, dateLabel }: { participantName: string; dateLabel: string }) {
  return (
    <View style={styles.footerRow}>
      <Text style={styles.footerText}>FORUM GROUP · BY ARSLAN AINAKULOV</Text>
      <Text style={styles.footerText}>
        {participantName}
        {dateLabel ? ` · ${dateLabel}` : ""}
      </Text>
    </View>
  );
}

export function WeeklyReportPdf({ data }: { data: WeeklyReportData }) {
  // Sanitized once, up front — every downstream string (char-budget math included) works off
  // this, not the raw data, so truncation estimates and the actual rendered glyphs never
  // disagree with each other (see sanitizeForPdf above).
  const d = {
    ...data,
    participantName: sanitizeForPdf(data.participantName),
    company: data.company ? sanitizeForPdf(data.company) : null,
    primaryGoalText: data.primaryGoalText ? sanitizeForPdf(data.primaryGoalText) : null,
    whatPromised: sanitizeForPdf(data.whatPromised),
    whatDid: sanitizeForPdf(data.whatDid),
    whatNotDid: sanitizeForPdf(data.whatNotDid),
    weekMainResult: sanitizeForPdf(data.weekMainResult),
    nextWeekFocus: sanitizeForPdf(data.nextWeekFocus),
    weekBlocker: sanitizeForPdf(data.weekBlocker),
    groupRequest: sanitizeForPdf(data.groupRequest),
    metrics: sanitizeForPdf(data.metrics),
    bodyAndRoutine: sanitizeForPdf(data.bodyAndRoutine),
    weekInsight: sanitizeForPdf(data.weekInsight),
    deepDiveReason: sanitizeForPdf(data.deepDiveReason),
  };

  const dateLabel = formatDate(data.meetingDate ?? data.submittedAt);
  const { name: titleName, companyText: titleCompanyText } = planTitle(d.participantName, d.company);
  const { goalText, showDeepDive, deepDiveLabel, deepDiveReasonText, insightText, bodyHeight } = planPage1(d);
  const { cells, tier, rowGap } = planPage2([
    d.whatPromised,
    d.whatDid,
    d.whatNotDid,
    d.weekMainResult,
    d.nextWeekFocus,
    d.weekBlocker,
    d.groupRequest,
    d.metrics,
    d.bodyAndRoutine,
  ]);

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.headerRow}>
          <Text style={styles.eyebrow}>FORUM GROUP {dateLabel ? `· ${dateLabel}` : ""}</Text>
          <Text style={styles.selfScore}>
            {data.selfSatisfaction !== null && `Оценка себя: ${data.selfSatisfaction} / 10`}
            {data.selfSatisfaction !== null && data.energyLevel !== null && "   ·   "}
            {data.energyLevel !== null && `Энергия: ${data.energyLevel} / 10`}
          </Text>
        </View>
        <View style={styles.divider} />

        <View style={styles.titleRow}>
          <Text style={styles.titleName}>{titleName}</Text>
          {titleCompanyText && (
            <>
              <Text style={styles.titleSep}>—</Text>
              <Text style={styles.titleCompany}>{titleCompanyText}</Text>
            </>
          )}
        </View>

        {/* A small computed nudge, not the primary fix — justifyContent:"center" is confirmed a
            no-op on this Yoga binding (unlike flex-start/flex-end/space-between on a row's main
            axis, which do work — see styles.headerRow/footerRow), and this file has no reliable
            way to estimate real rendered text height precisely enough for true centering math
            (the conservative, deliberately-oversized estimate everything else here uses on
            purpose — see the file-header comment — makes for a safe fit guarantee but a
            too-small centering offset). The real fix is the roomier fixed box spacing above
            (GOAL_BOX_MARGIN_B etc.) actually filling more of the page on its own; this marginTop
            only keeps the degenerate case (no goal, no deep-dive ask, no insight at all) from
            sitting flush at the top with a dead page below it. Safe by construction: bodyHeight
            is the same conservative total the shrink loop above already bounded to
            PAGE1_BODY_HEIGHT_PT, so this can never push content into the footer. */}
        <View style={{ marginTop: Math.max(0, (PAGE1_BODY_HEIGHT_PT - bodyHeight) / 2) }}>
          {goalText && (
            <View style={styles.goalBox}>
              <Text style={styles.goalLabel}>Первичная цель</Text>
              <Text style={styles.goalText}>{goalText}</Text>
            </View>
          )}

          {showDeepDive && (
            <View style={styles.deepDiveBox}>
              <Text style={styles.goalLabel}>{deepDiveLabel}</Text>
              {deepDiveReasonText && <Text style={styles.deepDiveText}>{deepDiveReasonText}</Text>}
            </View>
          )}

          {insightText && (
            <View style={styles.insightBlock}>
              <Text style={styles.insightLabel}>Главный инсайт недели</Text>
              <Text style={styles.insightText}>{insightText}</Text>
            </View>
          )}
        </View>

        <Footer participantName={d.participantName} dateLabel={dateLabel} />
      </Page>

      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.headerRow}>
          <Text style={styles.eyebrow}>
            {d.participantName} {dateLabel ? `· ${dateLabel}` : ""}
          </Text>
          <Text style={styles.selfScore}>Неделя в деталях</Text>
        </View>
        <View style={styles.divider} />

        {/* 3 explicit rows, not one flex-wrap grid — alignContent (which would otherwise spread
            wrapped rows down the page) is a no-op on this Yoga binding, so rowGap (computed in
            planPage2 by hand) is applied as each row's own marginBottom instead: at least
            tier.marginBottom (the floor the fit-math guarantees), plus a share of any real
            leftover height, so the 3 rows spread across the full page rather than clustering at
            the top the way a bare stack would. */}
        {[0, 1, 2].map((row) => (
          <View key={row} style={[styles.gridRow, { marginBottom: row < 2 ? rowGap : 0 }]}>
            {cells.slice(row * 3, row * 3 + 3).map((c) => (
              <Cell key={c.label} label={c.label} text={c.text} tier={tier} />
            ))}
          </View>
        ))}

        <Footer participantName={d.participantName} dateLabel={dateLabel} />
      </Page>
    </Document>
  );
}
