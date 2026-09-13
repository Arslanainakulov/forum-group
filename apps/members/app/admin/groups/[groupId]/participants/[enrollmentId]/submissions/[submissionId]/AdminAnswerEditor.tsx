"use client";

// Inline admin correction for one weekly-report answer (server/admin/actions.ts's
// updateSubmissionAnswerAction). Same "toggle → inline form" shape as AdminGoalEditor.tsx and
// AdminEditParticipantForm.tsx — this app's established pattern for an admin's own direct-edit
// controls. Only rendered by the submission viewer page for formType === "weekly" and only for
// question types the server action itself will actually accept (EDITABLE_ANSWER_TYPES there) —
// every other type still falls through to the plain read-only display.

import { useState, useTransition } from "react";
import { updateSubmissionAnswerAction } from "../../../../../../../../server/admin/actions";
import { formatAnswerForDisplay } from "../../../../../../../../server/forms/displayAnswer";
import { inputClassCompact } from "../../../../../../../_components/ui/Input";
import { Button } from "../../../../../../../_components/ui/Button";

type MetricOption = { key: string; name: string; unit: string };

type Props = {
  submissionId: string;
  questionId: string;
  type: string;
  config: Record<string, unknown> | null;
  value: unknown;
  metricOptions: MetricOption[];
};

const EDITABLE_TYPES = new Set(["long_text", "scale", "single_choice", "dynamic_metric_inputs"]);

export function AdminAnswerEditor({ submissionId, questionId, type, config, value, metricOptions }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);
  const [draft, setDraft] = useState<unknown>(value);

  const editable = EDITABLE_TYPES.has(type);
  const display = formatAnswerForDisplay(value, type, config);

  if (!editable) return <p className="text-sand text-sm">{display}</p>;

  if (!open) {
    return (
      <div className="flex items-start justify-between gap-3">
        <p className="text-sand text-sm">{display}</p>
        <button
          type="button"
          onClick={() => {
            setDraft(value);
            setOpen(true);
          }}
          className="text-xs text-mute underline hover:text-sand transition-colors shrink-0"
        >
          Изменить
        </button>
      </div>
    );
  }

  function save() {
    setError(false);
    startTransition(async () => {
      const res = await updateSubmissionAnswerAction(submissionId, questionId, draft);
      if (res.ok) setOpen(false);
      else setError(true);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      {type === "long_text" && (
        <textarea
          className={`${inputClassCompact} w-full`}
          rows={3}
          defaultValue={typeof value === "string" ? value : ""}
          onChange={(e) => setDraft(e.target.value)}
        />
      )}

      {type === "scale" && (
        <input
          type="number"
          min={typeof config?.min === "number" ? config.min : undefined}
          max={typeof config?.max === "number" ? config.max : undefined}
          className={inputClassCompact}
          defaultValue={typeof value === "number" ? value : ""}
          onChange={(e) => setDraft(e.target.value === "" ? null : Number(e.target.value))}
        />
      )}

      {type === "single_choice" && (
        <SingleChoiceEditor
          options={Array.isArray(config?.options) ? (config.options as string[]) : []}
          otherOption={config?.otherOption === true}
          value={typeof value === "string" ? value : ""}
          onChange={setDraft}
        />
      )}

      {type === "dynamic_metric_inputs" && (
        <MetricsEditor metricOptions={metricOptions} value={(value as Record<string, string>) ?? {}} onChange={setDraft} />
      )}

      <div className="flex items-center gap-2">
        <Button type="button" variant="utility" size="xs" disabled={pending} onClick={save}>
          {pending ? "…" : "Сохранить"}
        </Button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-mute underline hover:text-sand transition-colors">
          Отмена
        </button>
      </div>
      {error && <p className="text-xs text-[#e0a08f]">Не удалось сохранить, попробуй ещё раз.</p>}
    </div>
  );
}

function SingleChoiceEditor({
  options,
  otherOption,
  value,
  onChange,
}: {
  options: string[];
  otherOption: boolean;
  value: string;
  onChange: (v: string) => void;
}) {
  const startsAsOther = otherOption && value !== "" && !options.includes(value);
  const [useOther, setUseOther] = useState(startsAsOther);

  return (
    <div className="flex flex-col gap-2">
      <select
        className={inputClassCompact}
        value={useOther ? "__other__" : value}
        onChange={(e) => {
          if (e.target.value === "__other__") {
            setUseOther(true);
            onChange("");
          } else {
            setUseOther(false);
            onChange(e.target.value);
          }
        }}
      >
        <option value="">—</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
        {otherOption && <option value="__other__">другое…</option>}
      </select>
      {useOther && (
        <input
          className={inputClassCompact}
          placeholder="Свой вариант"
          defaultValue={startsAsOther ? value : ""}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}

function MetricsEditor({
  metricOptions,
  value,
  onChange,
}: {
  metricOptions: MetricOption[];
  value: Record<string, string>;
  onChange: (v: Record<string, string>) => void;
}) {
  const [draft, setDraft] = useState<Record<string, string>>(value);

  if (metricOptions.length === 0) {
    return <p className="text-xs text-mute">Показатели не заданы в цели цикла.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {metricOptions.map((m) => (
        <div key={m.key}>
          <label className="block text-xs text-mute mb-1">
            {m.name}
            {m.unit ? ` (${m.unit})` : ""}
          </label>
          <input
            className={inputClassCompact}
            type="text"
            inputMode="decimal"
            defaultValue={draft[m.key] ?? ""}
            onChange={(e) => {
              const next = { ...draft, [m.key]: e.target.value };
              setDraft(next);
              onChange(next);
            }}
          />
        </div>
      ))}
    </div>
  );
}
