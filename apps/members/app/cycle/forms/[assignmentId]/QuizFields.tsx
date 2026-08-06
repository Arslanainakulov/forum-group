"use client";

import type { ClientFormQuestion, CommitmentOption, MetricOption } from "./types";

const inputClass =
  "w-full px-4 py-3 rounded-lg bg-ink border border-line text-paper text-base " +
  "transition-colors focus:outline-none focus:border-brass focus:ring-1 focus:ring-brass/40";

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

    case "long_text":
      return (
        <textarea
          className={inputClass}
          rows={5}
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );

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
      const current = typeof value === "number" ? value : min;
      return (
        <div className="px-1 py-2">
          <div className="flex justify-center mb-3">
            <span className="font-serif text-3xl text-brass tabular-nums">{current}</span>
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
        </div>
      );
    }

    case "single_choice": {
      const options = Array.isArray(config.options) ? (config.options as string[]) : [];
      return (
        <div className="flex flex-col gap-2">
          {options.map((opt) => {
            const active = value === opt;
            return (
              <label
                key={opt}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-sm cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-brass focus-within:ring-offset-2 focus-within:ring-offset-ink ${
                  active ? "border-brass bg-brass/10 text-paper" : "border-line bg-ink text-sand hover:border-sand"
                }`}
              >
                <span
                  className={`flex-none w-4 h-4 rounded-full border flex items-center justify-center ${
                    active ? "border-brass" : "border-mute"
                  }`}
                >
                  {active && <span className="w-2 h-2 rounded-full bg-brass" />}
                </span>
                <input
                  type="radio"
                  name={question.id}
                  checked={active}
                  onChange={() => onChange(opt)}
                  className="sr-only"
                />
                {opt}
              </label>
            );
          })}
        </div>
      );
    }

    case "multi_choice": {
      const options = Array.isArray(config.options) ? (config.options as string[]) : [];
      const selected = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div className="flex flex-col gap-2">
          {options.map((opt) => {
            const active = selected.includes(opt);
            return (
              <label
                key={opt}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-sm cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-brass focus-within:ring-offset-2 focus-within:ring-offset-ink ${
                  active ? "border-brass bg-brass/10 text-paper" : "border-line bg-ink text-sand hover:border-sand"
                }`}
              >
                <span
                  className={`flex-none w-4 h-4 rounded border flex items-center justify-center ${
                    active ? "border-brass bg-brass" : "border-mute"
                  }`}
                >
                  {active && (
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M1.5 5L4 7.5L8.5 2" stroke="#14110D" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) =>
                    onChange(e.target.checked ? [...selected, opt] : selected.filter((o) => o !== opt))
                  }
                  className="sr-only"
                />
                {opt}
              </label>
            );
          })}
        </div>
      );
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
        return <p className="text-sand text-sm">Нет открытых обязательств с прошлой встречи.</p>;
      }
      return (
        <div className="flex flex-col gap-4">
          {commitmentOptions.map((c) => (
            <div key={c.id}>
              <p className="text-sand text-sm mb-1">{c.action}</p>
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
          ))}
        </div>
      );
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
          {metricOptions.map((m) => (
            <div key={m.key}>
              <p className="text-sand text-sm mb-1">{m.name}{m.unit ? ` (${m.unit})` : ""}</p>
              <input
                className={inputClass}
                type="text"
                inputMode="decimal"
                value={v[m.key] ?? ""}
                onChange={(e) => onChange({ ...v, [m.key]: e.target.value })}
              />
            </div>
          ))}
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
