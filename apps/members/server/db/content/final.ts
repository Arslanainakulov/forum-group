// Анкета 5 · Итоги цикла и NPS — real content from
// files from boss/05_Итоги_цикла_и_NPS.docx (see _converted/05_Итоги_цикла_и_NPS.md).
// Filled on the final meeting or within 48h after it. Out of the original P0 scope
// ("Do not implement ... the final-week questionnaire") — built 2026-08-05 on explicit request.
//
// Known, deliberate simplifications versus the source doc (documented, not silently dropped —
// matches this project's existing precedent for point_a's conditional-question handling):
// - No live prefill from earlier forms (F11's "last confirmed goal", F13/F15/F16/F17's "show
//   next to A12/A13/A14"). system_field/read_only_text questions elsewhere in this app have the
//   exact same gap already — this isn't a new limitation, just the same one carried here.
// - F41-43's "referral_repeater" is implemented as three separate `referral_contact` questions
//   (name/company-role/reason/consent/contact-only-if-consent), not a true add-another-row UI —
//   the source doc caps it at exactly 3 candidates anyway, so this loses nothing real.
import type { QuestionSpec } from "./types";

export const finalQuestions: QuestionSpec[] = [
  // 1. Мой путь за 12 недель
  { key: "final_participant", order: 1, type: "system_field", text: "Участник", required: true, config: { source: "profile", editable: false } },
  { key: "final_completion_date", order: 2, type: "system_field", text: "Дата завершения", required: true, config: { source: "meeting.scheduledAt", editable: false } },
  {
    key: "final_entry_request",
    order: 3,
    type: "long_text",
    text: "С каким главным запросом или состоянием ты заходил в форум-группу?",
    required: true,
    config: { helpText: "Бизнес, деньги, внутреннее состояние, семья, дисциплина, выбор или другой важный контекст.", maxLength: 700 },
  },
  {
    key: "final_what_changed",
    order: 4,
    type: "long_text",
    text: "Что реально изменилось за эти 12 недель?",
    required: true,
    config: { helpText: "В бизнесе, деньгах, решениях, состоянии, семье, теле, вере или мышлении.", maxLength: 900 },
  },
  {
    key: "final_top_results",
    order: 5,
    type: "long_text",
    text: "Какие 1–3 конкретных результата ты считаешь самыми важными?",
    required: true,
    config: { maxLength: 700 },
  },
  {
    key: "final_broken_promise",
    order: 6,
    type: "long_text",
    text: "Что ты обещал себе или группе, но не сделал? И если честно — почему?",
    required: false,
    config: { maxLength: 700 },
  },
  {
    key: "final_main_truth",
    order: 7,
    type: "long_text",
    text: "Какую главную правду о себе ты увидел за эти 12 недель?",
    required: true,
    config: { maxLength: 700 },
  },
  {
    key: "final_group_value",
    order: 8,
    type: "long_text",
    text: "Что дала тебе форум-группа, чего ты, скорее всего, не получил бы один?",
    required: true,
    config: { maxLength: 700 },
  },
  {
    key: "final_thanks",
    order: 9,
    type: "long_text",
    text: "Кому из группы и за что ты хочешь сказать спасибо?",
    required: false,
    config: { maxLength: 500 },
  },
  {
    key: "final_one_phrase",
    order: 10,
    type: "long_text",
    text: "Одной фразой: что для тебя были эти 12 недель?",
    required: true,
    config: { maxLength: 400 },
  },

  // 2. Цель и изменение точки А
  {
    key: "final_goal_summary",
    order: 11,
    type: "read_only_text",
    text: "Главная цель цикла",
    required: false,
    config: { source: "goals.text", hint: "Последняя подтверждённая формулировка цели цикла." },
  },
  {
    key: "final_goal_achievement",
    order: 12,
    type: "single_choice",
    text: "Степень достижения главной цели",
    required: true,
    config: {
      options: [
        "достигнута полностью",
        "достигнута в основном",
        "достигнута частично",
        "не достигнута",
        "цель существенно изменилась в ходе цикла",
      ],
    },
  },
  {
    key: "final_goal_final_value",
    order: 13,
    type: "number_or_money",
    text: "Финальное значение главного показателя",
    required: true,
    config: { helpText: "Рядом со стартовым и целевым значением из цели цикла." },
  },
  {
    key: "final_goal_proof",
    order: 14,
    type: "long_text",
    text: "Какой факт лучше всего подтверждает результат?",
    required: true,
    config: { helpText: "Цифра, документ, решение, новая система, сделка или другое проверяемое изменение.", maxLength: 700 },
  },
  {
    key: "final_business_satisfaction",
    order: 15,
    type: "scale",
    text: "Насколько ты удовлетворён состоянием бизнеса сейчас?",
    required: true,
    config: { min: 1, max: 10, helpText: "Рядом с ответом на этот же вопрос из Точки А." },
  },
  {
    key: "final_life_satisfaction",
    order: 16,
    type: "scale",
    text: "Насколько ты удовлетворён жизнью в целом сейчас?",
    required: true,
    config: { min: 1, max: 10 },
  },
  {
    key: "final_energy_level",
    order: 17,
    type: "scale",
    text: "Сколько у тебя энергии сейчас?",
    required: true,
    config: { min: 1, max: 10 },
  },
  {
    key: "final_cycle_value",
    order: 18,
    type: "scale",
    text: "Оцени общую ценность цикла для себя",
    required: true,
    config: { min: 1, max: 10, minLabel: "почти не было пользы", maxLabel: "очень высокая ценность" },
  },

  // 3. Контакт с группой и участниками
  {
    key: "final_safety",
    order: 19,
    type: "scale",
    text: "Насколько безопасно тебе было говорить честно?",
    required: true,
    config: { min: 1, max: 10, minLabel: "приходилось сильно закрываться", maxLabel: "мог быть максимально открытым" },
  },
  {
    key: "final_confidentiality_trust",
    order: 20,
    type: "scale",
    text: "Насколько ты доверял соблюдению конфиденциальности?",
    required: true,
    config: { min: 1, max: 10 },
  },
  {
    key: "final_peer_experience_value",
    order: 21,
    type: "scale",
    text: "Насколько полезным был опыт других участников?",
    required: true,
    config: { min: 1, max: 10 },
  },
  {
    key: "final_personal_experience_not_advice",
    order: 22,
    type: "scale",
    text: "Насколько группа говорила из личного опыта, а не давала непрошеные советы?",
    required: true,
    config: { min: 1, max: 10, minLabel: "часто советовали и оценивали", maxLabel: "принцип соблюдался" },
  },
  {
    key: "final_group_support",
    order: 23,
    type: "long_text",
    text: "Что в контакте с группой поддерживало тебя больше всего?",
    required: true,
    config: { maxLength: 600 },
  },
  {
    key: "final_group_friction",
    order: 24,
    type: "long_text",
    text: "Где ты закрывался, раздражался или чувствовал дистанцию?",
    required: false,
    config: { helpText: "Можно описать ситуацию без оценки конкретного человека.", maxLength: 600 },
  },
  {
    key: "final_group_suggestions",
    order: 25,
    type: "long_text",
    text: "Что участникам или группе важно делать иначе в следующем цикле?",
    required: false,
    config: { maxLength: 600 },
  },

  // 4. Формат работы
  {
    key: "final_structure_rhythm",
    order: 26,
    type: "scale",
    text: "Оцени структуру и ритм встреч",
    required: true,
    config: { min: 1, max: 10, helpText: "Круг отчётов, вопросы, обмен опытом, глубокие разборы и фиксация действий." },
  },
  {
    key: "final_meeting_length",
    order: 27,
    type: "single_choice",
    text: "Оцени длительность встреч",
    required: true,
    config: { options: ["слишком коротко", "оптимально", "слишком долго"] },
  },
  {
    key: "final_prep_value",
    order: 28,
    type: "scale",
    text: "Насколько полезны были анкеты и подготовка до встреч?",
    required: true,
    config: { min: 1, max: 10 },
  },
  {
    key: "final_keep_in_format",
    order: 29,
    type: "long_text",
    text: "Что в формате точно стоит сохранить?",
    required: true,
    config: { maxLength: 600 },
  },
  {
    key: "final_remove_or_change",
    order: 30,
    type: "long_text",
    text: "Что убрать, сократить или изменить?",
    required: false,
    config: { maxLength: 600 },
  },

  // 5. Контакт с ведущим
  {
    key: "final_facilitator_helpfulness",
    order: 31,
    type: "scale",
    text: "Насколько работа ведущего помогала тебе двигаться?",
    required: true,
    config: { min: 1, max: 10, helpText: "Учитывай вопросы, структуру, безопасность, нейтральность и управление групповой динамикой." },
  },
  {
    key: "final_facilitator_best",
    order: 32,
    type: "long_text",
    text: "Что в работе Арслана помогло тебе больше всего?",
    required: true,
    config: { maxLength: 600 },
  },
  {
    key: "final_facilitator_improve",
    order: 33,
    type: "long_text",
    text: "Что Арслану стоит делать иначе?",
    required: false,
    config: { helpText: "Конкретный эпизод или наблюдаемое поведение полезнее общей оценки.", maxLength: 600 },
  },
  {
    key: "final_boundaries_violated",
    order: 34,
    type: "single_choice",
    text: "Был ли момент, когда твои границы были нарушены или ты почувствовал себя небезопасно?",
    required: true,
    config: { options: ["нет", "да", "не уверен"], visibility: "facilitator_only" },
  },
  {
    key: "final_boundaries_detail",
    order: 35,
    type: "long_text",
    text: "Что произошло и что было бы важно сделать иначе?",
    required: false,
    config: {
      showIf: "final_boundaries_violated in [да, не уверен]",
      visibility: "facilitator_only",
      helpText: "Помечается ведущему как требующее личного контакта.",
      maxLength: 700,
    },
  },

  // 6. NPS и следующий цикл
  {
    key: "final_nps_score",
    order: 36,
    type: "scale",
    text: "Насколько вероятно, что ты порекомендуешь форум-группу Арслана близкому другу или знакомому предпринимателю?",
    required: true,
    config: { min: 0, max: 10, minLabel: "точно не порекомендую", maxLabel: "точно порекомендую" },
  },
  {
    key: "final_nps_reason",
    order: 37,
    type: "long_text",
    text: "Почему ты поставил именно такую оценку?",
    required: true,
    config: { maxLength: 500 },
  },
  {
    key: "final_nps_improve",
    order: 38,
    type: "long_text",
    text: "Что должно измениться, чтобы оценка стала выше?",
    required: false,
    config: { showIf: "final_nps_score <= 8", maxLength: 500 },
  },
  {
    key: "final_next_cycle_plan",
    order: 39,
    type: "single_choice",
    text: "Как ты планируешь поступить со следующим циклом?",
    required: true,
    config: {
      options: [
        "продолжу в следующем цикле",
        "пропущу один цикл и хочу вернуться позже",
        "не хочу продолжать",
        "пока не решил — хочу обсудить",
      ],
    },
  },
  {
    key: "final_next_cycle_reason",
    order: 40,
    type: "long_text",
    text: "Что повлияло на это решение?",
    required: true,
    config: { maxLength: 500 },
  },
  {
    key: "final_next_cycle_request",
    order: 41,
    type: "long_text",
    text: "С каким главным запросом ты вошёл бы в следующий цикл?",
    required: false,
    config: {
      showIf: "final_next_cycle_plan in [продолжу в следующем цикле, пропущу один цикл и хочу вернуться позже, пока не решил — хочу обсудить]",
      maxLength: 500,
    },
  },
  {
    key: "final_feedback_call_ok",
    order: 42,
    type: "single_choice",
    text: "Можно ли связаться с тобой для короткого разговора об обратной связи?",
    required: true,
    config: { options: ["да", "нет"] },
  },

  // 7. Кому ещё это может быть полезно
  {
    key: "final_referral_1",
    order: 43,
    type: "referral_contact",
    text: "Кандидат 1",
    required: false,
    config: { helpText: "Пока можно указать только имя. Контакт — только при согласии владельца." },
  },
  {
    key: "final_referral_2",
    order: 44,
    type: "referral_contact",
    text: "Кандидат 2",
    required: false,
    config: {},
  },
  {
    key: "final_referral_3",
    order: 45,
    type: "referral_contact",
    text: "Кандидат 3",
    required: false,
    config: {},
  },
  {
    key: "final_quote_consent",
    order: 46,
    type: "single_choice",
    text: "Разрешаешь ли использовать короткую цитату из твоей обратной связи?",
    required: true,
    // Comma-free option values on purpose — config.showIf's "in [...]" list is comma-split, so an
    // option value containing a literal comma (as the source doc's "да, с именем и компанией"
    // does) would silently break that parse. Meaning preserved, punctuation adjusted.
    config: { options: ["да — с именем и компанией", "да — анонимно", "нет"] },
  },
  {
    key: "final_quote_text",
    order: 47,
    type: "long_text",
    text: "Какую мысль можно использовать как отзыв?",
    required: false,
    config: {
      showIf: "final_quote_consent in [да — с именем и компанией, да — анонимно]",
      helpText: "Финальное использование только после отдельного подтверждения текста.",
      maxLength: 400,
    },
  },
  {
    key: "final_anything_else",
    order: 48,
    type: "long_text",
    text: "Что ещё важно сказать по итогам цикла?",
    required: false,
    config: { maxLength: 700 },
  },
];
