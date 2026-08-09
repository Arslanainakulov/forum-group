// One-page-per-participant weekly report, matching the "Орбита" brand's print/light variant
// (the example PDF the admin/organizer already uses — light paper background, brass accent,
// serif headings — as opposed to the app's own dark UI theme). @react-pdf/renderer, not a
// headless browser: no Chromium to bundle/cold-start on Vercel, just a React tree that renders
// straight to a PDF stream.
//
// Field mapping is deliberate, not a guess: the example PDF the admin sent to spec this out has
// "что обещал" and "закроет к следующему вторнику" swapped relative to what the source
// spreadsheet's own column headers say those two fields mean (verified cell-by-cell against the
// original data during the Группа 2 import). This renders the CORRECT mapping — what_promised
// under "что обещал", next_week_focus under "закроет к вторнику" — not the example's swap.
import React from "react";
import { Document, Page, View, Text, Font, StyleSheet } from "@react-pdf/renderer";
import path from "node:path";
import type { WeeklyReportData } from "./weeklyReportData";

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

const styles = StyleSheet.create({
  page: {
    backgroundColor: color.paper,
    color: color.ink,
    fontFamily: "Manrope",
    padding: 40,
    fontSize: 10,
  },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  eyebrow: { fontFamily: "JetBrains Mono", fontSize: 8, letterSpacing: 2, color: color.mute, textTransform: "uppercase" },
  selfScore: { fontFamily: "JetBrains Mono", fontSize: 8, letterSpacing: 2, color: color.mute, textTransform: "uppercase" },
  divider: { height: 1, backgroundColor: color.line, marginBottom: 20 },
  titleRow: { flexDirection: "row", alignItems: "baseline", marginBottom: 22 },
  titleName: { fontFamily: "Cormorant Garamond", fontWeight: 600, fontSize: 34, color: color.ink },
  titleSep: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontSize: 34, color: color.brass, marginHorizontal: 8 },
  titleCompany: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", fontSize: 34, color: color.brass },
  goalBox: { backgroundColor: color.highlightBg, paddingVertical: 12, paddingHorizontal: 16, marginBottom: 22 },
  goalLabel: { fontFamily: "JetBrains Mono", fontSize: 8, letterSpacing: 2, color: color.mute, textTransform: "uppercase", marginBottom: 4 },
  goalText: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", fontSize: 14, lineHeight: 1.3 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "33.333%", paddingRight: 16 },
  cellLabel: { fontFamily: "JetBrains Mono", fontSize: 7.5, letterSpacing: 1.5, color: color.mute, textTransform: "uppercase", marginBottom: 5 },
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
  footerText: { fontFamily: "JetBrains Mono", fontSize: 7.5, letterSpacing: 1, color: color.mute },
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
const CELL_WIDTH_PT = CONTENT_WIDTH_PT / 3 - 16; // 33.333% column minus its paddingRight
const CELL_LABEL_RESERVE_PT = 7.5 * 1.2 + 5; // cellLabel fontSize*lineHeight + marginBottom
const GOAL_BOX_WIDTH_PT = CONTENT_WIDTH_PT - 32; // minus its own horizontal padding
const CHAR_WIDTH_RATIO = 0.56; // conservative average glyph width for Manrope body copy, as a
// fraction of font size — deliberately generous so height estimates skew tall, not short.
const HEADER_CHROME_PT = 13.6 + 21; // headerRow + divider (with their own margins)
const TITLE_CHROME_PT = 34 * 1.15 + 22; // titleRow line height + marginBottom
const FOOTER_RESERVE_PT = 55; // fixed footer's own box plus breathing room above it

function estimateTextHeight(text: string, fontSize: number, lineHeight: number, widthPt: number): number {
  const charsPerLine = Math.max(1, Math.floor(widthPt / (fontSize * CHAR_WIDTH_RATIO)));
  const paragraphs = (text || "—").split("\n");
  let lines = 0;
  for (const p of paragraphs) lines += Math.max(1, Math.ceil(p.length / charsPerLine));
  return lines * fontSize * lineHeight;
}

type DensityTier = { fontSize: number; lineHeight: number; marginBottom: number };
const DENSITY_TIERS: DensityTier[] = [
  { fontSize: 10.5, lineHeight: 1.4, marginBottom: 20 },
  { fontSize: 9.5, lineHeight: 1.35, marginBottom: 16 },
  { fontSize: 8.5, lineHeight: 1.3, marginBottom: 13 },
  { fontSize: 7.5, lineHeight: 1.25, marginBottom: 10 },
  { fontSize: 6.5, lineHeight: 1.2, marginBottom: 8 },
];

function gridHeightAtTier(cellTexts: string[], tier: DensityTier): number {
  let total = 0;
  for (let row = 0; row < 3; row++) {
    const rowTexts = cellTexts.slice(row * 3, row * 3 + 3);
    const rowTextHeight = Math.max(...rowTexts.map((t) => estimateTextHeight(t, tier.fontSize, tier.lineHeight, CELL_WIDTH_PT)));
    total += CELL_LABEL_RESERVE_PT + rowTextHeight + tier.marginBottom;
  }
  return total;
}

function truncateToChars(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > maxChars * 0.6 ? lastSpace : maxChars)}…`;
}

function planLayout(data: WeeklyReportData) {
  const cells: { label: string; text: string }[] = [
    { label: "Что обещал", text: data.whatPromised },
    { label: "Что сделал", text: data.whatDid },
    { label: "Что не сделал — и почему", text: data.whatNotDid },
    { label: "Закроет к следующему вторнику", text: data.nextWeekFocus },
    { label: "Затык", text: data.weekBlocker },
    { label: "Запрос к группе", text: data.groupRequest },
    { label: "Метрики", text: data.metrics },
    { label: "Тело и режим", text: data.bodyAndRoutine },
    { label: "Инсайт недели", text: data.weekInsight },
  ];

  const goalHeight = data.primaryGoalText
    ? 24 + 12 + estimateTextHeight(data.primaryGoalText, 14, 1.3, GOAL_BOX_WIDTH_PT)
    : 0;
  const availableHeight =
    PAGE_HEIGHT_PT - PAGE_PADDING_PT * 2 - HEADER_CHROME_PT - TITLE_CHROME_PT - goalHeight - FOOTER_RESERVE_PT;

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
  if (gridHeightAtTier(cellTexts, tier) > availableHeight) {
    const perRowBudget = availableHeight / 3 - CELL_LABEL_RESERVE_PT - tier.marginBottom;
    const maxLines = Math.max(3, Math.floor(perRowBudget / (tier.fontSize * tier.lineHeight)));
    const charsPerLine = Math.max(1, Math.floor(CELL_WIDTH_PT / (tier.fontSize * CHAR_WIDTH_RATIO)));
    const maxChars = maxLines * charsPerLine;
    for (const c of cells) c.text = truncateToChars(c.text, maxChars);
  }

  const goalText = data.primaryGoalText ? truncateToChars(data.primaryGoalText, 420) : null;

  return { cells, tier, goalText };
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
  const { cells, tier, goalText } = planLayout(data);

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.headerRow}>
          <Text style={styles.eyebrow}>FORUM GROUP {dateLabel ? `· ${dateLabel}` : ""}</Text>
          {data.selfSatisfaction !== null && <Text style={styles.selfScore}>Оценка себя: {data.selfSatisfaction} / 10</Text>}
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

        <View style={styles.grid}>
          {cells.map((c) => (
            <Cell key={c.label} label={c.label} text={c.text} tier={tier} />
          ))}
        </View>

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
