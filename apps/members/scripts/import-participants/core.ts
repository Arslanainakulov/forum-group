import { normalizePhone } from "../../server/auth/phone";

export { normalizePhone } from "../../server/auth/phone";

export const REQUIRED_PARTICIPANT_HEADERS = [
  "full_name",
  "email",
  "phone",
  "group_number",
  "role",
  "access_status",
  "payment_status",
] as const;

export const OPTIONAL_PARTICIPANT_HEADERS = ["cycle_number"] as const;

export type ParticipantRole = "participant" | "facilitator";
export type AccessStatus = "active" | "deactivated";
export type PaymentStatus = "paid" | "pending" | "overdue";

export interface ParticipantImportRow {
  rowNumber: number;
  fullName: string;
  email: string;
  phone: string;
  groupNumber: number;
  cycleNumber: number | null;
  role: ParticipantRole;
  accessStatus: AccessStatus;
  paymentStatus: PaymentStatus | null;
}

export interface ImportCliOptions {
  csvPath: string;
  organization: string;
  cycleNumber: number | null;
  apply: boolean;
  allowSyntheticTarget: boolean;
  help: boolean;
}

export class SafeImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SafeImportError";
  }
}

export class CsvValidationError extends SafeImportError {
  readonly issues: string[];

  constructor(issues: string[]) {
    const shown = issues.slice(0, 50);
    const remainder = issues.length - shown.length;
    const suffix = remainder > 0 ? `\n  - ...and ${remainder} more issue(s)` : "";
    super(`CSV validation failed with ${issues.length} issue(s):\n  - ${shown.join("\n  - ")}${suffix}`);
    this.name = "CsvValidationError";
    this.issues = issues;
  }
}

/** Parse RFC-4180-style comma CSV, including BOM, escaped quotes, and quoted newlines. */
export function parseCsvRecords(text: string): string[][] {
  const source = text.startsWith("\uFEFF") ? text.slice(1) : text;
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let state: "unquoted" | "quoted" | "after_quote" = "unquoted";
  let physicalLine = 1;

  const finishField = () => {
    record.push(field.trim());
    field = "";
    state = "unquoted";
  };

  const finishRecord = () => {
    finishField();
    if (record.some((value) => value.length > 0)) records.push(record);
    record = [];
  };

  for (let index = 0; index < source.length; index++) {
    const char = source[index];

    if (state === "quoted") {
      if (char === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index++;
        } else {
          state = "after_quote";
        }
      } else if (char === "\r" && source[index + 1] === "\n") {
        field += "\n";
        index++;
        physicalLine++;
      } else {
        field += char;
        if (char === "\n" || char === "\r") physicalLine++;
      }
      continue;
    }

    if (state === "after_quote") {
      if (char === " " || char === "\t") continue;
      if (char === ",") {
        finishField();
        continue;
      }
      if (char === "\n" || char === "\r") {
        if (char === "\r" && source[index + 1] === "\n") index++;
        finishRecord();
        physicalLine++;
        continue;
      }
      throw new CsvValidationError([`line ${physicalLine}: unexpected character after a closing quote`]);
    }

    if (char === '"') {
      if (field.trim().length > 0) {
        throw new CsvValidationError([`line ${physicalLine}: quote starts inside an unquoted field`]);
      }
      field = "";
      state = "quoted";
    } else if (char === ",") {
      finishField();
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[index + 1] === "\n") index++;
      finishRecord();
      physicalLine++;
    } else {
      field += char;
    }
  }

  if (state === "quoted") {
    throw new CsvValidationError([`line ${physicalLine}: unterminated quoted field`]);
  }

  if (field.length > 0 || record.length > 0 || state === "after_quote") finishRecord();
  return records;
}

function parsePositiveInteger(value: string): number | null {
  if (!/^[0-9]+$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function parseAndValidateParticipantCsv(text: string): ParticipantImportRow[] {
  const records = parseCsvRecords(text);
  if (records.length === 0) throw new CsvValidationError(["CSV is empty"]);

  const headers = records[0].map((header) => header.trim().toLowerCase());
  const supportedHeaders = new Set<string>([...REQUIRED_PARTICIPANT_HEADERS, ...OPTIONAL_PARTICIPANT_HEADERS]);
  const issues: string[] = [];

  const duplicateHeaders = headers.filter((header, index) => headers.indexOf(header) !== index);
  if (duplicateHeaders.length > 0) issues.push("header contains duplicate column names");

  for (const required of REQUIRED_PARTICIPANT_HEADERS) {
    if (!headers.includes(required)) issues.push(`header is missing required column "${required}"`);
  }
  for (const [index, header] of headers.entries()) {
    if (!supportedHeaders.has(header)) issues.push(`header contains an unsupported column at position ${index + 1}`);
  }
  if (issues.length > 0) throw new CsvValidationError(issues);

  const column = new Map(headers.map((header, index) => [header, index]));
  const valueAt = (values: string[], name: string) => values[column.get(name)!] ?? "";
  const rows: ParticipantImportRow[] = [];
  const seenEmails = new Map<string, number>();
  const seenPhones = new Map<string, number>();

  for (let index = 1; index < records.length; index++) {
    const values = records[index];
    const rowNumber = index + 1;
    const beforeIssueCount = issues.length;

    if (values.length !== headers.length) {
      issues.push(`row ${rowNumber}: expected ${headers.length} columns but found ${values.length}`);
      continue;
    }

    const fullName = valueAt(values, "full_name").trim();
    const email = valueAt(values, "email").trim().toLowerCase();
    const phone = normalizePhone(valueAt(values, "phone"));
    const groupNumber = parsePositiveInteger(valueAt(values, "group_number"));
    const cycleRaw = column.has("cycle_number") ? valueAt(values, "cycle_number").trim() : "";
    const cycleNumber = cycleRaw ? parsePositiveInteger(cycleRaw) : null;
    const role = valueAt(values, "role").trim() as ParticipantRole;
    const accessStatus = (valueAt(values, "access_status").trim() || "active") as AccessStatus;
    const paymentRaw = valueAt(values, "payment_status").trim();
    const paymentStatus = paymentRaw ? (paymentRaw as PaymentStatus) : null;

    if (!fullName) issues.push(`row ${rowNumber}: "full_name" is required`);
    if (!isValidEmail(email)) issues.push(`row ${rowNumber}: "email" is invalid`);
    if (!phone) issues.push(`row ${rowNumber}: "phone" must contain 8-15 digits`);
    if (!groupNumber) issues.push(`row ${rowNumber}: "group_number" must be a positive integer`);
    if (cycleRaw && !cycleNumber) issues.push(`row ${rowNumber}: "cycle_number" must be a positive integer`);
    if (role !== "participant" && role !== "facilitator") {
      issues.push(`row ${rowNumber}: "role" must be participant or facilitator`);
    }
    if (accessStatus !== "active" && accessStatus !== "deactivated") {
      issues.push(`row ${rowNumber}: "access_status" must be active or deactivated`);
    }
    if (paymentStatus && !["paid", "pending", "overdue"].includes(paymentStatus)) {
      issues.push(`row ${rowNumber}: "payment_status" must be paid, pending, overdue, or blank`);
    }
    if (role === "facilitator" && paymentStatus) {
      issues.push(`row ${rowNumber}: facilitators cannot have a participant payment status`);
    }

    if (email && seenEmails.has(email)) {
      issues.push(`row ${rowNumber}: normalized email duplicates row ${seenEmails.get(email)}`);
    }
    if (phone && seenPhones.has(phone)) {
      issues.push(`row ${rowNumber}: normalized phone duplicates row ${seenPhones.get(phone)}`);
    }

    if (issues.length === beforeIssueCount && phone && groupNumber) {
      seenEmails.set(email, rowNumber);
      seenPhones.set(phone, rowNumber);
      rows.push({
        rowNumber,
        fullName,
        email,
        phone,
        groupNumber,
        cycleNumber,
        role,
        accessStatus,
        paymentStatus,
      });
    }
  }

  if (records.length === 1) issues.push("CSV contains a header but no participant rows");
  if (issues.length > 0) throw new CsvValidationError(issues);
  return rows;
}

function requireFlagValue(argv: string[], index: number, flag: string): string {
  const value = argv[index + 1];
  if (!value || value.startsWith("--")) throw new SafeImportError(`${flag} requires a value`);
  return value;
}

export function parseImportCliArgs(argv: string[]): ImportCliOptions {
  let csvPath = "";
  let organization = "";
  let cycleNumber: number | null = null;
  let apply = false;
  let allowSyntheticTarget = false;
  let help = false;

  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--organization") {
      organization = requireFlagValue(argv, index, arg).trim();
      index++;
    } else if (arg === "--cycle-number") {
      const value = requireFlagValue(argv, index, arg);
      cycleNumber = parsePositiveInteger(value);
      if (!cycleNumber) throw new SafeImportError("--cycle-number must be a positive integer");
      index++;
    } else if (arg === "--apply") {
      apply = true;
    } else if (arg === "--allow-synthetic-target") {
      allowSyntheticTarget = true;
    } else if (arg.startsWith("-")) {
      throw new SafeImportError(`Unknown option: ${arg}`);
    } else if (!csvPath) {
      csvPath = arg;
    } else {
      throw new SafeImportError("Only one positional CSV path is allowed");
    }
  }

  if (!help && !csvPath) throw new SafeImportError("A positional CSV path is required");
  if (!help && !organization) throw new SafeImportError("--organization is required (UUID or exact name)");

  return { csvPath, organization, cycleNumber, apply, allowSyntheticTarget, help };
}

export function isLoopbackDatabaseUrl(value: string): boolean {
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || hostname === "[::1]";
  } catch {
    return false;
  }
}
