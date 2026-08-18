// Client-safe question definitions for the anonymous cycle-redesign survey — no imports
// from server/db or anywhere else server-only, since this is imported directly by the
// public quiz's client component as well as by the admin summary page (server/feedback/
// summarize.ts). Mirrors the split already established by app/cycle/forms/[assignmentId]/
// types.ts for the same reason.
//
// Source: вопросы.md (20 numbered questions, verbatim) plus two new questions added on
// 2026-08-18 — composition_changes and additional_formats. Placement of the two new ones
// was a judgment call, not dictated by the source doc:
//   - composition_changes reads as a facet of "what does the next cycle look like" (who's
//     in the room), so it sits at the end of the ФОРМАТ НОВОГО ЦИКЛА block (after the
//     existing meeting-logistics/depth-of-work questions, as new question 13).
//   - additional_formats is a concrete, checklist version of the open "what should be
//     added" question, so it sits right after that open question in the ЧТО НУЖНО
//     ИЗМЕНИТЬ block (as new question 16), before the facilitator-feedback question.
// Everything else keeps вопросы.md's own order. 20 original + 2 new = 22.
//
// Compound items in the source doc (a primary question with one embedded follow-up, e.g.
// "4. ... / Если получил что-то неожиданно ценное, что именно?") are kept as ONE step
// here with a `followUp` field, not split into two steps — that's what keeps the total at
// 22 rather than 26, matching the doc's own numbering.
//
// single_choice/multi_choice cardinality (capped "до 3", uncapped "можно несколько", or
// plain list) follows exactly what вопросы.md states for each question; where the source
// gives no explicit instruction (Q5, Q18 in the original numbering — now expected_not_received
// and value_barrier), it's treated as single_choice (the one dominant answer) rather than
// guessed as multi, since every question the source doc DOES intend as multi says so
// explicitly ("Выбери до N" / "Можно выбрать несколько").

export type FeedbackQuestionType = "single_choice" | "multi_choice" | "scale" | "short_text";

export type FeedbackFollowUp = {
  key: string;
  text: string;
  type: "short_text" | "single_choice";
  options?: string[];
};

export type FeedbackQuestion = {
  key: string;
  /** Shown as a small section label above the question when it starts a new block. */
  section?: string;
  text: string;
  helpText?: string;
  type: FeedbackQuestionType;
  options?: string[];
  /** multi_choice only — caps how many can be selected at once ("Выбери до 3"). Omitted = unlimited. */
  maxSelect?: number;
  /** Adds a "Другое" option with a free-text field. */
  allowOther?: boolean;
  min?: number;
  max?: number;
  minLabel?: string;
  maxLabel?: string;
  followUp?: FeedbackFollowUp;
};

export const FORM_VERSION = "2026-08-cycle-redesign-v1";

export const FEEDBACK_QUESTIONS: FeedbackQuestion[] = [
  {
    key: "why_joined",
    text: "Почему ты изначально решил пойти в форум-группу?",
    helpText: "Выбери до 3 самых значимых вариантов.",
    type: "multi_choice",
    maxSelect: 3,
    allowOther: true,
    options: [
      "Был конкретный бизнес-запрос или проблема",
      "Хотел быстрее прийти к своей цели",
      "Нужен был взгляд других предпринимателей",
      "Нужна была среда, которая держит в фокусе и ответственности",
      "Хотел сильное предпринимательское окружение",
      "Хотел больше ясности в своих решениях",
      "Был интерес к психологии и пониманию себя",
      "Доверял Арслану и решил попробовать",
      "Меня пригласил / рекомендовал знакомый",
      "Было интересно попробовать новый формат",
    ],
  },
  {
    key: "decision_factors",
    text: "На что ты в первую очередь обращал внимание, принимая решение вступить?",
    helpText: "Выбери до 3 самых значимых вариантов.",
    type: "multi_choice",
    maxSelect: 3,
    allowOther: true,
    options: [
      "Бизнес-опыт Арслана",
      "Компетенции Арслана в психологии / гештальте",
      "Состав участников группы",
      "Подходил по моему этапу в жизни",
      "Уровень предпринимателей внутри с критерием действующие и от 30 лет",
      "Закрытость и конфиденциальность",
      "Работа с конкретными целями",
      "Групповая динамика",
      "Возможность получать честную обратную связь",
      "Методология и структура процесса",
      "Отзывы участников",
    ],
  },
  {
    key: "most_valuable_after",
    text: "Что оказалось самым ценным уже ПОСЛЕ входа в группу?",
    helpText: "Выбери до 3 самых значимых вариантов.",
    type: "multi_choice",
    maxSelect: 3,
    allowOther: true,
    options: [
      "Движение к конкретным целям",
      "Ответственность перед группой",
      "Взгляд других предпринимателей",
      "Честная обратная связь и конфронтация",
      "Возможность увидеть свои слепые зоны",
      "Психологическая глубина",
      "Поддержка группы",
      "Состав участников",
      "Регулярность встреч",
      "Начал быстрее принимать решения",
      "Лучше понял свои реакции и ограничения",
      "Стал лучше выдерживать сложные ситуации",
    ],
  },
  {
    key: "reality_vs_expectations",
    text: "Как реальность форум-группы соотнеслась с твоими ожиданиями до старта?",
    type: "single_choice",
    options: [
      "Получил примерно то, что ожидал",
      "Получил больше, чем ожидал",
      "Ожидал одного, но получил другое, и это оказалось равнозначно",
      "Часть ожиданий оправдалась, часть нет",
      "Получил меньше, чем ожидал",
      "До старта вообще плохо понимал, чего ожидать",
    ],
    followUp: {
      key: "reality_vs_expectations_unexpected_value",
      text: "Если получил что-то неожиданно ценное, что именно?",
      type: "short_text",
    },
  },
  {
    key: "expected_not_received",
    text: "Что ты ожидал получить, но пока НЕ получил в достаточной степени?",
    type: "single_choice",
    allowOther: true,
    options: [
      "Более сильные бизнес-результаты",
      "Больше конкретных решений",
      "Больше внимания моему запросу",
      "Более глубокую работу со мной",
      "Больше обратной связи участников",
      "Больше структуры процесса",
      "Более строгий контроль обязательств",
      "Больше психологической глубины",
      "Более сильный состав участников",
      "В целом получил всё, что ожидал",
    ],
  },
  {
    key: "clarity_before",
    text: "Насколько тебе было понятно ДО вступления, что такое форум-группа и что там будет происходить?",
    type: "scale",
    min: 1,
    max: 10,
    minLabel: "практически не понимал",
    maxLabel: "полностью понимал формат и процесс",
  },
  {
    key: "clarity_now",
    text: "Насколько тебе СЕЙЧАС понятно, как работает форум-группа и за счёт чего она должна помогать достигать результата?",
    type: "scale",
    min: 1,
    max: 10,
    minLabel: "всё ещё не понимаю механику",
    maxLabel: "полностью понимаю",
    followUp: {
      key: "clarity_now_unclear",
      text: "Что в процессе до сих пор остаётся непонятным?",
      type: "short_text",
    },
  },
  {
    key: "meeting_time",
    section: "Формат нового цикла",
    text: "Какое время встречи для тебя оптимальнее?",
    type: "single_choice",
    allowOther: true,
    options: ["16:00–21:00", "17:00–22:00", "Текущий формат меня устраивает"],
  },
  {
    key: "meeting_frequency",
    text: "Какая частота встреч кажется тебе наиболее эффективной?",
    type: "single_choice",
    allowOther: true,
    options: ["Каждую неделю", "Раз в две недели"],
    followUp: {
      key: "meeting_frequency_why",
      text: "Почему? Что этот ритм даёт или, наоборот, забирает?",
      type: "short_text",
    },
  },
  {
    key: "cycle_horizon",
    text: "Какой горизонт участия кажется тебе оптимальным для достижения значимых результатов?",
    type: "single_choice",
    allowOther: true,
    options: ["3 месяца", "6 месяцев", "9 месяцев"],
  },
  {
    key: "depth_importance",
    text: "Насколько для тебя важно, чтобы на каждой встрече обязательно глубоко прозвучал КАЖДЫЙ участник?",
    type: "scale",
    min: 1,
    max: 10,
    minLabel: "совершенно не обязательно",
    maxLabel: "критически важно",
  },
  {
    key: "depth_work_style",
    text: "Какой вариант работы был бы для тебя ценнее?",
    type: "single_choice",
    allowOther: true,
    options: [
      "Каждый участник получает примерно одинаковое время",
      "Не обязательно разбирать каждого, но отдельные запросы разбираются значительно глубже",
      "Коротко звучат все + несколько участников получают глубокую работу",
      "Зависит от конкретной встречи",
    ],
    followUp: {
      key: "depth_work_style_selection",
      text: "Если глубоко работают не все, как правильнее выбирать участников?",
      type: "single_choice",
      options: [
        "По очереди",
        "По актуальности запроса",
        "По критичности ситуации относительно цели",
        "Человек сам заявляет потребность",
        "Ведущий определяет",
        "Комбинация этих вариантов",
      ],
    },
  },
  {
    key: "composition_changes",
    text: "Какие изменения и новшества в составе и правилах форум-группы для тебя допустимы?",
    helpText: "Отметь все варианты, с которыми ты согласен.",
    type: "multi_choice",
    allowOther: true,
    options: [
      "Смешанный состав: мужчины и женщины",
      "Участники младше 30 лет",
      "Участники 25–30 лет при достаточной зрелости и предпринимательском опыте",
      "Участники 20–25 лет, если у них есть реальный бизнес и результаты",
      "Более широкий разброс по масштабу бизнеса участников",
      "Участники из пересекающихся сфер бизнеса",
      "Участники из одной сферы, если они не прямые конкуренты",
      "Новый участник может зайти в группу в первые 1–2 недели цикла",
      "Потенциальный участник может один раз прийти как гость и посмотреть формат",
      "Гость может присутствовать только при согласии всей группы",
      "Гость может присутствовать только без участия в глубоких личных разборах",
      "Состав группы может частично обновляться между циклами",
      "В группе могут быть участники с разным уровнем предпринимательского опыта, если совпадают зрелость и ценности",
      "Для меня важнее качество конкретного человека, чем возраст, пол или масштаб бизнеса",
      "Я бы предпочёл сохранить текущие ограничения: мужской состав, зрелые предприниматели, закрытая группа без гостей",
    ],
  },
  {
    key: "whats_redundant",
    section: "Что нужно изменить",
    text: "Что на встречах сегодня кажется тебе лишним, затянутым или малоэффективным?",
    helpText: "Напиши максимально прямо.",
    type: "short_text",
  },
  {
    key: "whats_needed",
    text: "Что нужно изменить или добавить, чтобы форум-группа сильнее помогала тебе достигать твоей главной цели?",
    type: "short_text",
  },
  {
    key: "additional_formats",
    text: "Какие дополнительные форматы и мероприятия вокруг форум-группы были бы тебе реально интересны и ценны?",
    helpText: "Можно выбрать несколько вариантов.",
    type: "multi_choice",
    allowOther: true,
    options: [
      "2-дневный выезд по постановке целей и стратегии на год",
      "Закрытый мастермайнд участников всех форум-групп",
      "Общая встреча / знакомство участников разных форум-групп",
      "Бизнес-разборы участников",
      "Мастер-классы и воркшопы по маркетингу, продажам, финансам, найму, управлению, стратегии",
      "Встречи с сильными предпринимателями и приглашёнными экспертами",
      "Бизнес-визиты на предприятия участников",
      "Практикумы по психологии предпринимателя, агрессии, границам, переговорам",
      "Спортивные и неформальные встречи",
      "Совместные поездки / ретриты",
      "Ничего дополнительного не нужно, достаточно самой форум-группы",
    ],
  },
  {
    key: "facilitator_feedback",
    text: "Чего тебе не хватает от Арслана как от ведущего?",
    helpText: "Выбери до 3 самых значимых вариантов.",
    type: "multi_choice",
    maxSelect: 3,
    allowOther: true,
    options: [
      "Больше конфронтации и прямоты",
      "Больше контроля обязательств участников",
      "Больше контроля соблюдения правил (тайминга)",
      "Больше структуры",
      "Больше бизнес-взгляда",
      "Больше психологической глубины",
      "Больше индивидуального внимания",
      "Больше свободы группе и меньше вмешательства ведущего",
      "Меня устраивает текущая работа",
    ],
    followUp: {
      key: "facilitator_too_much",
      text: "И наоборот: где Арслана как ведущего сейчас слишком много?",
      type: "short_text",
    },
  },
  {
    key: "outsider_questions",
    section: "Как форум-группу видят со стороны",
    text: "Когда другие узнают, что ты участвуешь в форум-группе Арслана, что они чаще всего спрашивают?",
    helpText: "Можно выбрать несколько.",
    type: "multi_choice",
    allowOther: true,
    options: [
      "А что вы там вообще делаете?",
      "Это типа мастермайнда?",
      "Это бизнес-клуб?",
      "Это групповая терапия?",
      "Арслан вам советы даёт?",
      "Что ты конкретно получил?",
      "Какие там участники?",
      "Сколько стоит?",
      "Почему встречи такие долгие?",
      "Не стрёмно рассказывать личное другим?",
      "Насколько это конфиденциально?",
      "Как туда попасть?",
      "Это реально помогает бизнесу?",
    ],
  },
  {
    key: "own_explanation",
    text: "Как ты САМ обычно объясняешь человеку, что такое форум-группа?",
    helpText: "Напиши своими словами. Не нужно красиво формулировать.",
    type: "short_text",
  },
  {
    key: "value_barrier",
    text: "Что сильнее всего мешает новому человеку понять ценность форум-группы ДО того, как он сам в неё попадёт?",
    type: "single_choice",
    allowOther: true,
    options: [
      "Непонятно, что происходит на встречах",
      "Непонятен конкретный результат",
      "Само название «форум-группа» ничего не объясняет",
      "Непонятно отличие от мастермайнда",
      "Непонятно отличие от бизнес-клуба",
      "Психологическая часть может отпугивать",
      "Ценность групповой динамики невозможно понять без личного опыта",
      "Непонятно, за что человек платит",
      "Формат кажется слишком времязатратным",
      "В целом всё понятно",
    ],
  },
  {
    key: "reasons_to_leave",
    text: "Представь, что ты решил НЕ идти в следующий цикл. Какая была бы наиболее вероятная причина?",
    helpText: "Выбери до 3 самых значимых вариантов.",
    type: "multi_choice",
    maxSelect: 3,
    allowOther: true,
    options: [
      "Не увидел достаточного результата",
      "Цена",
      "Слишком много времени занимает",
      "Устал от еженедельного формата",
      "Хочется сделать паузу",
      "Не устраивает состав",
      "Недостаточно глубины",
      "Слишком много психологии / рефлексии",
      "Недостаточно бизнес-фокуса",
      "Личные обстоятельства",
    ],
  },
  {
    key: "one_change",
    text: "Если бы ты мог изменить в форум-группе только ОДНУ вещь, что бы ты изменил?",
    helpText: "Последний вопрос.",
    type: "short_text",
  },
];
