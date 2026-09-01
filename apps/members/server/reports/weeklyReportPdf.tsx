// Three-page-per-participant weekly report, matching the "Орбита" brand's print/light variant
// (the example PDF the admin/organizer already uses — light paper background, brass accent,
// serif headings — as opposed to the app's own dark UI theme). @react-pdf/renderer, not a
// headless browser: no Chromium to bundle/cold-start on Vercel, just a React tree that renders
// straight to a PDF stream.
//
// Rewritten 2026-09-01 (bug fix, not a cosmetic pass): the previous two-page version of this
// file still read the OLD, pre-2026-08-18 weekly.ts keys (self_satisfaction, what_promised,
// week_main_result, next_week_focus, week_insight, needs_deep_dive, deep_dive_reason) — every
// one of those questions was deleted in that redesign, so this report showed "—"/nothing for
// all of them on every current submission, and never read any of the actual new content
// (last_commitments, goal_progress_pct, business_scan, attention_zone, group_request_type) at
// all. This version's content model matches weekly.ts's CURRENT questions (see that file), not
// a 1:1 key-rename of the old layout — the old 2-page split (goal/deep-dive/insight vs. a
// 9-cell grid) no longer maps onto what the form asks, so the split changed too:
//   Page 1 "Обзор" — the primary goal quote (unchanged) + "Что обещал" (last_commitments,
//     grouped business/personal with a status per commitment — replaces the old free-text
//     what_promised retype).
//   Page 2 "Бизнес-скан" — business_scan's 5 named zones as a small bar chart, plus a callout
//     for attention_zone/attention_zone_reason (replaces the old deep-dive-request callout; a
//     deep-dive ask is now just one of group_request_type's options, shown on page 3 instead).
//   Page 3 "Неделя в деталях" — the same 9-cell grid concept as before, now over the 9 fields
//     that are either unchanged (what_did, what_not_did, week_blocker, blocker_attempts,
//     group_request_sentence, metric_values, body_and_routine) or new (weekly_progress's own
//     cell — it was answered but never actually shown before; group_request_type).
// A submission still on the pre-redesign form version (Группа 1's meeting 12 weekly, left there
// on purpose — see weekly.ts) has no business_scan/attention_zone questions at all: page 2 is
// simply omitted for it (see the `d.businessScan.length > 0 &&` guard below) rather than
// rendering an empty scan page.
//
// Field mapping for "что обещал" is deliberate, same rationale that governed it before: this
// shows the actual structured commitment + its participant-rated status, not a free-text retype.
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

// Sized for projection, not just paper — read off a screen at the back of a room, not held in a
// hand. Every size below is shared between the visual styles and the layout-fit math further
// down, so the two can't silently drift apart.
const TITLE_FONT_SIZE = 56;
const LABEL_FONT_SIZE = 13; // all small uppercase mono labels: eyebrow, selfScore, boxLabel, cellLabel, footerText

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
  // Shared highlight-box treatment: goal quote, commitments ("что обещал"), attention-zone callout.
  box: { backgroundColor: color.highlightBg, paddingHorizontal: 24 },
  boxLabel: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 2, color: color.mute, textTransform: "uppercase", marginBottom: 8 },
  goalText: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic" },
  commitGroupLabel: { fontFamily: "JetBrains Mono", letterSpacing: 1.4, color: color.mute, textTransform: "uppercase" },
  commitItem: { fontFamily: "Manrope", color: color.ink },
  zoneName: { fontFamily: "Manrope", fontWeight: 500, color: color.ink },
  zoneValue: { fontFamily: "JetBrains Mono", color: color.brass },
  zoneBarTrack: { height: 6, backgroundColor: color.barTrack, borderRadius: 3, flex: 1 },
  zoneBarFill: { height: 6, backgroundColor: color.brass, borderRadius: 3 },
  attentionText: { fontFamily: "Manrope", color: color.ink },
  // Grid cells (page 3): a hairline border box per cell, not just floating text with a right
  // gutter — a short answer would otherwise leave a lot of bare paper below it. Rows are three
  // explicit Views (see gridRow), not one flex-wrap container — @react-pdf/renderer's Yoga
  // binding doesn't distribute space via alignContent (tested: silently a no-op), so vertical
  // spreading is computed and applied by hand (see planGridPage's rowGap, applied as marginBottom).
  gridRow: { flexDirection: "row", justifyContent: "space-between" },
  // padding/borderWidth here must match CELL_PADDING_PT/CELL_BORDER_PT below (not referenced
  // directly — those are declared later, in the layout-math section, and this StyleSheet.create
  // call runs at module load before they'd be initialized).
  cell: { width: "31%", padding: 11, borderWidth: 1, borderColor: color.line, borderRadius: 3 },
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

// --- Page-count-guarantee layout math -------------------------------------------------------
//
// @react-pdf/renderer has no "shrink to fit" or measure-before-render API: give it text that
// doesn't fit the page and it silently spills to extra pages. Real submissions vary a lot in
// length, and each of the three pages below must independently still be exactly one page, so
// font size has to adapt to content instead of being fixed. Same estimate-then-pick approach
// everywhere: estimate rendered height per density tier using an average glyph-width ratio, pick
// the largest tier whose estimate fits, and — only for the rare outlier that still wouldn't fit
// even at the smallest tier — truncate to a computed character budget with "…". Estimates are
// deliberately conservative (wider assumed glyphs than Manrope actually renders) so the common
// case comfortably fits; truncation is a last-resort safety net, not the normal path.
const PAGE_WIDTH_PT = 841.89; // A4 landscape
const PAGE_HEIGHT_PT = 595.28;
const PAGE_PADDING_PT = 40;
const CONTENT_WIDTH_PT = PAGE_WIDTH_PT - PAGE_PADDING_PT * 2;
const CELL_OUTER_WIDTH_PT = CONTENT_WIDTH_PT * 0.31; // matches cell style's width: "31%"
const CELL_PADDING_PT = 11;
const CELL_BORDER_PT = 1;
const CELL_WIDTH_PT = CELL_OUTER_WIDTH_PT - CELL_PADDING_PT * 2 - CELL_BORDER_PT * 2; // inner text width
const BOX_PAD_V = 13;
const BOX_WIDTH_PT = CONTENT_WIDTH_PT - 48; // minus box's own horizontal padding (24pt each side)
const CHAR_WIDTH_RATIO = 0.56; // conservative average glyph width for Manrope body copy, as a
// fraction of font size — deliberately generous so height estimates skew tall, not short.
const HEADER_CHROME_PT = LABEL_FONT_SIZE * 1.2 + 4 + 15; // headerRow (label line height + margin) + divider
const TITLE_CHROME_PT = TITLE_FONT_SIZE * 1.15 + 18; // titleRow line height + marginBottom
const FOOTER_RESERVE_PT = 58; // fixed footer's own box plus breathing room above it
const BOX_LABEL_CHROME_PT = LABEL_FONT_SIZE * 1.2 + 8; // boxLabel's own line height + its marginBottom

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
// Text on this Yoga binding — consistent with justifyContent:"center" being a no-op elsewhere in
// this file), so this estimates a width budget and truncates instead of relying on CSS layout.
const TITLE_CHAR_WIDTH_RATIO = 0.44; // calibrated for Cormorant Garamond, not Manrope's CHAR_WIDTH_RATIO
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

function goalProgressLabel(goalProgressPct: number | null, previousGoalProgressPct: number | null): string | null {
  if (goalProgressPct === null) return null;
  if (previousGoalProgressPct === null) return `Цель: ${goalProgressPct}%`;
  const delta = goalProgressPct - previousGoalProgressPct;
  return `Цель: ${goalProgressPct}% (${delta >= 0 ? "+" : ""}${delta}%)`;
}

// ---------------------------------------------------------------------------------------------
// Page 1 — goal quote + "Что обещал" (last_commitments)
// ---------------------------------------------------------------------------------------------
type Page1Tier = { goalFontSize: number; goalLineHeight: number; commitFontSize: number; commitLineHeight: number; commitLabelSize: number };

// Largest-first, full untruncated text — an ordinary submission lands on PAGE1_TIERS[0] with
// nothing cut. Only if no tier fits in full does planPage1 fall to the smallest tier plus
// character truncation (goal only — see GOAL_MIN_CHARS; commitment action text is a short_text
// field so it's given a fixed defensive cap instead, see COMMIT_ACTION_MAX_CHARS).
const PAGE1_TIERS: Page1Tier[] = [
  { goalFontSize: 30, goalLineHeight: 1.24, commitFontSize: 18, commitLineHeight: 1.32, commitLabelSize: 14 },
  { goalFontSize: 26, goalLineHeight: 1.26, commitFontSize: 16, commitLineHeight: 1.3, commitLabelSize: 13 },
  { goalFontSize: 22, goalLineHeight: 1.28, commitFontSize: 14, commitLineHeight: 1.28, commitLabelSize: 12 },
  { goalFontSize: 18, goalLineHeight: 1.3, commitFontSize: 12, commitLineHeight: 1.26, commitLabelSize: 11 },
];

const GOAL_BOX_MARGIN_B = 16;
const GOAL_MAX_CHARS = 420;
const GOAL_MIN_CHARS = 180; // never shrunk past this — the goal is the one field every reader needs intact
const COMMIT_ACTION_MAX_CHARS = 170; // short_text in the source form — a defensive cap, not a normal-case truncation
// A steady-state weekly report only ever has 2 commitments (exactly 1 business + 1 personal —
// see post-meeting.ts's comment on why). A pre-2026-08-18 commitment predating that column can
// still show up here too though (up to 3, uncategorized), so a transitional report could combine
// both shapes into more items than COMMIT_ACTION_MAX_CHARS alone comfortably fits — shrinking the
// cap toward this floor (still a full short sentence, never nothing) is the extra lever the
// shrink loop below reaches for once tier size alone can't make that many items fit.
const COMMIT_ACTION_MIN_CHARS = 60;
const COMMIT_ITEM_GAP_PT = 6;
const COMMIT_GROUP_GAP_PT = 10;
const COMMIT_LABEL_MARGIN_B_PT = 6;

const PAGE1_BODY_HEIGHT_PT = PAGE_HEIGHT_PT - PAGE_PADDING_PT * 2 - HEADER_CHROME_PT - TITLE_CHROME_PT - FOOTER_RESERVE_PT;

type CommitLine = { kind: "label" | "item"; text: string };

function planCommitmentLines(
  tier: Page1Tier,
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
        : estimateTextHeight(line.text, tier.commitFontSize, tier.commitLineHeight, BOX_WIDTH_PT);
    const next = lines[i + 1];
    if (next) height += next.kind === "label" ? COMMIT_GROUP_GAP_PT : COMMIT_ITEM_GAP_PT;
  });
  return { lines, height };
}

function planPage1(d: { primaryGoalText: string | null; businessCommitments: CommitmentStatusRow[]; personalCommitments: CommitmentStatusRow[] }) {
  function computeExtras(tier: Page1Tier, goalCap: number, actionCap: number) {
    const goalText = d.primaryGoalText ? truncateToChars(d.primaryGoalText, goalCap) : null;
    const goalHeight = goalText
      ? BOX_PAD_V * 2 + BOX_LABEL_CHROME_PT + GOAL_BOX_MARGIN_B + estimateTextHeight(goalText, tier.goalFontSize, tier.goalLineHeight, BOX_WIDTH_PT)
      : 0;
    const { lines: commitLines, height: commitLinesHeight } = planCommitmentLines(tier, d.businessCommitments, d.personalCommitments, actionCap);
    const commitBoxHeight = BOX_PAD_V * 2 + BOX_LABEL_CHROME_PT + commitLinesHeight;
    return { goalText, goalHeight, commitLines, commitBoxHeight };
  }
  function fits(extras: ReturnType<typeof computeExtras>): boolean {
    return extras.goalHeight + extras.commitBoxHeight <= PAGE1_BODY_HEIGHT_PT;
  }

  for (const tier of PAGE1_TIERS) {
    const extras = computeExtras(tier, GOAL_MAX_CHARS, COMMIT_ACTION_MAX_CHARS);
    if (fits(extras)) return { ...extras, tier, bodyHeight: extras.goalHeight + extras.commitBoxHeight };
  }

  // Nothing fit in full even at the smallest tier — shrink toward floors at that smallest,
  // safest size. Commitment action text shrinks first (a status is still legible with a shorter
  // action snippet), then the goal — never past either floor, so a block truncates, it never
  // disappears. A transitional report combining old-format (up to 3, uncategorized) and
  // new-format (1 business + 1 personal) commitments is the realistic case this reaches for —
  // steady-state reports (2 commitments) settle on a large PAGE1_TIERS entry long before this.
  const tier = PAGE1_TIERS[PAGE1_TIERS.length - 1];
  let goalCap = GOAL_MAX_CHARS;
  let actionCap = COMMIT_ACTION_MAX_CHARS;
  let extras = computeExtras(tier, goalCap, actionCap);
  for (let guard = 0; guard < 14 && !fits(extras); guard++) {
    if (actionCap > COMMIT_ACTION_MIN_CHARS) actionCap = Math.max(COMMIT_ACTION_MIN_CHARS, actionCap - 40);
    else if (goalCap > GOAL_MIN_CHARS) goalCap = Math.max(GOAL_MIN_CHARS, goalCap - 60);
    else break; // everything already at its floor — accept as-is, never drop a block to nothing
    extras = computeExtras(tier, goalCap, actionCap);
  }
  return { ...extras, tier, bodyHeight: extras.goalHeight + extras.commitBoxHeight };
}

// ---------------------------------------------------------------------------------------------
// Page 2 — business_scan (5 zones) + attention_zone/attention_zone_reason callout
// ---------------------------------------------------------------------------------------------
type Page2Tier = { zoneNameSize: number; zoneNameLineHeight: number; zoneValueSize: number; reasonFontSize: number; reasonLineHeight: number; rowGap: number };

const PAGE2_TIERS: Page2Tier[] = [
  { zoneNameSize: 20, zoneNameLineHeight: 1.26, zoneValueSize: 26, reasonFontSize: 20, reasonLineHeight: 1.32, rowGap: 18 },
  { zoneNameSize: 17, zoneNameLineHeight: 1.26, zoneValueSize: 22, reasonFontSize: 17, reasonLineHeight: 1.3, rowGap: 14 },
  { zoneNameSize: 15, zoneNameLineHeight: 1.25, zoneValueSize: 19, reasonFontSize: 15, reasonLineHeight: 1.28, rowGap: 11 },
  { zoneNameSize: 13, zoneNameLineHeight: 1.24, zoneValueSize: 16, reasonFontSize: 13, reasonLineHeight: 1.26, rowGap: 8 },
];

const ZONE_NAME_WIDTH_PT = CONTENT_WIDTH_PT * 0.62; // zone name sits left of the bar+value column
const ZONE_VALUE_LINE_HEIGHT = 1.2;
// The "7 / 10" value text sits in this row too, not just the 6pt-tall bar — at the largest tier
// (zoneValueSize up to 26) that text alone needs more like 30pt of line height, not a flat
// bar-height guess. A fixed constant here (tried first) undercounted real rendered height badly
// enough at the biggest tiers that the page silently spilled onto a real second page — caught
// rendering this redesign's own short fixture, not by inspection (same class of bug the rest of
// this file's comments describe hitting more than once).
function zoneBarRowHeight(tier: Page2Tier): number {
  return Math.max(16, tier.zoneValueSize * ZONE_VALUE_LINE_HEIGHT);
}
const ATTENTION_BOX_MARGIN_T_PT = 20;
const ATTENTION_REASON_MAX_CHARS = 260;
const ATTENTION_REASON_MIN_CHARS = 70;

const PAGE2_BODY_HEIGHT_PT = PAGE_HEIGHT_PT - PAGE_PADDING_PT * 2 - HEADER_CHROME_PT - FOOTER_RESERVE_PT;

function planScanPage(d: { businessScan: ZoneScanEntry[]; attentionZone: string; attentionZoneReason: string }) {
  const hasAttention = d.attentionZone !== EMPTY;
  const hasReason = hasAttention && d.attentionZoneReason !== EMPTY;

  function computeExtras(tier: Page2Tier, reasonCap: number) {
    const zonesHeight =
      d.businessScan.reduce((sum, z) => sum + estimateTextHeight(z.name, tier.zoneNameSize, tier.zoneNameLineHeight, ZONE_NAME_WIDTH_PT) + zoneBarRowHeight(tier), 0) +
      tier.rowGap * Math.max(0, d.businessScan.length - 1);
    const reasonText = hasReason && reasonCap > 0 ? truncateToChars(d.attentionZoneReason, reasonCap) : null;
    const attentionHeight = hasAttention
      ? BOX_PAD_V * 2 +
        BOX_LABEL_CHROME_PT +
        (reasonText ? estimateTextHeight(reasonText, tier.reasonFontSize, tier.reasonLineHeight, BOX_WIDTH_PT) : 0)
      : 0;
    return { zonesHeight, reasonText, attentionHeight };
  }
  function fits(extras: ReturnType<typeof computeExtras>): boolean {
    return extras.zonesHeight + (hasAttention ? ATTENTION_BOX_MARGIN_T_PT : 0) + extras.attentionHeight <= PAGE2_BODY_HEIGHT_PT;
  }

  for (const tier of PAGE2_TIERS) {
    const extras = computeExtras(tier, ATTENTION_REASON_MAX_CHARS);
    if (fits(extras)) return { ...extras, tier, hasAttention, bodyHeight: extras.zonesHeight + (hasAttention ? ATTENTION_BOX_MARGIN_T_PT : 0) + extras.attentionHeight };
  }

  const tier = PAGE2_TIERS[PAGE2_TIERS.length - 1];
  let reasonCap = ATTENTION_REASON_MAX_CHARS;
  let extras = computeExtras(tier, reasonCap);
  for (let guard = 0; guard < 10 && !fits(extras); guard++) {
    if (reasonCap > ATTENTION_REASON_MIN_CHARS) reasonCap = Math.max(ATTENTION_REASON_MIN_CHARS, reasonCap - 50);
    else break;
    extras = computeExtras(tier, reasonCap);
  }
  return { ...extras, tier, hasAttention, bodyHeight: extras.zonesHeight + (hasAttention ? ATTENTION_BOX_MARGIN_T_PT : 0) + extras.attentionHeight };
}

// ---------------------------------------------------------------------------------------------
// Page 3 — the 9-cell grid (same engine as before, over the current field list)
// ---------------------------------------------------------------------------------------------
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

// Readable-at-a-distance floor: even the densest tier bottoms out at 10pt — legible on paper
// isn't the same bar as legible projected on a screen at the back of a room.
type DensityTier = { fontSize: number; lineHeight: number; marginBottom: number };
const DENSITY_TIERS: DensityTier[] = [
  { fontSize: 24, lineHeight: 1.28, marginBottom: 20 },
  { fontSize: 21, lineHeight: 1.26, marginBottom: 17 },
  { fontSize: 18, lineHeight: 1.24, marginBottom: 14 },
  { fontSize: 15, lineHeight: 1.22, marginBottom: 12 },
  { fontSize: 12, lineHeight: 1.18, marginBottom: 10 },
];

const CELL_CHROME_PT = CELL_PADDING_PT * 2 + CELL_BORDER_PT * 2; // cell's own padding+border (top+bottom)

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

const PAGE3_BODY_HEIGHT_PT = PAGE_HEIGHT_PT - PAGE_PADDING_PT * 2 - HEADER_CHROME_PT - FOOTER_RESERVE_PT;

function planGridPage(cellValues: string[]) {
  const cells: { label: string; text: string }[] = CELL_LABELS.map((label, i) => ({ label, text: cellValues[i] }));
  const cellTexts = cells.map((c) => c.text);

  let tier = DENSITY_TIERS[DENSITY_TIERS.length - 1];
  for (const candidate of DENSITY_TIERS) {
    const h = gridHeightAtTier(cellTexts, candidate);
    if (h <= PAGE3_BODY_HEIGHT_PT) {
      tier = candidate;
      break;
    }
  }

  // Safety net: even the smallest tier didn't fit (extreme outlier answers) — cap every cell to
  // the character budget that provably fits a 3-row grid at this tier, so the page never spills.
  if (gridHeightAtTier(cellTexts, tier) > PAGE3_BODY_HEIGHT_PT) {
    const perRowBudget = PAGE3_BODY_HEIGHT_PT / 3 - MAX_LABEL_RESERVE_PT - tier.marginBottom;
    const maxLines = Math.max(1, Math.floor(perRowBudget / (tier.fontSize * tier.lineHeight)));
    const charsPerLine = Math.max(1, Math.floor(CELL_WIDTH_PT / (tier.fontSize * CHAR_WIDTH_RATIO)));
    const maxChars = maxLines * charsPerLine;
    for (const c of cells) c.text = truncateToChars(c.text, maxChars);
  }

  const finalTexts = cells.map((c) => c.text);
  const naturalHeight = [0, 1, 2].reduce((sum, row) => sum + rowHeightAtTier(finalTexts.slice(row * 3, row * 3 + 3), row, tier), 0);
  const leftover = Math.max(0, PAGE3_BODY_HEIGHT_PT - naturalHeight - tier.marginBottom * 2);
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
    businessCommitments: sanitizeCommitments(data.businessCommitments),
    personalCommitments: sanitizeCommitments(data.personalCommitments),
    whatDid: sanitizeForPdf(data.whatDid),
    whatNotDid: sanitizeForPdf(data.whatNotDid),
    metrics: sanitizeForPdf(data.metrics),
    businessScan: sanitizeZones(data.businessScan),
    attentionZone: sanitizeForPdf(data.attentionZone),
    attentionZoneReason: sanitizeForPdf(data.attentionZoneReason),
    weekBlocker: sanitizeForPdf(data.weekBlocker),
    blockerAttempts: sanitizeForPdf(data.blockerAttempts),
    groupRequest: sanitizeForPdf(data.groupRequest),
    groupRequestType: sanitizeForPdf(data.groupRequestType),
    bodyAndRoutine: sanitizeForPdf(data.bodyAndRoutine),
  };

  const dateLabel = formatDate(data.meetingDate ?? data.submittedAt);
  const { name: titleName, companyText: titleCompanyText } = planTitle(d.participantName, d.company);
  const goalLabel = goalProgressLabel(d.goalProgressPct, d.previousGoalProgressPct);

  const { goalText, commitLines, commitBoxHeight, tier: page1Tier, bodyHeight: page1BodyHeight } = planPage1(d);
  const hasScanContent = d.businessScan.length > 0;
  const scanPlan = hasScanContent ? planScanPage(d) : null;
  const { cells, tier: gridTier, rowGap: gridRowGap } = planGridPage([
    d.whatDid,
    d.whatNotDid,
    d.weekBlocker,
    d.blockerAttempts,
    d.groupRequest,
    d.groupRequestType,
    d.metrics,
    d.weeklyProgress !== null ? `${d.weeklyProgress}/10` : EMPTY,
    d.bodyAndRoutine,
  ]);

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.headerRow}>
          <Text style={styles.eyebrow}>FORUM GROUP {dateLabel ? `· ${dateLabel}` : ""}</Text>
          <Text style={styles.selfScore}>
            {goalLabel}
            {goalLabel && d.energyLevel !== null && "   ·   "}
            {d.energyLevel !== null && `Энергия: ${d.energyLevel} / 10`}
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

        {/* A small computed nudge, not the primary fix — justifyContent:"center" is a no-op on
            this Yoga binding, so short content is nudged down into the leftover room by hand
            instead of sitting flush at the top with the rest of the page bare. Safe by
            construction: page1BodyHeight is the same conservative total the shrink loop above
            already bounded to PAGE1_BODY_HEIGHT_PT, so this can never push content into the footer. */}
        <View style={{ marginTop: Math.max(0, (PAGE1_BODY_HEIGHT_PT - page1BodyHeight) / 2) }}>
          {goalText && (
            <View style={[styles.box, { paddingVertical: BOX_PAD_V, marginBottom: GOAL_BOX_MARGIN_B }]}>
              <Text style={styles.boxLabel}>Первичная цель</Text>
              <Text style={[styles.goalText, { fontSize: page1Tier.goalFontSize, lineHeight: page1Tier.goalLineHeight }]}>{goalText}</Text>
            </View>
          )}

          <View style={[styles.box, { paddingVertical: BOX_PAD_V }]}>
            <Text style={styles.boxLabel}>Что обещал</Text>
            {commitLines.map((line, i) =>
              line.kind === "label" ? (
                <Text
                  key={i}
                  style={[styles.commitGroupLabel, { fontSize: page1Tier.commitLabelSize, marginBottom: COMMIT_LABEL_MARGIN_B_PT, marginTop: i === 0 ? 0 : COMMIT_GROUP_GAP_PT }]}
                >
                  {line.text}
                </Text>
              ) : (
                <Text
                  key={i}
                  style={[
                    styles.commitItem,
                    {
                      fontSize: page1Tier.commitFontSize,
                      lineHeight: page1Tier.commitLineHeight,
                      // Only add a gap below when the NEXT line is another item — a following
                      // label already carries its own marginTop (see above), and stacking both
                      // would double the gap the height estimate only counts once.
                      marginBottom: commitLines[i + 1]?.kind === "item" ? COMMIT_ITEM_GAP_PT : 0,
                    },
                  ]}
                >
                  {line.text}
                </Text>
              )
            )}
          </View>
        </View>

        <Footer participantName={d.participantName} dateLabel={dateLabel} />
      </Page>

      {hasScanContent && scanPlan && (
        <Page size="A4" orientation="landscape" style={styles.page}>
          <View style={styles.headerRow}>
            <Text style={styles.eyebrow}>
              {d.participantName} {dateLabel ? `· ${dateLabel}` : ""}
            </Text>
            <Text style={styles.selfScore}>Бизнес-скан</Text>
          </View>
          <View style={styles.divider} />

          <View style={{ marginTop: Math.max(0, (PAGE2_BODY_HEIGHT_PT - scanPlan.bodyHeight) / 2) }}>
            {d.businessScan.map((zone, i) => {
              const pct = zone.value !== null ? Math.max(0, Math.min(100, ((zone.value - d.businessScanMin) / (d.businessScanMax - d.businessScanMin)) * 100)) : 0;
              return (
                <View key={zone.key} style={{ marginBottom: i < d.businessScan.length - 1 ? scanPlan.tier.rowGap : 0 }}>
                  <Text style={[styles.zoneName, { fontSize: scanPlan.tier.zoneNameSize, lineHeight: scanPlan.tier.zoneNameLineHeight, marginBottom: 5 }]}>
                    {zone.name}
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", minHeight: zoneBarRowHeight(scanPlan.tier) }}>
                    <View style={styles.zoneBarTrack}>
                      <View style={[styles.zoneBarFill, { width: `${pct}%` }]} />
                    </View>
                    <Text
                      style={[
                        styles.zoneValue,
                        // No fixed width here on purpose — a real regression this redesign hit
                        // once already (caught rendering this file's own fixtures, not by
                        // inspection): a fixed width sized for the smallest tier is too narrow
                        // for "10 / 10" set in JetBrains Mono at the largest tier's font size,
                        // which silently WRAPPED the value onto a second line — doubling that
                        // row's real height far beyond what zoneBarRowHeight's single-line
                        // estimate accounted for, enough on its own to spill business_scan onto
                        // a real second page. flexShrink:0 keeps zoneBarTrack's flex:1 from
                        // squeezing this text instead of a width guess.
                        { fontSize: scanPlan.tier.zoneValueSize, lineHeight: ZONE_VALUE_LINE_HEIGHT, marginLeft: 14, flexShrink: 0 },
                      ]}
                    >
                      {zone.value !== null ? `${zone.value} / ${d.businessScanMax}` : "—"}
                    </Text>
                  </View>
                </View>
              );
            })}

            {scanPlan.hasAttention && (
              <View style={[styles.box, { paddingVertical: BOX_PAD_V, marginTop: ATTENTION_BOX_MARGIN_T_PT }]}>
                <Text style={styles.boxLabel}>Ограничивает больше всего · {d.attentionZone}</Text>
                {scanPlan.reasonText && (
                  <Text style={[styles.attentionText, { fontSize: scanPlan.tier.reasonFontSize, lineHeight: scanPlan.tier.reasonLineHeight }]}>
                    {scanPlan.reasonText}
                  </Text>
                )}
              </View>
            )}
          </View>

          <Footer participantName={d.participantName} dateLabel={dateLabel} />
        </Page>
      )}

      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.headerRow}>
          <Text style={styles.eyebrow}>
            {d.participantName} {dateLabel ? `· ${dateLabel}` : ""}
          </Text>
          <Text style={styles.selfScore}>Неделя в деталях</Text>
        </View>
        <View style={styles.divider} />

        {[0, 1, 2].map((row) => (
          <View key={row} style={[styles.gridRow, { marginBottom: row < 2 ? gridRowGap : 0 }]}>
            {cells.slice(row * 3, row * 3 + 3).map((c) => (
              <Cell key={c.label} label={c.label} text={c.text} tier={gridTier} />
            ))}
          </View>
        ))}

        <Footer participantName={d.participantName} dateLabel={dateLabel} />
      </Page>
    </Document>
  );
}
