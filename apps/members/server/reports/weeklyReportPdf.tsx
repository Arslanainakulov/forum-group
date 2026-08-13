// One-page-per-participant weekly report, matching the "Орбита" brand's print/light variant
// (the example PDF the admin/organizer already uses — light paper background, brass accent,
// serif headings — as opposed to the app's own dark UI theme). @react-pdf/renderer, not a
// headless browser: no Chromium to bundle/cold-start on Vercel, just a React tree that renders
// straight to a PDF stream.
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
// tint and small text accents, same restraint as the app UI's dark theme).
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
const TITLE_FONT_SIZE = 38;
const LABEL_FONT_SIZE = 9.5; // all small uppercase mono labels: eyebrow, selfScore, goalLabel, cellLabel, footerText
const GOAL_FONT_SIZE = 17;
const GOAL_LINE_HEIGHT = 1.3;
const DEEP_DIVE_FONT_SIZE = 12;
const DEEP_DIVE_LINE_HEIGHT = 1.3;
const INSIGHT_FONT_SIZE = 15;
const INSIGHT_LINE_HEIGHT = 1.35;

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
  divider: { height: 1, backgroundColor: color.line, marginBottom: 20 },
  titleRow: { flexDirection: "row", alignItems: "baseline", marginBottom: 22 },
  titleName: { fontFamily: "Cormorant Garamond", fontWeight: 600, fontSize: TITLE_FONT_SIZE, color: color.ink },
  titleSep: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontSize: TITLE_FONT_SIZE, color: color.brass, marginHorizontal: 8 },
  titleCompany: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", fontSize: TITLE_FONT_SIZE, color: color.brass },
  goalBox: { backgroundColor: color.highlightBg, paddingVertical: 12, paddingHorizontal: 16, marginBottom: 20 },
  goalLabel: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 2, color: color.mute, textTransform: "uppercase", marginBottom: 4 },
  goalText: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", fontSize: GOAL_FONT_SIZE, lineHeight: GOAL_LINE_HEIGHT },
  // Deep-dive callout — only rendered when the participant actually asked for meeting time, so
  // it reads as a flag for whoever preps the meeting, not routine content. Same brass-tint
  // language as goalBox (brand's own restrained highlight treatment) but upright/mono body text
  // instead of the goal's italic serif quote — this is a practical note, not an aspiration.
  deepDiveBox: { backgroundColor: color.highlightBg, paddingVertical: 8, paddingHorizontal: 16, marginBottom: 14 },
  deepDiveText: { fontFamily: "Manrope", fontSize: DEEP_DIVE_FONT_SIZE, lineHeight: DEEP_DIVE_LINE_HEIGHT, color: color.ink },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "33.333%", paddingRight: 14 },
  cellLabel: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 1.2, color: color.mute, textTransform: "uppercase", marginBottom: 5 },
  // Closing pull-quote for the week's insight — full width, below the grid, bookending the goal
  // quote at the top instead of competing with it for space inside a cramped grid cell.
  insightBlock: { borderTopWidth: 1, borderTopColor: color.line, paddingTop: 10, marginTop: 4 },
  insightText: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", fontSize: INSIGHT_FONT_SIZE, lineHeight: INSIGHT_LINE_HEIGHT, color: color.ink },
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

// --- One-page-guarantee layout math --------------------------------------------------------
//
// @react-pdf/renderer has no "shrink to fit" or measure-before-render API: give it text that
// doesn't fit the page and it silently spills to extra pages (and, with a fixed grid of 33%-wide
// wrapping cells, a long cell can visually read as bleeding into its neighbours across the page
// break). Real submissions vary a lot in length — most participants write a sentence or two per
// field, some write several paragraphs — and "one page for one participant" is a hard requirement
// either way, so the font size has to adapt to content instead of being fixed.
//
// Approach: estimate rendered height per density tier (nine cells laid out as 3 rows of 3) using
// an average glyph-width ratio, pick the largest tier whose estimated grid height fits the page's
// remaining space, and — only for the rare outlier that still wouldn't fit even at the smallest
// tier — truncate individual cells to a computed character budget with "…". Estimates are
// deliberately conservative (wider assumed glyphs than Manrope actually renders) so the common
// case comfortably fits; the truncation floor exists only as a last-resort safety net, not the
// normal path.
const PAGE_WIDTH_PT = 841.89; // A4 landscape
const PAGE_HEIGHT_PT = 595.28;
const PAGE_PADDING_PT = 40;
const CONTENT_WIDTH_PT = PAGE_WIDTH_PT - PAGE_PADDING_PT * 2;
const CELL_WIDTH_PT = CONTENT_WIDTH_PT / 3 - 14; // 33.333% column minus its paddingRight
const GOAL_BOX_WIDTH_PT = CONTENT_WIDTH_PT - 32; // minus its own horizontal padding
const CHAR_WIDTH_RATIO = 0.56; // conservative average glyph width for Manrope body copy, as a
// fraction of font size — deliberately generous so height estimates skew tall, not short.
const HEADER_CHROME_PT = LABEL_FONT_SIZE * 1.2 + 4 + 21; // headerRow (label line height + margin) + divider
const TITLE_CHROME_PT = TITLE_FONT_SIZE * 1.15 + 22; // titleRow line height + marginBottom
const FOOTER_RESERVE_PT = 58; // fixed footer's own box plus breathing room above it

function estimateTextHeight(text: string, fontSize: number, lineHeight: number, widthPt: number): number {
  const charsPerLine = Math.max(1, Math.floor(widthPt / (fontSize * CHAR_WIDTH_RATIO)));
  const paragraphs = (text || "—").split("\n");
  let lines = 0;
  for (const p of paragraphs) lines += Math.max(1, Math.ceil(p.length / charsPerLine));
  return lines * fontSize * lineHeight;
}

// Grid cell labels are static text known at module load — not part of WeeklyReportData — so their
// wrap behavior can be precomputed once instead of re-measured per report. This matters because a
// couple of these labels are genuinely long ("Предварительный фокус на следующую неделю") and DO
// wrap to two lines at the grid's column width: a flat single-line label-height assumption
// under-budgets that row and was the second half of the same bug the goal/insight budget-sharing
// fix above addresses — caught by actually reading the rendered output, not just running the math.
const CELL_LABELS = [
  "Что обещал",
  "Что сделал",
  "Что не сделал — и почему",
  "Главный результат недели",
  "Предварительный фокус на следующую неделю",
  "Затык",
  "Запрос к группе",
  "Метрики",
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
  return lines * LABEL_FONT_SIZE * 1.2 + 5; // + cellLabel's marginBottom
});
const MAX_LABEL_RESERVE_PT = Math.max(...ROW_LABEL_RESERVE_PT);

// Readable-at-a-distance floor: even the densest tier (used only for genuinely long real
// submissions) bottoms out at 8.5pt now, not the 6.5pt this used to shrink to — legible on paper
// isn't the same bar as legible projected on a screen at the back of a room. The tradeoff is real:
// a higher floor means outlier-length content hits the character-budget safety net sooner (see
// planLayout) instead of shrinking further to fit — deliberate, since a truncated-but-readable
// report beats a complete-but-squinting one for something meant to be read off a projector.
type DensityTier = { fontSize: number; lineHeight: number; marginBottom: number };
const DENSITY_TIERS: DensityTier[] = [
  { fontSize: 13, lineHeight: 1.4, marginBottom: 18 },
  { fontSize: 11.5, lineHeight: 1.35, marginBottom: 15 },
  { fontSize: 10.5, lineHeight: 1.3, marginBottom: 12 },
  { fontSize: 9.5, lineHeight: 1.25, marginBottom: 10 },
  { fontSize: 8.5, lineHeight: 1.2, marginBottom: 8 },
];

function gridHeightAtTier(cellTexts: string[], tier: DensityTier): number {
  let total = 0;
  for (let row = 0; row < 3; row++) {
    const rowTexts = cellTexts.slice(row * 3, row * 3 + 3);
    const rowTextHeight = Math.max(...rowTexts.map((t) => estimateTextHeight(t, tier.fontSize, tier.lineHeight, CELL_WIDTH_PT)));
    total += ROW_LABEL_RESERVE_PT[row] + rowTextHeight + tier.marginBottom;
  }
  return total;
}

function truncateToChars(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > maxChars * 0.6 ? lastSpace : maxChars)}…`;
}

const DEEP_DIVE_REASON_MAX_CHARS = 260; // ~2-3 lines at the box's fixed size — a flag, not an essay
const INSIGHT_MAX_CHARS = 420; // full-width closing pull-quote, ~4-5 lines at its fixed size
const GOAL_MAX_CHARS = 420;
const GOAL_MIN_CHARS = 180; // never shrunk past this — the goal is the one field every reader needs intact

// The grid's own per-cell safety net (below) only ever has to solve for its own 9 cells within
// whatever height is LEFT after the goal box, deep-dive callout, and closing insight block —
// three variable-height regions above/below it that used fixed truncation caps until this was
// caught: a submission with both a long goal AND a long insight (a real one did — see the "long
// content" case this whole file is stress-tested against) could make those two alone exceed the
// page even before the grid gets a say, no matter how hard the grid's own cells shrink. Fix:
// figure out the floor the grid needs to stay usable, then shrink insight → deep-dive reason →
// goal (in that priority — insight's full text always lives in the app already, the goal is what
// every reader needs) until the other three actually fit what's left.
const SMALLEST_TIER = DENSITY_TIERS[DENSITY_TIERS.length - 1];
const GRID_MIN_HEIGHT_PT = 3 * (MAX_LABEL_RESERVE_PT + SMALLEST_TIER.fontSize * SMALLEST_TIER.lineHeight + SMALLEST_TIER.marginBottom);

function planLayout(data: WeeklyReportData) {
  const cellValues = [
    data.whatPromised,
    data.whatDid,
    data.whatNotDid,
    data.weekMainResult,
    data.nextWeekFocus,
    data.weekBlocker,
    data.groupRequest,
    data.metrics,
    data.bodyAndRoutine,
  ];
  const cells: { label: string; text: string }[] = CELL_LABELS.map((label, i) => ({ label, text: cellValues[i] }));

  const showDeepDive = data.needsDeepDive === "да" || data.needsDeepDive === "не уверен — решу с ведущим";

  function computeExtras(goalCap: number, deepDiveCap: number, insightCap: number) {
    const goalText = data.primaryGoalText ? truncateToChars(data.primaryGoalText, goalCap) : null;
    const goalHeight = goalText ? 24 + 12 + estimateTextHeight(goalText, GOAL_FONT_SIZE, GOAL_LINE_HEIGHT, GOAL_BOX_WIDTH_PT) : 0;

    const deepDiveReasonText =
      showDeepDive && data.deepDiveReason !== EMPTY && deepDiveCap > 0 ? truncateToChars(data.deepDiveReason, deepDiveCap) : null;
    const deepDiveHeight = showDeepDive
      ? 8 * 2 + 12 + (deepDiveReasonText ? estimateTextHeight(deepDiveReasonText, DEEP_DIVE_FONT_SIZE, DEEP_DIVE_LINE_HEIGHT, GOAL_BOX_WIDTH_PT) : 0) + 14
      : 0;

    const insightText = data.weekInsight !== EMPTY && insightCap > 0 ? truncateToChars(data.weekInsight, insightCap) : null;
    const insightHeight = insightText ? 10 + estimateTextHeight(insightText, INSIGHT_FONT_SIZE, INSIGHT_LINE_HEIGHT, CONTENT_WIDTH_PT) + 4 : 0;

    return { goalText, goalHeight, deepDiveReasonText, deepDiveHeight, insightText, insightHeight };
  }

  let goalCap = GOAL_MAX_CHARS;
  let deepDiveCap = DEEP_DIVE_REASON_MAX_CHARS;
  let insightCap = INSIGHT_MAX_CHARS;
  const nonGridBudget = PAGE_HEIGHT_PT - PAGE_PADDING_PT * 2 - HEADER_CHROME_PT - TITLE_CHROME_PT - FOOTER_RESERVE_PT - GRID_MIN_HEIGHT_PT;

  let extras = computeExtras(goalCap, deepDiveCap, insightCap);
  for (let guard = 0; guard < 12 && extras.goalHeight + extras.deepDiveHeight + extras.insightHeight > nonGridBudget; guard++) {
    if (insightCap > 0) insightCap = Math.max(0, insightCap - 120);
    else if (deepDiveCap > 0) deepDiveCap = Math.max(0, deepDiveCap - 90);
    else if (goalCap > GOAL_MIN_CHARS) goalCap = Math.max(GOAL_MIN_CHARS, goalCap - 90);
    else break; // goal already at its floor and everything else already dropped — accept as-is
    extras = computeExtras(goalCap, deepDiveCap, insightCap);
  }

  const { goalText, goalHeight, deepDiveReasonText, deepDiveHeight, insightText, insightHeight } = extras;

  const availableHeight =
    PAGE_HEIGHT_PT -
    PAGE_PADDING_PT * 2 -
    HEADER_CHROME_PT -
    TITLE_CHROME_PT -
    goalHeight -
    deepDiveHeight -
    insightHeight -
    FOOTER_RESERVE_PT;

  const cellTexts = cells.map((c) => c.text);
  let tier = DENSITY_TIERS[DENSITY_TIERS.length - 1];
  for (const candidate of DENSITY_TIERS) {
    if (gridHeightAtTier(cellTexts, candidate) <= availableHeight) {
      tier = candidate;
      break;
    }
  }

  // Safety net: even the smallest tier didn't fit (extreme outlier answers) — cap every cell to
  // the character budget that provably fits a 3-row grid at this tier, so the page never spills.
  // Floor of 1 line, not more — the whole point of a safety net is that it must always succeed;
  // the goal/deep-dive/insight shrink loop above already guarantees availableHeight is at least
  // GRID_MIN_HEIGHT_PT (computed off this same 1-line floor), so demanding more here would be
  // demanding space that was never promised to exist.
  if (gridHeightAtTier(cellTexts, tier) > availableHeight) {
    const perRowBudget = availableHeight / 3 - MAX_LABEL_RESERVE_PT - tier.marginBottom;
    const maxLines = Math.max(1, Math.floor(perRowBudget / (tier.fontSize * tier.lineHeight)));
    const charsPerLine = Math.max(1, Math.floor(CELL_WIDTH_PT / (tier.fontSize * CHAR_WIDTH_RATIO)));
    const maxChars = maxLines * charsPerLine;
    for (const c of cells) c.text = truncateToChars(c.text, maxChars);
  }

  const deepDiveLabel = showDeepDive
    ? `Просит глубокий разбор · 30–45 мин${data.needsDeepDive.startsWith("не увер") ? " (не уверен, решит с ведущим)" : ""}`
    : null;

  return { cells, tier, goalText, showDeepDive, deepDiveLabel, deepDiveReasonText, insightText };
}
// ---------------------------------------------------------------------------------------------

function Cell({ label, text, tier }: { label: string; text: string; tier: DensityTier }) {
  return (
    <View style={[styles.cell, { marginBottom: tier.marginBottom }]}>
      <Text style={styles.cellLabel}>{label}</Text>
      <Text style={{ fontSize: tier.fontSize, lineHeight: tier.lineHeight }}>{text || "—"}</Text>
    </View>
  );
}

export function WeeklyReportPdf({ data }: { data: WeeklyReportData }) {
  const dateLabel = formatDate(data.meetingDate ?? data.submittedAt);
  const { cells, tier, goalText, showDeepDive, deepDiveLabel, deepDiveReasonText, insightText } = planLayout(data);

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
          <Text style={styles.titleName}>{data.participantName}</Text>
          {data.company && (
            <>
              <Text style={styles.titleSep}>—</Text>
              <Text style={styles.titleCompany}>{data.company}</Text>
            </>
          )}
        </View>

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

        <View style={styles.grid}>
          {cells.map((c) => (
            <Cell key={c.label} label={c.label} text={c.text} tier={tier} />
          ))}
        </View>

        {insightText && (
          <View style={styles.insightBlock}>
            <Text style={styles.goalLabel}>Главный инсайт недели</Text>
            <Text style={styles.insightText}>{insightText}</Text>
          </View>
        )}

        <View style={styles.footerRow} fixed>
          <Text style={styles.footerText}>FORUM GROUP · BY ARSLAN AINAKULOV</Text>
          <Text style={styles.footerText}>
            {data.participantName}
            {dateLabel ? ` · ${dateLabel}` : ""}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
