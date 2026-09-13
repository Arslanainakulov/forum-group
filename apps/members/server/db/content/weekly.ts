// Анкета 3 · Еженедельный отчёт — shortened/restructured per Arslan's boss's 2026-08-18
// redesign request. Filled before meetings 3-12, due 15:00 the day before the meeting.
//
// Dropped entirely vs. the previous version: the free-text "what_promised" (screen 1 now
// shows the actual structured commitments instead of asking the participant to retype them),
// self_satisfaction, week_main_result, goal_change_needed/goal_change_details, needs_deep_dive/
// deep_dive_reason (a deep-dive request is now just one of the multi-select options on
// group_request_type), week_insight, next_week_focus. Added: an absolute 0-100% goal-progress
// estimate with an auto-shown delta from last week (goal_progress_pct), a 5-zone business scan
// plus a single zone of attention (business_scan/attention_zone/attention_zone_reason).
//
// A few keys are reused unchanged from the previous version on purpose (what_did, what_not_did,
// weekly_progress, metric_values, week_blocker, blocker_attempts, group_request_sentence,
// energy_level, body_and_routine) — same question, same historical meaning, only wording/labels
// touched where the new spec asked for it, so a future comparison across the cutover still
// makes sense for whichever fields didn't change shape.
import type { QuestionSpec } from "./types";

export const weeklyQuestions: QuestionSpec[] = [
  {
    key: "participant",
    order: 1,
    type: "system_field",
    text: "Участник",
    required: true,
    config: { source: "profile" },
  },
  {
    key: "meeting_date",
    order: 2,
    type: "date",
    text: "Дата встречи",
    required: true,
    config: { source: "schedule", editable: false },
  },
  {
    key: "meeting_number",
    order: 3,
    type: "system_field",
    text: "Номер встречи цикла",
    required: true,
    config: { source: "schedule", range: [3, 12] },
  },
  {
    key: "main_cycle_goal",
    order: 4,
    type: "read_only_text",
    text: "Главная цель цикла",
    required: true,
    config: { source: "goals.latest_confirmed_version" },
  },

  // --- Что ты обещал сделать ---------------------------------------------------------------
  {
    key: "last_commitments",
    order: 5,
    type: "status_per_commitment",
    text: "Что ты обещал сделать",
    required: true,
    config: {
      source: "post_meeting.commitments",
      helpText: "По бизнесу и по жизни — с ожидаемым результатом. Отметь статус по каждому.",
      options: ["выполнено", "выполнено частично", "не выполнено"],
      groupByCategory: true,
    },
  },

  // --- Что получилось / не получилось ------------------------------------------------------
  {
    key: "what_did",
    order: 6,
    type: "long_text",
    text: "Какой фактический результат ты получил по обещанному?",
    required: true,
    config: { helpText: "Конкретно. Цифра, факт, принятое решение, завершённое действие." },
  },
  {
    key: "what_not_did",
    order: 7,
    type: "long_text",
    text: "Что не сделал или не довёл до результата?",
    required: true,
    config: {
      helpText: "Что реально помешало? Не оправдание, а причина: обстоятельство, решение, нехватка ресурса или повторяющийся способ действия.",
    },
  },

  // --- Блок: главная цель -------------------------------------------------------------------
  {
    key: "goal_progress_pct",
    order: 8,
    type: "scale",
    text: "На сколько процентов, по твоей оценке, главная цель сейчас достигнута?",
    required: true,
    config: {
      section: "Главная цель",
      min: 0,
      max: 100,
      unit: "%",
      helpText: "Оцени текущее положение относительно конечного результата, а не усилия за неделю.",
      showHistory: true,
      historySource: "self.previous_weekly.goal_progress_pct",
    },
  },
  {
    key: "weekly_progress",
    order: 9,
    type: "scale",
    text: "Насколько действия этой недели реально приблизили тебя к главной цели?",
    required: true,
    config: {
      min: 0,
      max: 10,
      minLabel: "неделя не приблизила к цели",
      maxLabel: "сделал максимум возможного для этой недели",
    },
  },
  {
    key: "metric_values",
    order: 10,
    type: "dynamic_metric_inputs",
    text: "Значения ведущих показателей за неделю",
    required: true,
    config: {
      source: "goals.metrics",
      helpText: "Рядом показаны название, план и прошлое значение. До 3 показателей максимум.",
      showTarget: true,
      showPreviousValue: true,
    },
  },

  // --- Блок: бизнес-скан ----------------------------------------------------------------------
  {
    key: "business_scan",
    order: 11,
    type: "zone_scan",
    text: "Где сейчас бизнес помогает, а где ограничивает",
    required: true,
    config: {
      section: "Бизнес-скан",
      helpText: "Оцени каждую зону: насколько сейчас она поддерживает или ограничивает движение к твоей главной цели?",
      min: 1,
      max: 10,
      minLabel: "серьёзно тормозит движение и требует срочного внимания",
      midLabel: "работает нестабильно / есть заметные ограничения",
      maxLabel: "работает устойчиво и поддерживает движение к цели",
      zones: [
        { key: "market_sales", name: "Рынок и продажи", description: "Маркетинг, поток лидов, продажи, конверсия, клиенты." },
        { key: "product_execution", name: "Продукт и исполнение", description: "Продукт, качество, операционка, процессы, выполнение обязательств." },
        { key: "team_management", name: "Команда и управление", description: "Люди, роли, ответственность, найм, управление." },
        { key: "finance_stability", name: "Финансы и устойчивость", description: "Выручка, прибыль, cash flow, обязательства, долги, риски." },
        { key: "strategy_owner_role", name: "Стратегия и роль собственника", description: "Фокус, приоритеты, ключевые решения, развитие бизнеса, загрузка собственника." },
      ],
    },
  },
  {
    key: "attention_zone",
    order: 12,
    type: "single_choice",
    text: "Какая одна зона сейчас сильнее всего ограничивает движение к цели и требует твоего внимания?",
    required: true,
    config: {
      options: ["Рынок и продажи", "Продукт и исполнение", "Команда и управление", "Финансы и устойчивость", "Стратегия и роль собственника"],
    },
  },
  {
    key: "attention_zone_reason",
    order: 13,
    type: "short_text",
    text: "Почему именно она?",
    required: true,
  },

  // --- Блок: запрос на встречу -----------------------------------------------------------------
  {
    key: "week_blocker",
    order: 14,
    type: "long_text",
    text: "Где именно ты сейчас застрял?",
    required: true,
    config: {
      section: "Запрос на встречу",
      helpText: "Одна точная формулировка: какое решение не принимается, действие не происходит или противоречие остаётся нерешённым.",
    },
  },
  {
    key: "blocker_attempts",
    order: 15,
    type: "short_text",
    text: "Что ты уже пробовал с этим делать?",
    required: true,
  },
  {
    key: "group_request_sentence",
    order: 16,
    type: "long_text",
    text: "С каким конкретным запросом ты приходишь на Совет директоров?",
    required: true,
    config: {
      helpText: "Не «хочу обсудить продажи», а конкретный вопрос, в котором тебе нужна помощь.",
    },
  },
  {
    key: "group_request_type",
    order: 17,
    type: "multi_choice",
    text: "Что сейчас наиболее полезно получить от группы?",
    required: true,
    config: {
      options: [
        "вопросы для прояснения",
        "опыт участников",
        "обратную связь",
        "контакты / ресурсы",
        "глубокий разбор",
        "просто проговорить и услышать себя",
        "другое",
      ],
      otherOption: true,
    },
  },

  // --- Блок: состояние (короткий, в самом конце) ------------------------------------------------
  {
    key: "energy_level",
    order: 18,
    type: "scale",
    text: "Какой у тебя сейчас уровень энергии и ресурса?",
    required: true,
    config: { section: "Состояние", min: 1, max: 10, minLabel: "истощён", maxLabel: "высокий ресурс" },
  },
  {
    key: "body_and_routine",
    order: 19,
    type: "long_text",
    text: "Есть ли сейчас что-то в теле, режиме или личной жизни, что заметно влияет на твоё состояние и способность действовать?",
    required: false,
    config: {
      helpText: "Сон, здоровье, спорт, питание, семья, отношения, восстановление. Только то, что действительно важно учитывать.",
      quickFillOption: "Ничего существенного",
    },
  },
];
