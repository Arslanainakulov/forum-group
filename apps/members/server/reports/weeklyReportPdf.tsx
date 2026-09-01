// One-page-per-participant weekly report, matching the "Орбита" brand's print/light variant
// (light paper background, brass accent, serif headings — as opposed to the app's own dark UI
// theme). @react-pdf/renderer, not a headless browser: no Chromium to bundle/cold-start on
// Vercel, just a React tree that renders straight to a PDF stream.
//
// Rewritten 2026-09-01, second pass same day (Task 2 — "нужно уместить в один слайд, но с ещё
// большим размером"): the redesign earlier this same session (see weeklyReportData.ts's header
// for the bug it fixed) split this into 3 pages because the current weekly.ts content — goal +
// commitments, a 5-zone business scan, and a 9-field grid — no longer fit one A4-landscape page
// (841.89×595.28pt) at a size legible from across a room. Rather than force that same fixed A4
// budget and shrink fonts to compensate, this page's SIZE is custom and computed per submission
// (`size={{ width, height }}` — @react-pdf/renderer supports this, not just standard presets):
// wide enough (1200pt, vs. A4 landscape's 841.89) to lay the goal/commitments and business-scan
// sections out side by side instead of stacked across pages, and TALL ENOUGH — computed from the
// same estimateTextHeight math the old tiered system used, just without a ceiling to shrink
// against — that content never needs to compete for space at all. One large, fixed font size per
// element (no more PAGE1_TIERS/PAGE2_TIERS/DENSITY_TIERS fallback ladder — picked from what used
// to be each system's LARGEST tier, since there's no fixed budget left to force a smaller one)
// plus the same flat MAX_CHARS caps as before (now a readability policy, not a fit requirement —
// nothing to shrink toward a floor for since the page just grows to fit whatever's under the cap).
// The one guarantee this file still has to keep, now trivially by construction instead of by a
// tiered fallback: exactly one page, always — verified against a short/ordinary fixture and a
// long-content stress fixture (very long goal, business_scan reason, and grid answers) each time
// these numbers change.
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
  titleRow: { flexDirection: "row", alignItems: "baseline", marginBottom: 22 },
  titleName: { fontFamily: "Cormorant Garamond", fontWeight: 600, fontSize: TITLE_FONT_SIZE, color: color.ink },
  titleSep: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontSize: TITLE_FONT_SIZE, color: color.brass, marginHorizontal: 8 },
  titleCompany: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", fontSize: TITLE_FONT_SIZE, color: color.brass },
  topBandRow: { flexDirection: "row" },
  column: { flexDirection: "column" },
  // Shared highlight-box treatment: goal quote, commitments ("что обещал"), attention-zone callout.
  box: { backgroundColor: color.highlightBg, paddingHorizontal: 24 },
  boxLabel: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 2, color: color.mute, textTransform: "uppercase", marginBottom: 8 },
  goalText: { fontFamily: "Cormorant Garamond", fontWeight: 500, fontStyle: "italic", fontSize: 30, lineHeight: 1.24 },
  commitGroupLabel: { fontFamily: "JetBrains Mono", fontSize: 14, letterSpacing: 1.4, color: color.mute, textTransform: "uppercase" },
  commitItem: { fontFamily: "Manrope", fontSize: 18, lineHeight: 1.32, color: color.ink },
  zoneName: { fontFamily: "Manrope", fontWeight: 500, fontSize: 20, lineHeight: 1.26, color: color.ink, marginBottom: 5 },
  zoneValue: { fontFamily: "JetBrains Mono", fontSize: 26, lineHeight: 1.2, color: color.brass, marginLeft: 14, flexShrink: 0 },
  zoneBarTrack: { height: 6, backgroundColor: color.barTrack, borderRadius: 3, flex: 1 },
  zoneBarFill: { height: 6, backgroundColor: color.brass, borderRadius: 3 },
  attentionText: { fontFamily: "Manrope", fontSize: 20, lineHeight: 1.32, color: color.ink },
  // Grid cells: a hairline border box per cell, not just floating text with a right gutter — a
  // short answer would otherwise leave a lot of bare paper below it. Rows are three explicit
  // Views (see gridRow), not one flex-wrap container — @react-pdf/renderer's Yoga binding doesn't
  // distribute space via alignContent (tested: silently a no-op), so vertical spreading is
  // computed and applied by hand (see planGrid's rowGap, applied as marginBottom).
  gridRow: { flexDirection: "row", justifyContent: "space-between" },
  // padding/borderWidth here must match CELL_PADDING_PT/CELL_BORDER_PT below (not referenced
  // directly — those are declared later, in the layout-math section, and this StyleSheet.create
  // call runs at module load before they'd be initialized).
  cell: { width: "31%", padding: 12, borderWidth: 1, borderColor: color.line, borderRadius: 3 },
  cellLabel: { fontFamily: "JetBrains Mono", fontSize: LABEL_FONT_SIZE, letterSpacing: 1.2, color: color.mute, textTransform: "uppercase", marginBottom: 7 },
  cellText: { fontFamily: "Manrope", fontSize: 24, lineHeight: 1.28, color: color.ink },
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

// --- Layout math -----------------------------------------------------------------------------
//
// @react-pdf/renderer has no "shrink to fit" or measure-before-render API and no way to ask it
// how tall a rendered block turned out — the page's height has to be decided BEFORE rendering,
// from an estimate, the same way the old tiered system estimated whether content fit a fixed A4
// budget. The difference here: since the page's own height is computed to match rather than
// fixed, "does it fit" is no longer a yes/no the estimate has to answer — the estimate itself IS
// the page height. That removes the need for tiers or a truncate-toward-a-floor shrink loop, but
// makes UNDER-estimating a real block's true rendered height the one way this can still go
// wrong (content taller than the page allotted for it spills onto a real, unwanted second page)
// — see zoneBarRowHeight below for a concrete case of that already caught once this session.
// Estimates stay deliberately conservative (wider assumed glyphs than Manrope/JetBrains Mono
// actually render) for the same reason as before: better to leave a little extra blank space at
// the bottom than to under-count and spill.
const PAGE_WIDTH_PT = 1200; // wider than A4 landscape (841.89pt) on purpose — see file header
const PAGE_PADDING_PT = 40;
const CONTENT_WIDTH_PT = PAGE_WIDTH_PT - PAGE_PADDING_PT * 2;
const COLUMN_GAP_PT = 40;
const COLUMN_WIDTH_PT = (CONTENT_WIDTH_PT - COLUMN_GAP_PT) / 2;
const BOX_PAD_V = 14;
const BOX_HORIZONTAL_PAD_PT = 48; // box style's paddingHorizontal: 24, both sides
const CHAR_WIDTH_RATIO = 0.56; // conservative average glyph width for Manrope body copy, as a
// fraction of font size — deliberately generous so height estimates skew tall, not short.
const HEADER_CHROME_PT = LABEL_FONT_SIZE * 1.2 + 4 + 15; // headerRow (label line height + margin) + divider
const TITLE_CHROME_PT = TITLE_FONT_SIZE * 1.15 + 22; // titleRow line height + marginBottom
const FOOTER_RESERVE_PT = 64; // fixed footer's own box plus breathing room above it
const BOX_LABEL_CHROME_PT = LABEL_FONT_SIZE * 1.2 + 8; // boxLabel's own line height + its marginBottom
const BAND_GAP_PT = 34; // gap between the top band (goal/commitments + business-scan) and the grid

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

function goalProgressLabel(goalProgressPct: number | null, previousGoalProgressPct: number | null): string | null {
  if (goalProgressPct === null) return null;
  if (previousGoalProgressPct === null) return `Цель: ${goalProgressPct}%`;
  const delta = goalProgressPct - previousGoalProgressPct;
  return `Цель: ${goalProgressPct}% (${delta >= 0 ? "+" : ""}${delta}%)`;
}

// --- Left column: goal quote + "Что обещал" (last_commitments) -------------------------------
// One large fixed size each (no more tiers — see file header) plus the same flat character caps
// the old tiered system shrank toward as a last resort; here they're just always applied, purely
// a readability policy (an unbounded wall of text is a bad idea regardless of page budget).
const GOAL_FONT_SIZE = 30;
const GOAL_LINE_HEIGHT = 1.24;
const GOAL_BOX_MARGIN_B = 18;
const GOAL_MAX_CHARS = 420;
const COMMIT_FONT_SIZE = 18;
const COMMIT_LINE_HEIGHT = 1.32;
const COMMIT_LABEL_SIZE = 14;
const COMMIT_ACTION_MAX_CHARS = 170; // short_text in the source form
const COMMIT_ITEM_GAP_PT = 7;
const COMMIT_GROUP_GAP_PT = 12;
const COMMIT_LABEL_MARGIN_B_PT = 7;

type CommitLine = { kind: "label" | "item"; text: string };

function planCommitmentLines(businessCommitments: CommitmentStatusRow[], personalCommitments: CommitmentStatusRow[]): { lines: CommitLine[]; height: number } {
  const lines: CommitLine[] = [];
  if (businessCommitments.length === 0 && personalCommitments.length === 0) {
    lines.push({ kind: "item", text: "Нет обязательств с прошлой встречи." });
  } else {
    if (businessCommitments.length > 0) {
      lines.push({ kind: "label", text: "По бизнесу" });
      for (const c of businessCommitments) lines.push({ kind: "item", text: `${truncateToChars(c.action, COMMIT_ACTION_MAX_CHARS)} — ${c.status}` });
    }
    if (personalCommitments.length > 0) {
      lines.push({ kind: "label", text: "По жизни" });
      for (const c of personalCommitments) lines.push({ kind: "item", text: `${truncateToChars(c.action, COMMIT_ACTION_MAX_CHARS)} — ${c.status}` });
    }
  }

  let height = 0;
  lines.forEach((line, i) => {
    height +=
      line.kind === "label"
        ? COMMIT_LABEL_SIZE * 1.2 + COMMIT_LABEL_MARGIN_B_PT
        : estimateTextHeight(line.text, COMMIT_FONT_SIZE, COMMIT_LINE_HEIGHT, COLUMN_WIDTH_PT - BOX_HORIZONTAL_PAD_PT);
    const next = lines[i + 1];
    if (next) height += next.kind === "label" ? COMMIT_GROUP_GAP_PT : COMMIT_ITEM_GAP_PT;
  });
  return { lines, height };
}

function planLeftColumn(d: { primaryGoalText: string | null; businessCommitments: CommitmentStatusRow[]; personalCommitments: CommitmentStatusRow[] }, columnWidthPt: number) {
  const boxWidthPt = columnWidthPt - BOX_HORIZONTAL_PAD_PT;
  const goalText = d.primaryGoalText ? truncateToChars(d.primaryGoalText, GOAL_MAX_CHARS) : null;
  const goalHeight = goalText
    ? BOX_PAD_V * 2 + BOX_LABEL_CHROME_PT + GOAL_BOX_MARGIN_B + estimateTextHeight(goalText, GOAL_FONT_SIZE, GOAL_LINE_HEIGHT, boxWidthPt)
    : 0;
  const { lines: commitLines, height: commitLinesHeight } = planCommitmentLines(d.businessCommitments, d.personalCommitments);
  const commitBoxHeight = BOX_PAD_V * 2 + BOX_LABEL_CHROME_PT + commitLinesHeight;
  return { goalText, commitLines, height: goalHeight + commitBoxHeight };
}

// --- Right column: business_scan (5 zones) + attention_zone/attention_zone_reason callout ----
const ZONE_NAME_SIZE = 20;
const ZONE_NAME_LINE_HEIGHT = 1.26;
const ZONE_VALUE_SIZE = 26;
const ZONE_VALUE_LINE_HEIGHT = 1.2;
const ZONE_ROW_GAP_PT = 20;
// The "7 / 10" value text sits in this row too, not just the 6pt-tall bar — this real bug (a
// fixed pixel guess for that row's height, too short once the value text was set at a large
// enough font size to actually wrap) already spilled business_scan onto an unwanted extra page
// once earlier this session (see zoneValue's own style comment below for the matching fix on the
// rendering side) — both sides of this have to move together or the bug comes back.
const ZONE_BAR_ROW_HEIGHT_PT = Math.max(16, ZONE_VALUE_SIZE * ZONE_VALUE_LINE_HEIGHT);
const REASON_FONT_SIZE = 20;
const REASON_LINE_HEIGHT = 1.32;
const ATTENTION_BOX_MARGIN_T_PT = 22;
const ATTENTION_REASON_MAX_CHARS = 260;

function planRightColumn(d: { businessScan: ZoneScanEntry[]; attentionZone: string; attentionZoneReason: string }, columnWidthPt: number) {
  const hasAttention = d.attentionZone !== EMPTY;
  const hasReason = hasAttention && d.attentionZoneReason !== EMPTY;
  const boxWidthPt = columnWidthPt - BOX_HORIZONTAL_PAD_PT;

  const zonesHeight =
    d.businessScan.reduce((sum, z) => sum + estimateTextHeight(z.name, ZONE_NAME_SIZE, ZONE_NAME_LINE_HEIGHT, columnWidthPt) + ZONE_BAR_ROW_HEIGHT_PT, 0) +
    ZONE_ROW_GAP_PT * Math.max(0, d.businessScan.length - 1);
  const reasonText = hasReason ? truncateToChars(d.attentionZoneReason, ATTENTION_REASON_MAX_CHARS) : null;
  const attentionHeight = hasAttention
    ? BOX_PAD_V * 2 + BOX_LABEL_CHROME_PT + (reasonText ? estimateTextHeight(reasonText, REASON_FONT_SIZE, REASON_LINE_HEIGHT, boxWidthPt) : 0)
    : 0;

  return { hasAttention, reasonText, height: zonesHeight + (hasAttention ? ATTENTION_BOX_MARGIN_T_PT : 0) + attentionHeight };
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

const GRID_FONT_SIZE = 24;
const GRID_LINE_HEIGHT = 1.28;
const GRID_ROW_GAP_PT = 24;
const GRID_CELL_MAX_CHARS = 700; // generous flat cap — a sanity ceiling, not something normal answers approach
const CELL_PADDING_PT = 12;
const CELL_BORDER_PT = 1;
const CELL_CHROME_PT = CELL_PADDING_PT * 2 + CELL_BORDER_PT * 2; // cell's own padding+border (top+bottom)

function labelLines(label: string, widthPt: number): number {
  // cellLabel adds letterSpacing:1.2 on top of each glyph's own width, unlike body copy —
  // CHAR_WIDTH_RATIO alone (calibrated for body text) would under-count how wide this text runs.
  const perCharWidth = LABEL_FONT_SIZE * CHAR_WIDTH_RATIO + 1.2;
  const charsPerLine = Math.max(1, Math.floor(widthPt / perCharWidth));
  return Math.max(1, Math.ceil(label.length / charsPerLine));
}

function planGrid(cellValues: string[], cellWidthPt: number) {
  const cells = CELL_LABELS.map((label, i) => ({ label, text: truncateToChars(cellValues[i], GRID_CELL_MAX_CHARS) }));

  const rowLabelReserve = [0, 1, 2].map((row) => {
    const rowLabels = CELL_LABELS.slice(row * 3, row * 3 + 3);
    const lines = Math.max(...rowLabels.map((l) => labelLines(l, cellWidthPt)));
    return lines * LABEL_FONT_SIZE * 1.2 + 7; // + cellLabel's marginBottom
  });

  function rowHeight(row: number): number {
    const rowTexts = cells.slice(row * 3, row * 3 + 3).map((c) => c.text);
    const rowTextHeight = Math.max(...rowTexts.map((t) => estimateTextHeight(t, GRID_FONT_SIZE, GRID_LINE_HEIGHT, cellWidthPt)));
    return rowLabelReserve[row] + rowTextHeight + CELL_CHROME_PT;
  }

  const rowHeights = [0, 1, 2].map(rowHeight);
  const height = rowHeights.reduce((a, b) => a + b, 0) + GRID_ROW_GAP_PT * 2;
  return { cells, height };
}
// ---------------------------------------------------------------------------------------------

function Cell({ label, text }: { label: string; text: string }) {
  return (
    <View style={styles.cell}>
      <Text style={styles.cellLabel}>{label}</Text>
      <Text style={styles.cellText}>{text || "—"}</Text>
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

  // A pre-2026-08-18-version submission (Группа 1's meeting 12, left there on purpose — see
  // weekly.ts) has no business_scan/attention_zone questions at all — the left column (goal +
  // commitments) spans the full content width instead of sharing it with an empty right column.
  const hasScanContent = d.businessScan.length > 0;
  const leftColumnWidthPt = hasScanContent ? COLUMN_WIDTH_PT : CONTENT_WIDTH_PT;
  const leftColumn = planLeftColumn(d, leftColumnWidthPt);
  const rightColumn = hasScanContent ? planRightColumn(d, COLUMN_WIDTH_PT) : null;
  const topBandHeight = rightColumn ? Math.max(leftColumn.height, rightColumn.height) : leftColumn.height;

  const cellWidthPt = CONTENT_WIDTH_PT * 0.31 - CELL_PADDING_PT * 2 - CELL_BORDER_PT * 2; // matches cell style's width: "31%"
  const grid = planGrid(
    [
      d.whatDid,
      d.whatNotDid,
      d.weekBlocker,
      d.blockerAttempts,
      d.groupRequest,
      d.groupRequestType,
      d.metrics,
      d.weeklyProgress !== null ? `${d.weeklyProgress}/10` : EMPTY,
      d.bodyAndRoutine,
    ],
    cellWidthPt
  );

  const pageHeight =
    PAGE_PADDING_PT * 2 + HEADER_CHROME_PT + TITLE_CHROME_PT + topBandHeight + BAND_GAP_PT + grid.height + FOOTER_RESERVE_PT;

  return (
    <Document>
      <Page size={{ width: PAGE_WIDTH_PT, height: pageHeight }} style={styles.page}>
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

        <View style={[styles.topBandRow, { marginBottom: BAND_GAP_PT }]}>
          <View style={[styles.column, { width: leftColumnWidthPt }]}>
            {leftColumn.goalText && (
              <View style={[styles.box, { paddingVertical: BOX_PAD_V, marginBottom: GOAL_BOX_MARGIN_B }]}>
                <Text style={styles.boxLabel}>Первичная цель</Text>
                <Text style={styles.goalText}>{leftColumn.goalText}</Text>
              </View>
            )}

            <View style={[styles.box, { paddingVertical: BOX_PAD_V }]}>
              <Text style={styles.boxLabel}>Что обещал</Text>
              {leftColumn.commitLines.map((line, i) =>
                line.kind === "label" ? (
                  <Text
                    key={i}
                    style={[styles.commitGroupLabel, { marginBottom: COMMIT_LABEL_MARGIN_B_PT, marginTop: i === 0 ? 0 : COMMIT_GROUP_GAP_PT }]}
                  >
                    {line.text}
                  </Text>
                ) : (
                  <Text
                    key={i}
                    style={[
                      styles.commitItem,
                      // Only add a gap below when the NEXT line is another item — a following
                      // label already carries its own marginTop above, and stacking both would
                      // double the gap the height estimate only counts once.
                      { marginBottom: leftColumn.commitLines[i + 1]?.kind === "item" ? COMMIT_ITEM_GAP_PT : 0 },
                    ]}
                  >
                    {line.text}
                  </Text>
                )
              )}
            </View>
          </View>

          {rightColumn && (
            <View style={[styles.column, { width: COLUMN_WIDTH_PT, marginLeft: COLUMN_GAP_PT }]}>
              {d.businessScan.map((zone, i) => {
                const pct = zone.value !== null ? Math.max(0, Math.min(100, ((zone.value - d.businessScanMin) / (d.businessScanMax - d.businessScanMin)) * 100)) : 0;
                return (
                  <View key={zone.key} style={{ marginBottom: i < d.businessScan.length - 1 ? ZONE_ROW_GAP_PT : 0 }}>
                    <Text style={styles.zoneName}>{zone.name}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", minHeight: ZONE_BAR_ROW_HEIGHT_PT }}>
                      <View style={styles.zoneBarTrack}>
                        <View style={[styles.zoneBarFill, { width: `${pct}%` }]} />
                      </View>
                      {/* No fixed width here on purpose — a real regression this redesign hit
                          once already (caught rendering this file's own fixtures, not by
                          inspection): a fixed width sized for a small font is too narrow for
                          "10 / 10" set in JetBrains Mono at this size, which silently WRAPPED the
                          value onto a second line — doubling that row's real height far beyond
                          what ZONE_BAR_ROW_HEIGHT_PT's single-line estimate accounted for, enough
                          on its own to spill the page. flexShrink:0 (on zoneValue's own style)
                          keeps zoneBarTrack's flex:1 from squeezing this text instead of a width
                          guess. */}
                      <Text style={styles.zoneValue}>{zone.value !== null ? `${zone.value} / ${d.businessScanMax}` : "—"}</Text>
                    </View>
                  </View>
                );
              })}

              {rightColumn.hasAttention && (
                <View style={[styles.box, { paddingVertical: BOX_PAD_V, marginTop: ATTENTION_BOX_MARGIN_T_PT }]}>
                  <Text style={styles.boxLabel}>Ограничивает больше всего · {d.attentionZone}</Text>
                  {rightColumn.reasonText && <Text style={styles.attentionText}>{rightColumn.reasonText}</Text>}
                </View>
              )}
            </View>
          )}
        </View>

        {[0, 1, 2].map((row) => (
          <View key={row} style={[styles.gridRow, { marginBottom: row < 2 ? GRID_ROW_GAP_PT : 0 }]}>
            {grid.cells.slice(row * 3, row * 3 + 3).map((c) => (
              <Cell key={c.label} label={c.label} text={c.text} />
            ))}
          </View>
        ))}

        <Footer participantName={d.participantName} dateLabel={dateLabel} />
      </Page>
    </Document>
  );
}
