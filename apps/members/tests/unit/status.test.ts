import { describe, it, expect } from "vitest";
import { classifyAssignmentStatus } from "../../server/next-action/status";

const NOW = new Date("2026-08-11T12:00:00Z");
const PAST = new Date("2026-08-04T12:00:00Z");
const FUTURE = new Date("2026-08-18T12:00:00Z");

describe("classifyAssignmentStatus (PRD §5.3 states)", () => {
  it("is 'completed' once submitted, regardless of dates", () => {
    expect(
      classifyAssignmentStatus({ openAt: PAST, closeAt: PAST, submissionStatus: "submitted", now: NOW })
    ).toBe("completed");
    expect(
      classifyAssignmentStatus({ openAt: FUTURE, closeAt: FUTURE, submissionStatus: "submitted", now: NOW })
    ).toBe("completed");
  });

  it("is 'unavailable' before openAt", () => {
    expect(
      classifyAssignmentStatus({ openAt: FUTURE, closeAt: null, submissionStatus: null, now: NOW })
    ).toBe("unavailable");
  });

  it("is 'overdue' after closeAt with no submission", () => {
    expect(
      classifyAssignmentStatus({ openAt: PAST, closeAt: PAST, submissionStatus: null, now: NOW })
    ).toBe("overdue");
  });

  it("is 'overdue' after closeAt even with a draft in progress", () => {
    expect(
      classifyAssignmentStatus({ openAt: PAST, closeAt: PAST, submissionStatus: "draft", now: NOW })
    ).toBe("overdue");
  });

  it("is 'draft' when open, not yet closed, and a draft exists", () => {
    expect(
      classifyAssignmentStatus({ openAt: PAST, closeAt: FUTURE, submissionStatus: "draft", now: NOW })
    ).toBe("draft");
  });

  it("treats 'reopened' the same as 'draft' while open", () => {
    expect(
      classifyAssignmentStatus({ openAt: PAST, closeAt: FUTURE, submissionStatus: "reopened", now: NOW })
    ).toBe("draft");
  });

  it("is 'available' when open, not yet closed, and nothing started", () => {
    expect(
      classifyAssignmentStatus({ openAt: PAST, closeAt: FUTURE, submissionStatus: null, now: NOW })
    ).toBe("available");
  });

  it("is 'available' with no open/close bounds at all", () => {
    expect(
      classifyAssignmentStatus({ openAt: null, closeAt: null, submissionStatus: null, now: NOW })
    ).toBe("available");
  });

  // Per-participant override — the mechanism behind individually-paced progress: an admin can
  // force one participant's copy of an assignment open/closed independent of the cycle-wide dates.
  describe("per-participant override", () => {
    it("force-opens an assignment that's cycle-wide unavailable (before openAt)", () => {
      expect(
        classifyAssignmentStatus({ openAt: FUTURE, closeAt: null, submissionStatus: null, now: NOW, override: true })
      ).toBe("available");
    });

    it("force-opens an assignment that's cycle-wide overdue, surfacing an in-progress draft", () => {
      expect(
        classifyAssignmentStatus({ openAt: PAST, closeAt: PAST, submissionStatus: "draft", now: NOW, override: true })
      ).toBe("draft");
    });

    it("force-closes an assignment that's cycle-wide available", () => {
      expect(
        classifyAssignmentStatus({ openAt: PAST, closeAt: FUTURE, submissionStatus: null, now: NOW, override: false })
      ).toBe("unavailable");
    });

    it("a submitted form stays 'completed' even when force-closed", () => {
      expect(
        classifyAssignmentStatus({ openAt: PAST, closeAt: PAST, submissionStatus: "submitted", now: NOW, override: false })
      ).toBe("completed");
    });

    it("no override (undefined) falls back to the cycle-wide dates unchanged", () => {
      expect(
        classifyAssignmentStatus({ openAt: FUTURE, closeAt: null, submissionStatus: null, now: NOW })
      ).toBe("unavailable");
    });
  });
});
