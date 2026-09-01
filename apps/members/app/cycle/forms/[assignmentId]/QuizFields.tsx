"use client";

import { useState } from "react";
import type { ClientFormQuestion, CommitmentOption, MetricOption } from "./types";
import { inputClass } from "../../../_components/ui/Input";

const optionLabelClass = (active: boolean) =>
  `flex items-center gap-3 px-4 py-3 rounded-lg border text-sm cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-brass focus-within:ring-offset-2 focus-within:ring-offset-ink ${
    active ? "border-brass bg-brass/10 text-paper" : "border-line bg-ink text-sand hover:border-sand"
  }`;

type FieldProps = {
  question: ClientFormQuestion;
  value: unknown;
  onChange: (value: unknown) => void;
  commitmentOptions: CommitmentOption[];
  metricOptions: MetricOption[];
};

export function FieldRenderer({ question, value, onChange, commitmentOptions, metricOptions }: FieldProps) {
  const config = question.config;

  switch (question.type) {
    case "short_text":
    case "url":
      return (
        <input
          className={inputClass}
          type={question.type === "url" ? "url" : "text"}
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "long_text": {
      // quickFillOption (weekly's body_and_routine): a one-tap way to answer "nothing to
      // report" instead of typing it out every week — only shown for the specific questions
      // that opt in via config, not a default on every long_text field.
      const quickFillOption = typeof config.quickFillOption === "string" ? config.quickFillOption : null;
      return (
        <div className="flex flex-col gap-2">
          <textarea
            className={inputClass}
            rows={5}
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value)}
          />
          {quickFillOption && (
            <button
              type="button"
              onClick={() => onChange(quickFillOption)}
              className="self-start text-xs text-mute hover:text-sand transition-colors underline"
            >
              {quickFillOption}
            </button>
          )}
        </div>
      );
    }

    case "number": {
      const min = typeof config.min === "number" ? config.min : undefined;
      const max = typeof config.max === "number" ? config.max : undefined;
      return (
        <input
          className={inputClass}
          type="number"
          min={min}
          max={max}
          value={value === undefined || value === null ? "" : (value as number)}
          onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        />
      );
    }

    case "number_or_money":
      return (
        <input
          className={inputClass}
          type="text"
          inputMode="decimal"
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "date":
      return (
        <input
          className={inputClass}
          type="date"
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "scale": {
      const min = typeof config.min === "number" ? config.min : 1;
      const max = typeof config.max === "number" ? config.max : 10;
      const unit = typeof config.unit === "string" ? config.unit : "";
      const current = typeof value === "number" ? value : min;
      // showHistory (weekly's goal_progress_pct): page.tsx injects config.previousValue at
      // render time from last week's own answer to this same question — not stored in the
      // question definition itself, since it's per-participant, per-week. Absent (undefined)
      // on the very first weekly report of a cycle, when there's nothing to compare against.
      const previousValue = typeof config.previousValue === "number" ? config.previousValue : null;
      const hasAnswered = typeof value === "number";
      return (
        <div className="px-1 py-2">
          <div className="flex justify-center mb-3">
            <span className="font-serif text-3xl text-brass tabular-nums">
              {current}
              {unit}
            </span>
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
            <span>{min}{config.minLabel ? ` · ${config.minLabel}` : ""}</span>
            <span>{max}{config.maxLabel ? ` · ${config.maxLabel}` : ""}</span>
          </div>
          {previousValue !== null && !hasAnswered && (
            <p className="text-center text-xs text-mute mt-4 tabular-nums">Было: {previousValue}{unit}</p>
          )}
          {previousValue !== null && hasAnswered && (
            <p className="text-center text-xs text-mute mt-4 tabular-nums">
              Было: {previousValue}
              {unit} → сейчас: {current}
              {unit} → изменение: {current - previousValue >= 0 ? "+" : ""}
              {current - previousValue}
              {unit}
            </p>
          )}
        </div>
      );
    }

    case "single_choice": {
      const options = Array.isArray(config.options) ? (config.options as string[]) : [];
      return (
        <SingleChoiceField
          questionId={question.id}
          options={options}
          hasOther={config.otherOption === true}
          value={(value as string) ?? ""}
          onChange={onChange}
        />
      );
    }

    case "multi_choice": {
      const options = Array.isArray(config.options) ? (config.options as string[]) : [];
      const selected = Array.isArray(value) ? (value as string[]) : [];
      return <MultiChoiceField options={options} hasOther={config.otherOption === true} value={selected} onChange={onChange} />;
    }

    case "money":
    case "money_or_na": {
      const v = (value as { amount?: string; currency?: string; na?: boolean; comment?: string }) ?? {};
      if (question.type === "money_or_na" && v.na) {
        return (
          <label className="flex items-center gap-2 text-sand text-sm">
            <input type="checkbox" checked onChange={() => onChange({ ...v, na: false })} />
            Не применимо
          </label>
        );
      }
      // config.allowComment: some money questions' helpText explicitly asks for a comment
      // (e.g. "если бизнес сезонный, укажи это в комментарии") without a field to put it in —
      // opt-in per question rather than always-on so it only shows where the text actually asks
      // for it. Stored as an extra key on the same answer object (amount/currency untouched), so
      // an existing answer saved before this field existed stays fully valid with comment simply
      // absent — isAnswerEmpty/validation only ever look at amount/na, never comment.
      return (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2 items-start">
            <input
              className={inputClass}
              type="number"
              placeholder="Сумма"
              value={v.amount ?? ""}
              onChange={(e) => onChange({ ...v, amount: e.target.value })}
            />
            <input
              className={`${inputClass} max-w-[90px]`}
              type="text"
              placeholder="KZT"
              value={v.currency ?? "KZT"}
              onChange={(e) => onChange({ ...v, currency: e.target.value })}
            />
            {question.type === "money_or_na" && (
              <label className="flex items-center gap-1 text-mute text-xs whitespace-nowrap">
                <input type="checkbox" onChange={(e) => e.target.checked && onChange({ na: true })} />
                н/п
              </label>
            )}
          </div>
          {config.allowComment === true && (
            <textarea
              className={inputClass}
              rows={2}
              placeholder="Комментарий (необязательно)"
              value={v.comment ?? ""}
              onChange={(e) => onChange({ ...v, comment: e.target.value })}
            />
          )}
        </div>
      );
    }

    case "consent_checkbox":
    case "confirmation_checkbox":
      return (
        <label className="flex items-start gap-3 text-sand text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={value === true}
            onChange={(e) => onChange(e.target.checked)}
          />
          <span>{question.text}</span>
        </label>
      );

    case "metric_definition": {
      const v = (value as { name?: string; unit?: string; currentValue?: string; weeklyTargetValue?: string }) ?? {};
      return (
        <div className="flex flex-col gap-2">
          <input className={inputClass} placeholder="Название показателя" value={v.name ?? ""} onChange={(e) => onChange({ ...v, name: e.target.value })} />
          <input className={inputClass} placeholder="Единица измерения" value={v.unit ?? ""} onChange={(e) => onChange({ ...v, unit: e.target.value })} />
          <input className={inputClass} placeholder="Текущее значение" value={v.currentValue ?? ""} onChange={(e) => onChange({ ...v, currentValue: e.target.value })} />
          <input className={inputClass} placeholder="Желаемое недельное значение" value={v.weeklyTargetValue ?? ""} onChange={(e) => onChange({ ...v, weeklyTargetValue: e.target.value })} />
        </div>
      );
    }

    case "support_goal": {
      const v = (value as { area?: string; result?: string; measurement?: string }) ?? {};
      const areas = Array.isArray(config.areas) ? (config.areas as string[]) : [];
      return (
        <div className="flex flex-col gap-2">
          <select className={inputClass} value={v.area ?? ""} onChange={(e) => onChange({ ...v, area: e.target.value })}>
            <option value="">Область…</option>
            {areas.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <input className={inputClass} placeholder="Результат" value={v.result ?? ""} onChange={(e) => onChange({ ...v, result: e.target.value })} />
          <input className={inputClass} placeholder="Как измерить" value={v.measurement ?? ""} onChange={(e) => onChange({ ...v, measurement: e.target.value })} />
        </div>
      );
    }

    case "action_commitment": {
      const v = (value as { what?: string; dueOn?: string; verifiableResult?: string }) ?? {};
      return (
        <div className="flex flex-col gap-2">
          <textarea className={inputClass} rows={2} placeholder="Что сделать" value={v.what ?? ""} onChange={(e) => onChange({ ...v, what: e.target.value })} />
          <input className={inputClass} type="date" value={v.dueOn ?? ""} onChange={(e) => onChange({ ...v, dueOn: e.target.value })} />
          <input className={inputClass} placeholder="Проверяемый результат" value={v.verifiableResult ?? ""} onChange={(e) => onChange({ ...v, verifiableResult: e.target.value })} />
        </div>
      );
    }

    case "status_per_commitment": {
      const v = (value as Record<string, string>) ?? {};
      if (commitmentOptions.length === 0) {
        return <p className="text-sand text-sm">Нет обязательств с прошлой встречи.</p>;
      }

      const commitmentCard = (c: CommitmentOption) => (
        <div key={c.id}>
          <p className="text-sand text-sm mb-1">{c.action}</p>
          {c.doneCriteria && <p className="text-mute text-xs mb-2">Ожидаемый результат: {c.doneCriteria}</p>}
          <select
            className={inputClass}
            value={v[c.id] ?? ""}
            onChange={(e) => onChange({ ...v, [c.id]: e.target.value })}
          >
            <option value="">Статус…</option>
            <option value="выполнено">выполнено</option>
            <option value="выполнено частично">выполнено частично</option>
            <option value="не выполнено">не выполнено</option>
          </select>
        </div>
      );

      // groupByCategory (new weekly form only): the post-2026-08-18 post_meeting form always
      // creates exactly one 'business' and one 'personal' commitment, so this renders as two
      // clearly-labeled groups instead of a bare list. Commitments predating the category
      // column (null) fall back to "business" — every commitment before that column existed
      // came from the old, 100%-business-focused post_meeting form anyway, so that's not a
      // guess, just the accurate label for what they always were.
      if (config.groupByCategory === true) {
        const business = commitmentOptions.filter((c) => (c.category ?? "business") === "business");
        const personal = commitmentOptions.filter((c) => c.category === "personal");
        return (
          <div className="flex flex-col gap-6">
            {business.length > 0 && (
              <div className="flex flex-col gap-4">
                <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute">По бизнесу</p>
                {business.map(commitmentCard)}
              </div>
            )}
            {personal.length > 0 && (
              <div className="flex flex-col gap-4">
                <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-mute">По жизни</p>
                {personal.map(commitmentCard)}
              </div>
            )}
          </div>
        );
      }

      return <div className="flex flex-col gap-4">{commitmentOptions.map(commitmentCard)}</div>;
    }

    case "result_per_commitment": {
      const v = (value as Record<string, string>) ?? {};
      if (commitmentOptions.length === 0) {
        return <p className="text-sand text-sm">Нет открытых обязательств с прошлой встречи.</p>;
      }
      return (
        <div className="flex flex-col gap-4">
          {commitmentOptions.map((c) => (
            <div key={c.id}>
              <p className="text-sand text-sm mb-1">{c.action}</p>
              <input
                className={inputClass}
                placeholder="Факт или цифра"
                value={v[c.id] ?? ""}
                onChange={(e) => onChange({ ...v, [c.id]: e.target.value })}
              />
            </div>
          ))}
        </div>
      );
    }

    case "read_only_text": {
      // Informational only — never editable, never required (see NON_INTERACTIVE_TYPES and
      // server/forms/actions.ts's matching skip). No live prefill from other answers yet
      // (matches the project's existing, documented simplification for system_field); config.hint
      // carries the static explanation of what would normally appear here.
      const hint = typeof config.hint === "string" ? config.hint : null;
      return <p className="text-mute text-sm italic">{hint ?? "Будет показано автоматически."}</p>;
    }

    case "referral_contact": {
      const v = (value as { name?: string; companyRole?: string; reason?: string; hasConsent?: boolean; contact?: string }) ?? {};
      return (
        <div className="flex flex-col gap-2">
          <input className={inputClass} placeholder="Имя" value={v.name ?? ""} onChange={(e) => onChange({ ...v, name: e.target.value })} />
          <input
            className={inputClass}
            placeholder="Компания / роль"
            value={v.companyRole ?? ""}
            onChange={(e) => onChange({ ...v, companyRole: e.target.value })}
          />
          <textarea
            className={inputClass}
            rows={2}
            placeholder="Почему формат может быть полезен"
            value={v.reason ?? ""}
            onChange={(e) => onChange({ ...v, reason: e.target.value })}
          />
          <label className="flex items-center gap-2 text-sand text-sm">
            <input
              type="checkbox"
              checked={v.hasConsent === true}
              onChange={(e) => onChange({ ...v, hasConsent: e.target.checked, contact: e.target.checked ? v.contact : undefined })}
            />
            Есть согласие на передачу контакта
          </label>
          {v.hasConsent === true && (
            <input
              className={inputClass}
              placeholder="Телефон или Telegram"
              value={v.contact ?? ""}
              onChange={(e) => onChange({ ...v, contact: e.target.value })}
            />
          )}
        </div>
      );
    }

    case "dynamic_metric_inputs": {
      const v = (value as Record<string, string>) ?? {};
      if (metricOptions.length === 0) {
        return <p className="text-sand text-sm">Ведущие показатели ещё не заданы в цели цикла.</p>;
      }
      return (
        <div className="flex flex-col gap-4">
          {metricOptions.map((m) => {
            // target/previousValue come from goal.metrics (weeklyTargetValue) and last week's
            // own metric_values answer respectively — both threaded through from page.tsx,
            // both null on a metric with no target set or no prior week to compare against.
            const context = [
              m.previousValue ? `прошлая неделя: ${m.previousValue}` : null,
              m.target ? `план: ${m.target}` : null,
            ].filter(Boolean);
            return (
              <div key={m.key}>
                <p className="text-sand text-sm mb-1">
                  {m.name}
                  {m.unit ? ` (${m.unit})` : ""}
                </p>
                {context.length > 0 && <p className="text-mute text-xs mb-2">{context.join(" · ")}</p>}
                <input
                  className={inputClass}
                  type="text"
                  inputMode="decimal"
                  value={v[m.key] ?? ""}
                  onChange={(e) => onChange({ ...v, [m.key]: e.target.value })}
                />
              </div>
            );
          })}
        </div>
      );
    }

    // Weekly's business_scan: 5 named 1-10 zones rated on one screen, stored as one answer
    // object ({ market_sales: 7, ... }) rather than as 5 separate scale questions — the boss's
    // spec asks for all 5 on a single screen, and this app's QuizRunner is strictly one
    // question per step, so a composite type is the only way to do that without changing the
    // step model itself.
    case "zone_scan": {
      const zones = Array.isArray(config.zones) ? (config.zones as { key: string; name: string; description?: string }[]) : [];
      const min = typeof config.min === "number" ? config.min : 1;
      const max = typeof config.max === "number" ? config.max : 10;
      const v = (value as Record<string, number>) ?? {};
      return (
        <div className="flex flex-col gap-6">
          {zones.map((zone) => {
            const current = typeof v[zone.key] === "number" ? v[zone.key] : min;
            return (
              <div key={zone.key}>
                <p className="text-paper text-sm font-medium mb-0.5">{zone.name}</p>
                {zone.description && <p className="text-mute text-xs mb-2">{zone.description}</p>}
                <div className="flex items-center gap-3">
                  <input
                    className="w-full h-2 accent-brass cursor-pointer"
                    type="range"
                    min={min}
                    max={max}
                    value={current}
                    onChange={(e) => onChange({ ...v, [zone.key]: Number(e.target.value) })}
                  />
                  <span className="font-serif text-xl text-brass tabular-nums w-8 text-right">{current}</span>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    default:
      return (
        <textarea
          className={inputClass}
          rows={4}
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }
}

// hasOther (single_choice's company_role, multi_choice's group_request_type/easiest_support/
// willing_to_invest/support_needed): every question that sets config.otherOption:true already
// lists its own free-text trigger as the LAST entry in config.options ("другое"/"другая" — the
// convention every one of those questions' own content file already follows, not something these
// components invent), so treating the last option as that trigger works without hardcoding either
// literal spelling. Before this, "другое"/"другая" was rendered as a completely ordinary
// choice — selectable, but with nowhere to say what it actually meant, so a participant picking
// it could never actually tell the group/facilitator what "other" was (caught live: weekly's
// group_request_type reported this way, but every sibling question sharing this same otherOption
// config had the identical gap).
function OtherTextInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      className={`${inputClass} ml-7`}
      placeholder="Уточни…"
      autoFocus
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function RadioOption({ questionId, label, active, onSelect }: { questionId: string; label: string; active: boolean; onSelect: () => void }) {
  return (
    <label className={optionLabelClass(active)}>
      <span className={`flex-none w-4 h-4 rounded-full border flex items-center justify-center ${active ? "border-brass" : "border-mute"}`}>
        {active && <span className="w-2 h-2 rounded-full bg-brass" />}
      </span>
      <input type="radio" name={questionId} checked={active} onChange={onSelect} className="sr-only" />
      {label}
    </label>
  );
}

function CheckboxOption({ label, active, onChange }: { label: string; active: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className={optionLabelClass(active)}>
      <span className={`flex-none w-4 h-4 rounded border flex items-center justify-center ${active ? "border-brass bg-brass" : "border-mute"}`}>
        {active && (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M1.5 5L4 7.5L8.5 2" stroke="#14110D" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <input type="checkbox" checked={active} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      {label}
    </label>
  );
}

function SingleChoiceField({
  questionId,
  options,
  hasOther,
  value,
  onChange,
}: {
  questionId: string;
  options: string[];
  hasOther: boolean;
  value: string;
  onChange: (v: string) => void;
}) {
  const knownOptions = hasOther ? options.slice(0, -1) : options;
  const otherLabel = hasOther ? options[options.length - 1] : null;
  // "Other" is in effect whenever the saved value is non-empty and isn't one of the known
  // options — covers both "just picked другое, hasn't typed anything yet" (value === otherLabel
  // itself) and "picked другое and elaborated" (value === the typed text).
  const isOther = hasOther && value !== "" && !knownOptions.includes(value);
  const [otherText, setOtherText] = useState(isOther && value !== otherLabel ? value : "");

  function selectOther() {
    onChange(otherText.trim() || otherLabel!);
  }
  function changeOtherText(text: string) {
    setOtherText(text);
    onChange(text.trim() || otherLabel!);
  }

  return (
    <div className="flex flex-col gap-2">
      {knownOptions.map((opt) => (
        <RadioOption key={opt} questionId={questionId} label={opt} active={value === opt} onSelect={() => onChange(opt)} />
      ))}
      {hasOther && (
        <>
          <RadioOption questionId={questionId} label={otherLabel!} active={isOther} onSelect={selectOther} />
          {isOther && <OtherTextInput value={otherText} onChange={changeOtherText} />}
        </>
      )}
    </div>
  );
}

function MultiChoiceField({
  options,
  hasOther,
  value,
  onChange,
}: {
  options: string[];
  hasOther: boolean;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const knownOptions = hasOther ? options.slice(0, -1) : options;
  const otherLabel = hasOther ? options[options.length - 1] : null;
  const otherEntry = hasOther ? value.find((v) => !knownOptions.includes(v)) : undefined;
  const otherActive = otherEntry !== undefined;
  const [otherText, setOtherText] = useState(otherActive && otherEntry !== otherLabel ? otherEntry! : "");

  function toggleKnown(opt: string, checked: boolean) {
    onChange(checked ? [...value, opt] : value.filter((v) => v !== opt));
  }
  function toggleOther(checked: boolean) {
    if (checked) onChange([...value, otherText.trim() || otherLabel!]);
    else onChange(value.filter((v) => v !== otherEntry));
  }
  function changeOtherText(text: string) {
    setOtherText(text);
    if (otherEntry !== undefined) onChange(value.map((v) => (v === otherEntry ? text.trim() || otherLabel! : v)));
  }

  return (
    <div className="flex flex-col gap-2">
      {knownOptions.map((opt) => (
        <CheckboxOption key={opt} label={opt} active={value.includes(opt)} onChange={(checked) => toggleKnown(opt, checked)} />
      ))}
      {hasOther && (
        <>
          <CheckboxOption label={otherLabel!} active={otherActive} onChange={toggleOther} />
          {otherActive && <OtherTextInput value={otherText} onChange={changeOtherText} />}
        </>
      )}
    </div>
  );
}
