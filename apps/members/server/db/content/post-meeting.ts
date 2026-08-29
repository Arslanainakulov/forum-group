// Анкета 4 · «Что беру в работу до следующей встречи» — replaces the original 13-question
// "Итог разбора и план действий" per Arslan's boss's 2026-08-18 redesign request. Filled live
// during the meeting (facilitator/participant together), right after the personal debrief.
//
// Deliberately down to exactly one business commitment and one life/personal commitment —
// each a plain action + a plain, checkable result — instead of the old "up to 3 flexible
// action_commitment entries with due date + verifiable result each". submitFormAction's
// commitment-projection reads these four keys and creates exactly two `commitments` rows,
// tagged category: 'business' | 'personal' (see server/db/schema.ts) — that tag is what lets
// the new weekly report show "По бизнесу" / "По жизни" as two separate, always-present
// groups instead of an arbitrary list.
import type { QuestionSpec } from "./types";

export const postMeetingQuestions: QuestionSpec[] = [
  {
    key: "participant",
    order: 1,
    type: "system_field",
    text: "Участник",
    required: true,
    config: { source: "profile" },
  },
  {
    key: "meeting_ref",
    order: 2,
    type: "system_field",
    text: "Дата и номер встречи",
    required: true,
    config: { source: "schedule" },
  },
  {
    key: "business_action",
    order: 3,
    type: "short_text",
    text: "Что конкретно ты берёшь в работу по своей главной бизнес-цели?",
    required: true,
    config: {
      helpText:
        "Действия, которые реально влияют на движение к цели. Не «подумать», «разобраться», «попробовать», а конкретный шаг.",
      example: "Провести 5 встреч / провести собеседования на РОПа / согласовать бюджет / закрыть сделку / получить коммерческое предложение.",
      mapsTo: "commitment.business.action",
    },
  },
  {
    key: "business_result",
    order: 4,
    type: "short_text",
    text: "Какой конкретный результат должен быть получен благодаря этим действиям?",
    required: true,
    config: {
      helpText: "Сформулируй так, чтобы на следующей встрече можно было однозначно ответить: получилось или нет.",
      example: "2 заключённых договора / новый РОП в компании / отчёт ОПиУ.",
      mapsTo: "commitment.business.result",
    },
  },
  {
    key: "personal_action",
    order: 5,
    type: "short_text",
    text: "Что одно важное ты берёшь в работу вне бизнеса?",
    required: true,
    config: {
      helpText: "Семья, здоровье, спорт, режим, отношения, восстановление или другая важная сфера.",
      mapsTo: "commitment.personal.action",
    },
  },
  {
    key: "personal_result",
    order: 6,
    type: "short_text",
    text: "Какой результат ты хочешь получить в этой сфере до следующей встречи?",
    required: true,
    config: {
      helpText: "Конкретный факт или изменение, а не общее намерение.",
      mapsTo: "commitment.personal.result",
    },
  },
];
