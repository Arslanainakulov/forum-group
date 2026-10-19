import { describe, expect, it } from "vitest";
import { normalizePhone as normalizeLoginPhone } from "../../server/auth/phone";
import {
  CsvValidationError,
  isLoopbackDatabaseUrl,
  parseAndValidateParticipantCsv,
  parseCsvRecords,
  parseImportCliArgs,
} from "../../scripts/import-participants/core";

const HEADER = "full_name,email,phone,group_number,cycle_number,role,access_status,payment_status";

describe("participant import CSV", () => {
  it("handles a UTF-8 BOM, quoted commas, escaped quotes, and quoted newlines", () => {
    const records = parseCsvRecords('\uFEFFfirst,second\r\n"line one,\nline two","said ""hello"""\r\n');
    expect(records).toEqual([
      ["first", "second"],
      ["line one,\nline two", 'said "hello"'],
    ]);
  });

  it("validates and normalizes a complete participant row", () => {
    const csv = `${HEADER}\n"Alice, Example",ALICE@EXAMPLE.TEST,"8 (701) 123-45-67",3,2,participant,active,paid`;
    expect(parseAndValidateParticipantCsv(csv)).toEqual([
      expect.objectContaining({
        rowNumber: 2,
        fullName: "Alice, Example",
        email: "alice@example.test",
        phone: "+77011234567",
        groupNumber: 3,
        cycleNumber: 2,
        role: "participant",
        accessStatus: "active",
        paymentStatus: "paid",
      }),
    ]);
  });

  it("rejects unsupported or missing columns", () => {
    expect(() => parseAndValidateParticipantCsv("full_name;email\nAlice;alice@example.test")).toThrow(
      CsvValidationError
    );
  });

  it("rejects duplicate identities after normalization", () => {
    const csv = [
      HEADER,
      "Alice,alice@example.test,+77011234567,3,1,participant,active,pending",
      "Alice Again,alice@example.test,8 701 123 45 67,3,1,participant,active,pending",
    ].join("\n");
    expect(() => parseAndValidateParticipantCsv(csv)).toThrow(/duplicates row 2/);
  });

  it("rejects invalid enum values instead of silently skipping them", () => {
    const csv = `${HEADER}\nAlice,alice@example.test,+77011234567,3,1,owner,enabled,expected`;
    expect(() => parseAndValidateParticipantCsv(csv)).toThrow(/CSV validation failed with 3 issue/);
  });
});

describe("participant import command safety", () => {
  it("defaults to dry-run and preserves the positional CSV argument", () => {
    expect(parseImportCliArgs(["participants.csv", "--organization", "Forum Group"])).toEqual({
      csvPath: "participants.csv",
      organization: "Forum Group",
      cycleNumber: null,
      apply: false,
      allowSyntheticTarget: false,
      help: false,
    });
  });

  it("requires an explicit organization", () => {
    expect(() => parseImportCliArgs(["participants.csv"])).toThrow(/--organization is required/);
  });

  it("recognizes only loopback database URLs for the synthetic override", () => {
    expect(isLoopbackDatabaseUrl("postgres://user:secret@localhost:5433/db")).toBe(true);
    expect(isLoopbackDatabaseUrl("postgres://user:secret@127.0.0.1:5433/db")).toBe(true);
    expect(isLoopbackDatabaseUrl("postgres://user:secret@db.example.com:5432/db")).toBe(false);
  });
});

describe("shared login/import phone normalization", () => {
  it("uses one canonical value for common participant input formats", () => {
    expect(normalizeLoginPhone("+7 (701) 123-45-67")).toBe("+77011234567");
    expect(normalizeLoginPhone("77011234567")).toBe("+77011234567");
    expect(normalizeLoginPhone("8 701 123 45 67")).toBe("+77011234567");
    expect(normalizeLoginPhone("701 123 45 67")).toBe("+77011234567");
  });
});
