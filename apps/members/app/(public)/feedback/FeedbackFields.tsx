"use client";

// Field primitives for the anonymous feedback quiz. Visually identical to
// app/cycle/forms/[assignmentId]/QuizFields.tsx (same option-pill/scale-slider styling —
// the whole point is that this reads as "one more Forum Group quiz", not a bolted-on
// separate product) but a smaller, self-contained type union: this survey only ever needs
// single_choice / multi_choice / scale / short_text, plus an "Другое" free-text option that
// the internal quiz doesn't have.

import type { FeedbackFollowUp, FeedbackQuestion } from "../../../server/feedback/questions";
import { inputClassOnPage } from "../../_components/ui/Input";

export const OTHER_SENTINEL = "__other__";

export type SingleChoiceAnswer = { choice: string | null; other: string | null };
export type MultiChoiceAnswer = { choices: string[]; other: string | null };

const optionBase =
  "flex items-center gap-3 px-4 py-3 rounded-lg border text-sm cursor-pointer transition-colors " +
  "focus-within:ring-2 focus-within:ring-brass focus-within:ring-offset-2 focus-within:ring-offset-ink";

function optionClass(active: boolean, disabled: boolean) {
  if (disabled) return `${optionBase} border-line bg-ink text-mute cursor-not-allowed opacity-40`;
  return active
    ? `${optionBase} border-brass bg-brass/10 text-paper`
    : `${optionBase} border-line bg-ink text-sand hover:border-sand`;
}

function RadioDot({ active }: { active: boolean }) {
  return (
    <span className={`flex-none w-4 h-4 rounded-full border flex items-center justify-center ${active ? "border-brass" : "border-mute"}`}>
      {active && <span className="w-2 h-2 rounded-full bg-brass" />}
    </span>
  );
}

function CheckBox({ active }: { active: boolean }) {
  return (
    <span className={`flex-none w-4 h-4 rounded border flex items-center justify-center ${active ? "border-brass bg-brass" : "border-mute"}`}>
      {active && (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M1.5 5L4 7.5L8.5 2" stroke="#14110D" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

export function SingleChoiceField({
  name,
  options,
  allowOther,
  value,
  onChange,
}: {
  name: string;
  options: string[];
  allowOther?: boolean;
  value: SingleChoiceAnswer;
  onChange: (v: SingleChoiceAnswer) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {options.map((opt) => {
        const active = value.choice === opt;
        return (
          <label key={opt} className={optionClass(active, false)}>
            <RadioDot active={active} />
            <input type="radio" name={name} checked={active} onChange={() => onChange({ choice: opt, other: null })} className="sr-only" />
            {opt}
          </label>
        );
      })}
      {allowOther && (
        <>
          <label className={optionClass(value.choice === OTHER_SENTINEL, false)}>
            <RadioDot active={value.choice === OTHER_SENTINEL} />
            <input
              type="radio"
              name={name}
              checked={value.choice === OTHER_SENTINEL}
              onChange={() => onChange({ choice: OTHER_SENTINEL, other: value.other })}
              className="sr-only"
            />
            Другое
          </label>
          {value.choice === OTHER_SENTINEL && (
            <input
              className={inputClassOnPage}
              placeholder="Свой вариант"
              value={value.other ?? ""}
              onChange={(e) => onChange({ choice: OTHER_SENTINEL, other: e.target.value })}
              autoFocus
            />
          )}
        </>
      )}
    </div>
  );
}

export function MultiChoiceField({
  options,
  allowOther,
  maxSelect,
  value,
  onChange,
}: {
  options: string[];
  allowOther?: boolean;
  maxSelect?: number;
  value: MultiChoiceAnswer;
  onChange: (v: MultiChoiceAnswer) => void;
}) {
  const capped = typeof maxSelect === "number" && value.choices.length >= maxSelect;

  function toggle(opt: string) {
    const active = value.choices.includes(opt);
    if (active) {
      onChange({ ...value, choices: value.choices.filter((c) => c !== opt) });
    } else {
      if (capped) return;
      onChange({ ...value, choices: [...value.choices, opt] });
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {typeof maxSelect === "number" && (
        <p className="text-xs text-mute mb-1">
          Выбрано {value.choices.length} из {maxSelect}
        </p>
      )}
      {options.map((opt) => {
        const active = value.choices.includes(opt);
        const disabled = !active && capped;
        return (
          <label key={opt} className={optionClass(active, disabled)}>
            <CheckBox active={active} />
            <input type="checkbox" checked={active} disabled={disabled} onChange={() => toggle(opt)} className="sr-only" />
            {opt}
          </label>
        );
      })}
      {allowOther && (
        <>
          <label className={optionClass(value.choices.includes(OTHER_SENTINEL), !value.choices.includes(OTHER_SENTINEL) && capped)}>
            <CheckBox active={value.choices.includes(OTHER_SENTINEL)} />
            <input
              type="checkbox"
              checked={value.choices.includes(OTHER_SENTINEL)}
              disabled={!value.choices.includes(OTHER_SENTINEL) && capped}
              onChange={() => toggle(OTHER_SENTINEL)}
              className="sr-only"
            />
            Другое
          </label>
          {value.choices.includes(OTHER_SENTINEL) && (
            <input
              className={inputClassOnPage}
              placeholder="Свой вариант"
              value={value.other ?? ""}
              onChange={(e) => onChange({ ...value, other: e.target.value })}
              autoFocus
            />
          )}
        </>
      )}
    </div>
  );
}

export function ScaleField({
  min,
  max,
  minLabel,
  maxLabel,
  value,
  onChange,
}: {
  min: number;
  max: number;
  minLabel?: string;
  maxLabel?: string;
  value: number | null;
  onChange: (v: number) => void;
}) {
  const current = typeof value === "number" ? value : Math.round((min + max) / 2);
  return (
    <div className="px-1 py-2">
      <div className="flex justify-center mb-3">
        <span className="font-serif text-3xl text-brass tabular-nums">{value ?? "—"}</span>
      </div>
      <input
        className="w-full h-2 accent-brass cursor-pointer"
        type="range"
        min={min}
        max={max}
        value={current}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <div className="flex justify-between text-xs text-mute mt-2">
        <span>
          {min}
          {minLabel ? ` · ${minLabel}` : ""}
        </span>
        <span>
          {max}
          {maxLabel ? ` · ${maxLabel}` : ""}
        </span>
      </div>
    </div>
  );
}

export function ShortTextField({ value, onChange }: { value: string | null; onChange: (v: string) => void }) {
  return (
    <textarea
      className={inputClassOnPage}
      rows={4}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Твой ответ…"
    />
  );
}

/** Renders the primary control for a full question definition, dispatching by type. */
export function QuestionField({
  question,
  value,
  onChange,
}: {
  question: FeedbackQuestion;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  switch (question.type) {
    case "single_choice":
      return (
        <SingleChoiceField
          name={question.key}
          options={question.options ?? []}
          allowOther={question.allowOther}
          value={(value as SingleChoiceAnswer) ?? { choice: null, other: null }}
          onChange={onChange}
        />
      );
    case "multi_choice":
      return (
        <MultiChoiceField
          options={question.options ?? []}
          allowOther={question.allowOther}
          maxSelect={question.maxSelect}
          value={(value as MultiChoiceAnswer) ?? { choices: [], other: null }}
          onChange={onChange}
        />
      );
    case "scale":
      return (
        <ScaleField
          min={question.min ?? 1}
          max={question.max ?? 10}
          minLabel={question.minLabel}
          maxLabel={question.maxLabel}
          value={typeof value === "number" ? value : null}
          onChange={onChange}
        />
      );
    case "short_text":
      return <ShortTextField value={typeof value === "string" ? value : null} onChange={onChange} />;
  }
}

/** Same dispatch, for an embedded follow-up (its type union is a strict subset). */
export function FollowUpField({
  followUp,
  value,
  onChange,
}: {
  followUp: FeedbackFollowUp;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  if (followUp.type === "short_text") {
    return <ShortTextField value={typeof value === "string" ? value : null} onChange={onChange} />;
  }
  return (
    <SingleChoiceField
      name={followUp.key}
      options={followUp.options ?? []}
      value={(value as SingleChoiceAnswer) ?? { choice: null, other: null }}
      onChange={onChange}
    />
  );
}
