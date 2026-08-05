import { describe, it, expect } from "vitest";
import { pickNextAction, type FormActionCandidate, type MeetingCandidate } from "../../server/next-action/resolve";

const NOW = new Date("2026-08-11T12:00:00Z");

function form(overrides: Partial<FormActionCandidate>): FormActionCandidate {
  return {
    assignmentId: "assignment-1",
    formType: "weekly",
    title: "Test form",
    required: true,
    status: "available",
    openAt: null,
    closeAt: null,
    latePolicy: "allowed_marked_late",
    ...overrides,
  };
}

function meeting(overrides: Partial<MeetingCandidate>): MeetingCandidate {
  return {
    meetingId: "meeting-1",
    number: 1,
    scheduledAt: new Date("2026-08-18T12:00:00Z"),
    status: "scheduled",
    ...overrides,
  };
}

describe("pickNextAction priority order (01-product-analysis.md)", () => {
  it("priority 1: an available required form beats an upcoming meeting", () => {
    const result = pickNextAction(
      [form({ assignmentId: "goals", status: "available", closeAt: new Date("2026-08-25T12:00:00Z") })],
      [meeting({ scheduledAt: new Date("2026-08-18T12:00:00Z") })],
      NOW
    );
    expect(result).toMatchObject({ kind: "form", assignmentId: "goals", status: "available" });
  });

  it("priority 1: among several active required forms, the nearest deadline wins", () => {
    const result = pickNextAction(
      [
        form({ assignmentId: "far", status: "available", closeAt: new Date("2026-09-01T12:00:00Z") }),
        form({ assignmentId: "near", status: "draft", closeAt: new Date("2026-08-15T12:00:00Z") }),
        form({ assignmentId: "no-deadline", status: "available", closeAt: null }),
      ],
      [],
      NOW
    );
    expect(result).toMatchObject({ kind: "form", assignmentId: "near", status: "draft" });
  });

  it("a non-required form never becomes the next action", () => {
    const result = pickNextAction(
      [form({ assignmentId: "optional", required: false, status: "available", closeAt: new Date("2026-08-12T12:00:00Z") })],
      [meeting({ scheduledAt: new Date("2026-08-18T12:00:00Z") })],
      NOW
    );
    expect(result).toMatchObject({ kind: "meeting" });
  });

  it("a completed form never becomes the next action", () => {
    const result = pickNextAction(
      [form({ assignmentId: "done", status: "completed", closeAt: new Date("2026-08-12T12:00:00Z") })],
      [meeting({ scheduledAt: new Date("2026-08-18T12:00:00Z") })],
      NOW
    );
    expect(result).toMatchObject({ kind: "meeting" });
  });

  it("priority 2: an overdue required form with late submission allowed is used when nothing is currently active", () => {
    const result = pickNextAction(
      [form({ assignmentId: "late-ok", status: "overdue", latePolicy: "allowed_marked_late", closeAt: new Date("2026-08-10T12:00:00Z") })],
      [meeting({ scheduledAt: new Date("2026-08-18T12:00:00Z") })],
      NOW
    );
    expect(result).toMatchObject({ kind: "form", assignmentId: "late-ok", status: "overdue" });
  });

  it("priority 2: an overdue required form with late submission blocked falls through to the meeting", () => {
    const result = pickNextAction(
      [form({ assignmentId: "late-blocked", status: "overdue", latePolicy: "blocked", closeAt: new Date("2026-08-10T12:00:00Z") })],
      [meeting({ scheduledAt: new Date("2026-08-18T12:00:00Z"), number: 4 })],
      NOW
    );
    expect(result).toMatchObject({ kind: "meeting", number: 4 });
  });

  it("priority 3: falls back to the nearest upcoming meeting when no form action applies", () => {
    const result = pickNextAction(
      [],
      [
        meeting({ meetingId: "far", number: 6, scheduledAt: new Date("2026-09-15T12:00:00Z") }),
        meeting({ meetingId: "near", number: 4, scheduledAt: new Date("2026-08-18T12:00:00Z") }),
        meeting({ meetingId: "past", number: 3, scheduledAt: new Date("2026-08-04T12:00:00Z") }),
      ],
      NOW
    );
    expect(result).toMatchObject({ kind: "meeting", meetingId: "near", number: 4 });
  });

  it("skips cancelled meetings when picking the next one", () => {
    const result = pickNextAction(
      [],
      [
        meeting({ meetingId: "cancelled", number: 4, scheduledAt: new Date("2026-08-18T12:00:00Z"), status: "cancelled" }),
        meeting({ meetingId: "next-up", number: 5, scheduledAt: new Date("2026-08-25T12:00:00Z") }),
      ],
      NOW
    );
    expect(result).toMatchObject({ kind: "meeting", meetingId: "next-up" });
  });

  it("priority 4: no action when there is nothing open and no upcoming meeting", () => {
    const result = pickNextAction([], [meeting({ scheduledAt: new Date("2026-08-04T12:00:00Z") })], NOW);
    expect(result).toEqual({ kind: "none" });
  });
});
