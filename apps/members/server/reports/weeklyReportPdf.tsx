// One-page-per-participant weekly report, matching the "Орбита" brand's print/light variant
// (light paper background, brass accent, serif headings — as opposed to the app's own dark UI
// theme). @react-pdf/renderer, not a headless browser: no Chromium to bundle/cold-start on
// Vercel, just a React tree that renders straight to a PDF stream.
//
// Third pass, same day. Canvas is now a FIXED 1920×1080 (16:9) — the room's actual screen is a
// Sony 48WD653 (Full HD, 1920×1080) casting this directly, not a document viewed at whatever
// zoom level a PDF reader picks, so the page's own pixel/point dimensions need to actually match
// what fills that screen edge to edge, not just "some wide canvas" whose exact size doesn't
// matter. That reintroduces a real fixed height budget (1080pt, not the previous pass's
// grows-to-fit page) — see the two-tier fallback + character-cap shrink loop below, same
// estimate-then-pick discipline the very first multi-page version of this file used, just with
// one shared tier list for the whole page instead of three independent per-page tier ladders
// (this is one visual unit now, not separate pages that could each pick their own scale).
//
// Also restores support for a real gap the previous two passes introduced: a submission on the
// pre-2026-08-18 form version (weekly.ts's comment documents the full before/after question
// list) has real, substantive answers under old keys this file had stopped reading entirely —
// see weeklyReportData.ts's header for the specific bug (a real participant's already-submitted
// old-version reports started looking mostly blank). Three things only ever appear for such a
// submission, never for a current-version one: the header's self-assessment stat falls back to
// self_satisfaction when goal_progress_pct doesn't exist; the right column falls back to a
// "просит разбор" flag (needs_deep_dive/deep_dive_reason) when business_scan doesn't exist; and
// a closing "Главный инсайт недели" block appears whenever week_insight has real content.
import React from "react";
import { Document, Page, View, Text, Font, StyleSheet } from "@react-pdf/renderer";
import path from "node:path";
import { EMPTY, type WeeklyReportData, type CommitmentStatusRow, type ZoneScanEntry } from "./weeklyReportData";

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

// Орбита brand tokens (packages/brand/src/tokens.ts) — print/light pairing: paper background
// instead of ink, ink text instead of paper, same brass accent either way (brand book's "max 8%
// of any surface, never a fill" rule — used here only as a thin highlight-box tint, cell
// hairlines, and small text accents, same restraint as the app UI's dark theme).
const color = {
  paper: "#EDE3CA",
  ink: "#14110D",
  brass: "#B58A4F",
  mute: "#8A7F63",
  line: "#D9CDAD",
  highlightBg: "#E4D8B8",
  barTrack: "#DED2AF",
};

const TITLE_FONT_SIZE = 64;
const LABEL_FONT_SIZE = 15; // all small uppercase mono labels: eyebrow, selfScore, boxLabel, cellLabel, footerText

const styles = StyleSheet.create({
  page: {
    backgroundColor: color.paper,
    color: color.ink,
    fontFamily: "Manrope",
    padding: 48,
    fontSize: 11,
  },
  headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  headerSide: { flex: 1, flexDirection: "row" },
  headerCenter: { flex: 1, flexDirection: "row", justifyContent: "center" },
  eyebrow: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 2, color: color.mute, textTransform: "uppercase" },
  // Centered in the header's middle third (see headerCenter) — a real request, not just cosmetic:
  // right-flush against a much shorter left-side eyebrow read as lopsided on a screen this wide.
  selfScore: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 2, color: color.mute, textTransform: "uppercase", textAlign: "center" },
  divider: { height: 1, backgroundColor: color.line, marginBottom: 16 },
  titleRow: { flexDirection: "row", alignItems: "baseline", marginBottom: 20 },
  titleName: { fontFamily: "Cormorant Garamond", fontWeight: 600, fontSize: TITLE_FONT_SIZE, color: color.ink },
  titleSep: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontSize: TITLE_FONT_SIZE, color: color.brass, marginHorizontal: 8 },
  titleCompany: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", fontSize: TITLE_FONT_SIZE, color: color.brass },
  topBandRow: { flexDirection: "row" },
  column: { flexDirection: "column" },
  // Shared highlight-box treatment: goal quote, commitments ("что обещал"), attention-zone /
  // deep-dive callout.
  box: { backgroundColor: color.highlightBg, paddingHorizontal: 28 },
  boxLabel: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 2, color: color.mute, textTransform: "uppercase", marginBottom: 9 },
  commitGroupLabel: { fontFamily: "JetBrains Mono", letterSpacing: 1.4, color: color.mute, textTransform: "uppercase" },
  commitItem: { fontFamily: "Manrope", color: color.ink },
  zoneName: { fontFamily: "Manrope", fontWeight: 500, color: color.ink, marginBottom: 5 },
  zoneValue: { fontFamily: "JetBrains Mono", color: color.brass, marginLeft: 14, flexShrink: 0 },
  zoneBarTrack: { height: 7, backgroundColor: color.barTrack, borderRadius: 3, flex: 1 },
  zoneBarFill: { height: 7, backgroundColor: color.brass, borderRadius: 3 },
  calloutText: { fontFamily: "Manrope", color: color.ink },
  // Главный инсайт недели — old-version-only closing block (see file header): a full-width
  // pull-quote below the top band, same restrained top-border treatment (no fill) the very first
  // version of this file used for the same content, so it reads as a closing note rather than
  // another highlight box competing with the ones above it.
  insightBlock: { borderTopWidth: 1, borderTopColor: color.line },
  insightText: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", color: color.ink },
  // Grid cells: a hairline border box per cell, not just floating text with a right gutter — a
  // short answer would otherwise leave a lot of bare paper below it. Rows are three explicit
  // Views (see gridRow), not one flex-wrap container — @react-pdf/renderer's Yoga binding doesn't
  // distribute space via alignContent (tested: silently a no-op), so vertical spreading is
  // computed and applied by hand (see rowGap, applied as marginBottom).
  gridRow: { flexDirection: "row", justifyContent: "space-between" },
  // padding/borderWidth here must match CELL_PADDING_PT/CELL_BORDER_PT below (not referenced
  // directly — those are declared later, in the layout-math section, and this StyleSheet.create
  // call runs at module load before they'd be initialized).
  cell: { width: "31%", padding: 12, borderWidth: 1, borderColor: color.line, borderRadius: 3 },
  cellLabel: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 1.2, color: color.mute, textTransform: "uppercase", marginBottom: 7 },
  cellText: { fontFamily: "Manrope", color: color.ink },
  footerRow: {
    position: "absolute",
    bottom: 30,
    left: 48,
    right: 48,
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
// type it often enough (goal/metrics/commitment free-text; it's a dedicated key on common KZ
// keyboard layouts) that @react-pdf/renderer's missing-glyph fallback showed up as a stray
// unrelated mark in a live report. Swapped for the common informal Cyrillic abbreviation at
// render time only — the stored answer, and every other place that displays it, is untouched.
function sanitizeForPdf(text: string): string {
  return text.replace(/₸/g, "тг");
}

function sanitizeCommitments(rows: CommitmentStatusRow[]): CommitmentStatusRow[] {
  return rows.map((r) => ({ ...r, action: sanitizeForPdf(r.action) }));
}

function sanitizeZones(zones: ZoneScanEntry[]): ZoneScanEntry[] {
  return zones.map((z) => ({ ...z, name: sanitizeForPdf(z.name) }));
}

// --- Layout math -----------------------------------------------------------------------------
//
// @react-pdf/renderer has no "shrink to fit" or measure-before-render API and no way to ask it
// how tall a rendered block turned out — the page's height has to be decided BEFORE rendering,
// from an estimate. Fixed 1920×1080 canvas (see file header) means a real budget again: try the
// larger tier with full, untruncated text first (the common case lands here); fall to the
// smaller tier if that alone is enough; only if NEITHER tier fits in full does the shrink loop
// reduce character caps toward floors, smallest tier, last resort — a block truncates, it never
// disappears. Estimates stay deliberately conservative (wider assumed glyphs than Manrope/
// JetBrains Mono actually render) so the common case comfortably fits.
const PAGE_WIDTH_PT = 1920;
const PAGE_HEIGHT_PT = 1080;
const PAGE_PADDING_PT = 48;
const CONTENT_WIDTH_PT = PAGE_WIDTH_PT - PAGE_PADDING_PT * 2;
const COLUMN_GAP_PT = 48;
const COLUMN_WIDTH_PT = (CONTENT_WIDTH_PT - COLUMN_GAP_PT) / 2;
const BOX_PAD_V = 16;
const BOX_HORIZONTAL_PAD_PT = 56; // box style's paddingHorizontal: 28, both sides
const CHAR_WIDTH_RATIO = 0.56; // conservative average glyph width for Manrope body copy, as a
// fraction of font size — deliberately generous so height estimates skew tall, not short.
const HEADER_CHROME_PT = LABEL_FONT_SIZE * 1.2 + 4 + 16; // headerRow (label line height + margin) + divider
const TITLE_CHROME_PT = TITLE_FONT_SIZE * 1.15 + 20; // titleRow line height + marginBottom
const FOOTER_RESERVE_PT = 62; // fixed footer's own box plus breathing room above it
const BOX_LABEL_CHROME_PT = LABEL_FONT_SIZE * 1.2 + 9; // boxLabel's own line height + its marginBottom
const BAND_GAP_PT = 30; // gap after the top band, before whatever comes next (insight or grid)
const INSIGHT_GAP_PT = 26; // gap after the insight block, before the grid (only present with insight)

const PAGE_BODY_HEIGHT_PT = PAGE_HEIGHT_PT - PAGE_PADDING_PT * 2 - HEADER_CHROME_PT - TITLE_CHROME_PT - FOOTER_RESERVE_PT;

function estimateTextHeight(text: string, fontSize: number, lineHeight: number, widthPt: number): number {
  const charsPerLine = Math.max(1, Math.floor(widthPt / (fontSize * CHAR_WIDTH_RATIO)));
  const paragraphs = (text || "—").split("\n");
  let lines = 0;
  for (const p of paragraphs) lines += Math.max(1, Math.ceil(p.length / charsPerLine));
  return lines * fontSize * lineHeight;
}

function truncateToChars(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > maxChars * 0.6 ? lastSpace : maxChars)}…`;
}

// Title row width guard: a real, unremarkable company name rendered directly on top of the
// participant's own name at TITLE_FONT_SIZE otherwise (flexShrink/flexWrap don't reliably wrap a
// Text on this Yoga binding, and justifyContent:"center" is confirmed a no-op too — flex-start/
// flex-end/space-between on a row's main axis do work, see headerRow/footerRow), so this
// estimates a width budget and truncates instead of relying on CSS layout.
const TITLE_CHAR_WIDTH_RATIO = 0.44; // calibrated for Cormorant Garamond, not Manrope's CHAR_WIDTH_RATIO
const TITLE_NAME_MAX_CHARS = 70;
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

// Header stat: goal_progress_pct (+ history delta) on a current-version submission, falling back
// to self_satisfaction ("Оценка себя: X/10" — the pre-2026-08-18 self-assessment scale) on an
// old-version one where goal_progress_pct doesn't exist at all.
function selfStatLabel(goalProgressPct: number | null, previousGoalProgressPct: number | null, selfSatisfaction: number | null): string | null {
  if (goalProgressPct !== null) {
    if (previousGoalProgressPct === null) return `Цель: ${goalProgressPct}%`;
    const delta = goalProgressPct - previousGoalProgressPct;
    return `Цель: ${goalProgressPct}% (${delta >= 0 ? "+" : ""}${delta}%)`;
  }
  return selfSatisfaction !== null ? `Оценка себя: ${selfSatisfaction} / 10` : null;
}

// --- Shared tiers ------------------------------------------------------------------------------
// One list for the whole page (not independent per-section tiers) — this is one visual unit now,
// not separate pages that could each pick their own scale, so everything shrinks together to
// stay visually consistent.
type Tier = {
  goalFontSize: number;
  goalLineHeight: number;
  commitFontSize: number;
  commitLineHeight: number;
  commitLabelSize: number;
  zoneNameSize: number;
  zoneNameLineHeight: number;
  zoneValueSize: number;
  zoneRowGap: number;
  calloutFontSize: number;
  calloutLineHeight: number;
  insightFontSize: number;
  insightLineHeight: number;
  gridFontSize: number;
  gridLineHeight: number;
  gridRowGap: number;
};

const TIERS: Tier[] = [
  {
    goalFontSize: 34, goalLineHeight: 1.22,
    commitFontSize: 20, commitLineHeight: 1.3, commitLabelSize: 15,
    zoneNameSize: 23, zoneNameLineHeight: 1.24, zoneValueSize: 29, zoneRowGap: 18,
    calloutFontSize: 22, calloutLineHeight: 1.3,
    insightFontSize: 28, insightLineHeight: 1.28,
    gridFontSize: 26, gridLineHeight: 1.26, gridRowGap: 20,
  },
  {
    goalFontSize: 26, goalLineHeight: 1.24,
    commitFontSize: 16, commitLineHeight: 1.28, commitLabelSize: 13,
    zoneNameSize: 18, zoneNameLineHeight: 1.24, zoneValueSize: 23, zoneRowGap: 14,
    calloutFontSize: 17, calloutLineHeight: 1.28,
    insightFontSize: 22, insightLineHeight: 1.26,
    gridFontSize: 20, gridLineHeight: 1.24, gridRowGap: 16,
  },
];

const GOAL_BOX_MARGIN_B = 20;
const GOAL_MAX_CHARS = 420;
const GOAL_MIN_CHARS = 180; // never shrunk past this — the goal is the one field every reader needs intact
const COMMIT_ACTION_MAX_CHARS = 170; // short_text in the source form
const COMMIT_ACTION_MIN_CHARS = 60;
const COMMIT_ITEM_GAP_PT = 7;
const COMMIT_GROUP_GAP_PT = 11;
const COMMIT_LABEL_MARGIN_B_PT = 7;

type CommitLine = { kind: "label" | "item"; text: string };

function planCommitmentLines(
  tier: Tier,
  businessCommitments: CommitmentStatusRow[],
  personalCommitments: CommitmentStatusRow[],
  actionCap: number
): { lines: CommitLine[]; height: number } {
  const lines: CommitLine[] = [];
  if (businessCommitments.length === 0 && personalCommitments.length === 0) {
    lines.push({ kind: "item", text: "Нет обязательств с прошлой встречи." });
  } else {
    if (businessCommitments.length > 0) {
      lines.push({ kind: "label", text: "По бизнесу" });
      for (const c of businessCommitments) lines.push({ kind: "item", text: `${truncateToChars(c.action, actionCap)} — ${c.status}` });
    }
    if (personalCommitments.length > 0) {
      lines.push({ kind: "label", text: "По жизни" });
      for (const c of personalCommitments) lines.push({ kind: "item", text: `${truncateToChars(c.action, actionCap)} — ${c.status}` });
    }
  }

  let height = 0;
  lines.forEach((line, i) => {
    height +=
      line.kind === "label"
        ? tier.commitLabelSize * 1.2 + COMMIT_LABEL_MARGIN_B_PT
        : estimateTextHeight(line.text, tier.commitFontSize, tier.commitLineHeight, COLUMN_WIDTH_PT - BOX_HORIZONTAL_PAD_PT);
    const next = lines[i + 1];
    if (next) height += next.kind === "label" ? COMMIT_GROUP_GAP_PT : COMMIT_ITEM_GAP_PT;
  });
  return { lines, height };
}

function planLeftColumn(
  tier: Tier,
  d: { primaryGoalText: string | null; businessCommitments: CommitmentStatusRow[]; personalCommitments: CommitmentStatusRow[] },
  columnWidthPt: number,
  goalCap: number,
  actionCap: number
) {
  const boxWidthPt = columnWidthPt - BOX_HORIZONTAL_PAD_PT;
  const goalText = d.primaryGoalText ? truncateToChars(d.primaryGoalText, goalCap) : null;
  const goalHeight = goalText
    ? BOX_PAD_V * 2 + BOX_LABEL_CHROME_PT + GOAL_BOX_MARGIN_B + estimateTextHeight(goalText, tier.goalFontSize, tier.goalLineHeight, boxWidthPt)
    : 0;
  const { lines: commitLines, height: commitLinesHeight } = planCommitmentLines(tier, d.businessCommitments, d.personalCommitments, actionCap);
  const commitBoxHeight = BOX_PAD_V * 2 + BOX_LABEL_CHROME_PT + commitLinesHeight;
  return { goalText, commitLines, height: goalHeight + commitBoxHeight };
}

// --- Right column: business_scan (5 zones) + attention callout, OR (old-version fallback, see
// file header) just a "просит разбор" flag with no zones at all --------------------------------
const ZONE_NAME_COL_WIDTH_PT = COLUMN_WIDTH_PT * 0.56; // name | bar | value, all one row — see below
const ZONE_BAR_ROW_MIN_PT = 18;
// The "N / 10" value text sits in this row too, not just the ~7pt-tall bar — a fixed pixel guess
// here undercounted real height once already this session (the value text WRAPPED at a large
// enough font size, silently doubling the row) — see zoneValue's style comment for the matching
// rendering-side fix. Both sides have to move together or the bug comes back.
function zoneBarRowHeight(tier: Tier): number {
  return Math.max(ZONE_BAR_ROW_MIN_PT, tier.zoneValueSize * 1.2);
}
const ATTENTION_BOX_MARGIN_T_PT = 24;
const CALLOUT_REASON_MAX_CHARS = 260;
const CALLOUT_REASON_MIN_CHARS = 70;

function planScanColumn(tier: Tier, d: { businessScan: ZoneScanEntry[]; attentionZone: string; attentionZoneReason: string }, columnWidthPt: number, reasonCap: number) {
  const hasAttention = d.attentionZone !== EMPTY;
  const hasReason = hasAttention && d.attentionZoneReason !== EMPTY;
  const boxWidthPt = columnWidthPt - BOX_HORIZONTAL_PAD_PT;

  // Name, bar, and value all share ONE row (not name-above-bar-below, tried first): 5 zones
  // stacked two lines each ate well over half the whole page's body budget on its own, on a
  // fixed 1080pt canvas, squeezing the grid below it down to almost nothing — a real problem
  // this file's earlier grows-to-fit page never had to solve (caught rendering this file's own
  // fixtures: a perfectly ordinary short submission needed a real 2nd page). Row height is
  // whichever of the three is tallest — usually the value text, but a genuinely long zone name
  // wrapping past one line at ZONE_NAME_COL_WIDTH_PT is still accounted for, not assumed away.
  const zonesHeight =
    d.businessScan.reduce((sum, z) => sum + Math.max(estimateTextHeight(z.name, tier.zoneNameSize, tier.zoneNameLineHeight, ZONE_NAME_COL_WIDTH_PT), zoneBarRowHeight(tier)), 0) +
    tier.zoneRowGap * Math.max(0, d.businessScan.length - 1);
  const reasonText = hasReason ? truncateToChars(d.attentionZoneReason, reasonCap) : null;
  const attentionHeight = hasAttention
    ? BOX_PAD_V * 2 + BOX_LABEL_CHROME_PT + (reasonText ? estimateTextHeight(reasonText, tier.calloutFontSize, tier.calloutLineHeight, boxWidthPt) : 0)
    : 0;

  return { hasAttention, reasonText, height: zonesHeight + (hasAttention ? ATTENTION_BOX_MARGIN_T_PT : 0) + attentionHeight };
}

function planDeepDiveColumn(tier: Tier, d: { needsDeepDive: string; deepDiveReason: string }, columnWidthPt: number, reasonCap: number) {
  const hasReason = d.deepDiveReason !== EMPTY;
  const boxWidthPt = columnWidthPt - BOX_HORIZONTAL_PAD_PT;
  const reasonText = hasReason ? truncateToChars(d.deepDiveReason, reasonCap) : null;
  const label = `Просит глубокий разбор · 30–45 мин${d.needsDeepDive.startsWith("не увер") ? " (не уверен, решит с ведущим)" : ""}`;
  const height = BOX_PAD_V * 2 + BOX_LABEL_CHROME_PT + (reasonText ? estimateTextHeight(reasonText, tier.calloutFontSize, tier.calloutLineHeight, boxWidthPt) : 0);
  return { label, reasonText, height };
}

// --- Главный инсайт недели (old-version only — see file header) ------------------------------
const INSIGHT_MAX_CHARS = 420;
const INSIGHT_MIN_CHARS = 90;

function planInsight(tier: Tier, weekInsight: string, cap: number) {
  const text = weekInsight !== EMPTY ? truncateToChars(weekInsight, cap) : null;
  const height = text ? 18 + BOX_LABEL_CHROME_PT + estimateTextHeight(text, tier.insightFontSize, tier.insightLineHeight, CONTENT_WIDTH_PT) : 0;
  return { text, height };
}

// --- Bottom band: the 9-cell grid over the current field list --------------------------------
const CELL_LABELS = [
  "Что сделал",
  "Что не сделал — и почему",
  "Затык",
  "Что уже пробовал",
  "Запрос к группе",
  "Что нужно от группы",
  "Твои показатели за неделю",
  "Насколько неделя приблизила к цели",
  "Тело и режим",
] as const;

const GRID_CELL_MAX_CHARS = 700; // generous flat cap — a sanity ceiling, not something normal answers approach
const CELL_PADDING_PT = 13;
const CELL_BORDER_PT = 1;
const CELL_CHROME_PT = CELL_PADDING_PT * 2 + CELL_BORDER_PT * 2; // cell's own padding+border (top+bottom)
const CELL_WIDTH_PT = CONTENT_WIDTH_PT * 0.31 - CELL_PADDING_PT * 2 - CELL_BORDER_PT * 2; // matches cell style's width: "31%"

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
  return lines * LABEL_FONT_SIZE * 1.2 + 7; // + cellLabel's marginBottom
});
const MAX_LABEL_RESERVE_PT = Math.max(...ROW_LABEL_RESERVE_PT);

function rowHeightAtTier(rowTexts: string[], row: number, tier: Tier): number {
  const rowTextHeight = Math.max(...rowTexts.map((t) => estimateTextHeight(t, tier.gridFontSize, tier.gridLineHeight, CELL_WIDTH_PT)));
  return ROW_LABEL_RESERVE_PT[row] + rowTextHeight + CELL_CHROME_PT;
}

// 3 rows, 2 gaps BETWEEN them — this is the one true formula for the grid's total height, used
// both to decide whether the safety-net truncation below needs to trigger AND as the height this
// function actually reports back. An earlier version of this used two different formulas for
// those two things (one counting 3 gaps, the other 2, and then silently clamping the reported
// height down to whatever budget it was given regardless of whether the truncation pass actually
// got real content under that budget) — the clamp meant a grid that genuinely didn't fit still
// reported "I fit," so the outer fit check never caught it and a perfectly ordinary short
// submission spilled onto a real second page (caught rendering this file's own fixtures: the
// SHORT fixture spilled while a much longer stress fixture didn't, which is only possible if the
// reported height wasn't the real one).
function gridHeightAtTier(cellTexts: string[], tier: Tier): number {
  let total = 0;
  for (let row = 0; row < 3; row++) total += rowHeightAtTier(cellTexts.slice(row * 3, row * 3 + 3), row, tier);
  return total + tier.gridRowGap * 2;
}

function planGrid(tier: Tier, cellValues: string[], budgetPt: number) {
  const cells = CELL_LABELS.map((label, i) => ({ label, text: truncateToChars(cellValues[i], GRID_CELL_MAX_CHARS) }));
  const cellTexts = cells.map((c) => c.text);

  // Safety net: even this shrink pass's tier didn't fit (extreme outlier answers) — cap every
  // cell to the character budget that provably fits a 3-row grid at this tier, so the page never
  // spills.
  if (gridHeightAtTier(cellTexts, tier) > budgetPt) {
    const perRowBudget = budgetPt / 3 - MAX_LABEL_RESERVE_PT - tier.gridRowGap;
    const maxLines = Math.max(1, Math.floor(perRowBudget / (tier.gridFontSize * tier.gridLineHeight)));
    const charsPerLine = Math.max(1, Math.floor(CELL_WIDTH_PT / (tier.gridFontSize * CHAR_WIDTH_RATIO)));
    const maxChars = maxLines * charsPerLine;
    for (const c of cells) c.text = truncateToChars(c.text, maxChars);
  }

  const finalTexts = cells.map((c) => c.text);
  const height = gridHeightAtTier(finalTexts, tier); // honest — see comment above, never clamped
  const naturalRowsHeight = height - tier.gridRowGap * 2;
  const leftover = Math.max(0, budgetPt - height);
  const rowGap = tier.gridRowGap + leftover / 2;

  return { cells, height: naturalRowsHeight + rowGap * 2, rowGap };
}
// ---------------------------------------------------------------------------------------------

function Cell({ label, text, tier }: { label: string; text: string; tier: Tier }) {
  return (
    <View style={styles.cell}>
      <Text style={styles.cellLabel}>{label}</Text>
      <Text style={[styles.cellText, { fontSize: tier.gridFontSize, lineHeight: tier.gridLineHeight }]}>{text || "—"}</Text>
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
    businessCommitments: sanitizeCommitments(data.businessCommitments),
    personalCommitments: sanitizeCommitments(data.personalCommitments),
    whatDid: sanitizeForPdf(data.whatDid),
    whatNotDid: sanitizeForPdf(data.whatNotDid),
    metrics: sanitizeForPdf(data.metrics),
    businessScan: sanitizeZones(data.businessScan),
    attentionZone: sanitizeForPdf(data.attentionZone),
    attentionZoneReason: sanitizeForPdf(data.attentionZoneReason),
    weekInsight: sanitizeForPdf(data.weekInsight),
    deepDiveReason: sanitizeForPdf(data.deepDiveReason),
    weekBlocker: sanitizeForPdf(data.weekBlocker),
    blockerAttempts: sanitizeForPdf(data.blockerAttempts),
    groupRequest: sanitizeForPdf(data.groupRequest),
    groupRequestType: sanitizeForPdf(data.groupRequestType),
    bodyAndRoutine: sanitizeForPdf(data.bodyAndRoutine),
  };

  const dateLabel = formatDate(data.meetingDate ?? data.submittedAt);
  const { name: titleName, companyText: titleCompanyText } = planTitle(d.participantName, d.company);
  const selfLabel = selfStatLabel(d.goalProgressPct, d.previousGoalProgressPct, d.selfSatisfaction);

  const hasScanContent = d.businessScan.length > 0;
  const showDeepDiveFlag = !hasScanContent && (d.needsDeepDive === "да" || d.needsDeepDive.startsWith("не увер"));
  const hasRightColumn = hasScanContent || showDeepDiveFlag;
  const hasInsight = d.weekInsight !== EMPTY;
  const gridValues = [
    d.whatDid,
    d.whatNotDid,
    d.weekBlocker,
    d.blockerAttempts,
    d.groupRequest,
    d.groupRequestType,
    d.metrics,
    d.weeklyProgress !== null ? `${d.weeklyProgress}/10` : EMPTY,
    d.bodyAndRoutine,
  ];

  function computeExtras(tier: Tier, goalCap: number, actionCap: number, reasonCap: number, insightCap: number) {
    const leftColumnWidthPt = hasRightColumn ? COLUMN_WIDTH_PT : CONTENT_WIDTH_PT;
    const leftColumn = planLeftColumn(tier, d, leftColumnWidthPt, goalCap, actionCap);
    const scanColumn = hasScanContent ? planScanColumn(tier, d, COLUMN_WIDTH_PT, reasonCap) : null;
    const deepDiveColumn = showDeepDiveFlag ? planDeepDiveColumn(tier, d, COLUMN_WIDTH_PT, reasonCap) : null;
    const topBandHeight = hasRightColumn ? Math.max(leftColumn.height, (scanColumn ?? deepDiveColumn)!.height) : leftColumn.height;
    const insight = hasInsight ? planInsight(tier, d.weekInsight, insightCap) : { text: null, height: 0 };
    const gridBudget = Math.max(200, PAGE_BODY_HEIGHT_PT - topBandHeight - BAND_GAP_PT - (hasInsight ? insight.height + INSIGHT_GAP_PT : 0));
    const grid = planGrid(tier, gridValues, gridBudget);
    const total = topBandHeight + BAND_GAP_PT + (hasInsight ? insight.height + INSIGHT_GAP_PT : 0) + grid.height;
    return { leftColumn, scanColumn, deepDiveColumn, topBandHeight, insight, grid, total };
  }

  function fits(extras: ReturnType<typeof computeExtras>): boolean {
    return extras.total <= PAGE_BODY_HEIGHT_PT;
  }

  let tier = TIERS[TIERS.length - 1];
  let extras = computeExtras(tier, GOAL_MAX_CHARS, COMMIT_ACTION_MAX_CHARS, CALLOUT_REASON_MAX_CHARS, INSIGHT_MAX_CHARS);
  let picked = false;
  for (const candidate of TIERS) {
    const candidateExtras = computeExtras(candidate, GOAL_MAX_CHARS, COMMIT_ACTION_MAX_CHARS, CALLOUT_REASON_MAX_CHARS, INSIGHT_MAX_CHARS);
    if (fits(candidateExtras)) {
      tier = candidate;
      extras = candidateExtras;
      picked = true;
      break;
    }
  }
  if (!picked) {
    // Neither tier fit in full — shrink toward floors at the smallest tier (insight first, then
    // the callout reason, then commitment action text, then the goal only as a last resort and
    // never past its floor) — never drop a block to nothing, same discipline this file has kept
    // since its first version.
    let goalCap = GOAL_MAX_CHARS;
    let actionCap = COMMIT_ACTION_MAX_CHARS;
    let reasonCap = CALLOUT_REASON_MAX_CHARS;
    let insightCap = INSIGHT_MAX_CHARS;
    extras = computeExtras(tier, goalCap, actionCap, reasonCap, insightCap);
    for (let guard = 0; guard < 20 && !fits(extras); guard++) {
      if (hasInsight && insightCap > INSIGHT_MIN_CHARS) insightCap = Math.max(INSIGHT_MIN_CHARS, insightCap - 60);
      else if (reasonCap > CALLOUT_REASON_MIN_CHARS) reasonCap = Math.max(CALLOUT_REASON_MIN_CHARS, reasonCap - 40);
      else if (actionCap > COMMIT_ACTION_MIN_CHARS) actionCap = Math.max(COMMIT_ACTION_MIN_CHARS, actionCap - 40);
      else if (goalCap > GOAL_MIN_CHARS) goalCap = Math.max(GOAL_MIN_CHARS, goalCap - 60);
      else break; // everything already at its floor — accept as-is (planGrid's own safety net still applies)
      extras = computeExtras(tier, goalCap, actionCap, reasonCap, insightCap);
    }
  }

  const { leftColumn, scanColumn, deepDiveColumn, insight, grid } = extras;

  return (
    <Document>
      <Page size={{ width: PAGE_WIDTH_PT, height: PAGE_HEIGHT_PT }} style={styles.page}>
        <View style={styles.headerRow}>
          <View style={styles.headerSide}>
            <Text style={styles.eyebrow}>FORUM GROUP {dateLabel ? `· ${dateLabel}` : ""}</Text>
          </View>
          <View style={styles.headerCenter}>
            <Text style={styles.selfScore}>
              {selfLabel}
              {selfLabel && d.energyLevel !== null && "   ·   "}
              {d.energyLevel !== null && `Энергия: ${d.energyLevel} / 10`}
            </Text>
          </View>
          <View style={styles.headerSide} />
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

        <View style={[styles.topBandRow, { marginBottom: BAND_GAP_PT }]}>
          <View style={[styles.column, { width: hasRightColumn ? COLUMN_WIDTH_PT : CONTENT_WIDTH_PT }]}>
            {leftColumn.goalText && (
              <View style={[styles.box, { paddingVertical: BOX_PAD_V, marginBottom: GOAL_BOX_MARGIN_B }]}>
                <Text style={styles.boxLabel}>Первичная цель</Text>
                <Text style={{ fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", fontSize: tier.goalFontSize, lineHeight: tier.goalLineHeight, color: color.ink }}>
                  {leftColumn.goalText}
                </Text>
              </View>
            )}

            <View style={[styles.box, { paddingVertical: BOX_PAD_V }]}>
              <Text style={styles.boxLabel}>Что обещал</Text>
              {leftColumn.commitLines.map((line, i) =>
                line.kind === "label" ? (
                  <Text
                    key={i}
                    style={[
                      styles.commitGroupLabel,
                      { fontSize: tier.commitLabelSize, marginBottom: COMMIT_LABEL_MARGIN_B_PT, marginTop: i === 0 ? 0 : COMMIT_GROUP_GAP_PT },
                    ]}
                  >
                    {line.text}
                  </Text>
                ) : (
                  <Text
                    key={i}
                    style={[
                      styles.commitItem,
                      {
                        fontSize: tier.commitFontSize,
                        lineHeight: tier.commitLineHeight,
                        // Only add a gap below when the NEXT line is another item — a following
                        // label already carries its own marginTop above, and stacking both would
                        // double the gap the height estimate only counts once.
                        marginBottom: leftColumn.commitLines[i + 1]?.kind === "item" ? COMMIT_ITEM_GAP_PT : 0,
                      },
                    ]}
                  >
                    {line.text}
                  </Text>
                )
              )}
            </View>
          </View>

          {hasScanContent && scanColumn && (
            <View style={[styles.column, { width: COLUMN_WIDTH_PT, marginLeft: COLUMN_GAP_PT }]}>
              {d.businessScan.map((zone, i) => {
                const pct = zone.value !== null ? Math.max(0, Math.min(100, ((zone.value - d.businessScanMin) / (d.businessScanMax - d.businessScanMin)) * 100)) : 0;
                return (
                  <View
                    key={zone.key}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      minHeight: zoneBarRowHeight(tier),
                      marginBottom: i < d.businessScan.length - 1 ? tier.zoneRowGap : 0,
                    }}
                  >
                    <Text style={[styles.zoneName, { width: ZONE_NAME_COL_WIDTH_PT, marginBottom: 0, fontSize: tier.zoneNameSize, lineHeight: tier.zoneNameLineHeight }]}>
                      {zone.name}
                    </Text>
                    <View style={styles.zoneBarTrack}>
                      <View style={[styles.zoneBarFill, { width: `${pct}%` }]} />
                    </View>
                    {/* No fixed width here on purpose — see zoneBarRowHeight's comment above.
                        flexShrink:0 keeps zoneBarTrack's flex:1 from squeezing this text instead
                        of a width guess. */}
                    <Text style={[styles.zoneValue, { fontSize: tier.zoneValueSize, lineHeight: 1.2 }]}>
                      {zone.value !== null ? `${zone.value} / ${d.businessScanMax}` : "—"}
                    </Text>
                  </View>
                );
              })}

              {scanColumn.hasAttention && (
                <View style={[styles.box, { paddingVertical: BOX_PAD_V, marginTop: ATTENTION_BOX_MARGIN_T_PT }]}>
                  <Text style={styles.boxLabel}>Ограничивает больше всего · {d.attentionZone}</Text>
                  {scanColumn.reasonText && (
                    <Text style={[styles.calloutText, { fontSize: tier.calloutFontSize, lineHeight: tier.calloutLineHeight }]}>{scanColumn.reasonText}</Text>
                  )}
                </View>
              )}
            </View>
          )}

          {showDeepDiveFlag && deepDiveColumn && (
            <View style={[styles.column, { width: COLUMN_WIDTH_PT, marginLeft: COLUMN_GAP_PT, justifyContent: "flex-start" }]}>
              <View style={[styles.box, { paddingVertical: BOX_PAD_V }]}>
                <Text style={styles.boxLabel}>{deepDiveColumn.label}</Text>
                {deepDiveColumn.reasonText && (
                  <Text style={[styles.calloutText, { fontSize: tier.calloutFontSize, lineHeight: tier.calloutLineHeight }]}>{deepDiveColumn.reasonText}</Text>
                )}
              </View>
            </View>
          )}
        </View>

        {insight.text && (
          <View style={[styles.insightBlock, { paddingTop: 16, marginBottom: INSIGHT_GAP_PT }]}>
            <Text style={styles.boxLabel}>Главный инсайт недели</Text>
            <Text style={[styles.insightText, { fontSize: tier.insightFontSize, lineHeight: tier.insightLineHeight }]}>{insight.text}</Text>
          </View>
        )}

        {[0, 1, 2].map((row) => (
          <View key={row} style={[styles.gridRow, { marginBottom: row < 2 ? grid.rowGap : 0 }]}>
            {grid.cells.slice(row * 3, row * 3 + 3).map((c) => (
              <Cell key={c.label} label={c.label} text={c.text} tier={tier} />
            ))}
          </View>
        ))}

        <Footer participantName={d.participantName} dateLabel={dateLabel} />
      </Page>
    </Document>
  );
}
