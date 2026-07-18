export type Mechanism =
  | "confluence"
  | "introjection"
  | "projection"
  | "retroflection"
  | "deflection";

export const mechanisms: Record<
  Mechanism,
  { title: string; headline: string; result: string }
> = {
  confluence: {
    title: "Слияние",
    headline: "Вы сохраняете связь ценой себя",
    result:
      "Вы тонко чувствуете других и умеете держать «мы» — сильная сторона в партнёрствах и команде. Но за это платите собой: своё мнение, злость, усталость растворяются, чтобы никого не задеть. Со временем копится тихое выгорание и ощущение, что вас «нет» в собственных отношениях. Точка роста — учиться отделять своё от чужого и оставаться в контакте, не исчезая. Ровно это тренируем 14 августа: как проявлять границу и не терять связь.",
  },
  introjection: {
    title: "Интроекция",
    headline: "Вы живёте по правилам, которые не выбирали",
    result:
      "У вас крепкий внутренний стержень из «надо», «должен», «правильно» — он держал вас и, возможно, ваш бизнес. Но часть этих правил вы проглотили когда-то целиком и с тех пор не проверяли, ваши ли они. Отсюда перегруз, перфекционизм и трудность сказать «мне так не подходит». Точка роста — «разжевать» чужие установки и оставить только рабочие. На событии — про то, как отличать свою позицию от вложенной.",
  },
  projection: {
    title: "Проекция",
    headline: "Вы видите в других то, что живёт в вас",
    result:
      "Вы быстро считываете мотивы и рано чувствуете угрозу — это помогает не наткнуться на подставу. Но тот же механизм подсовывает умысел и враждебность там, где их нет, и вы реагируете на свою картинку, а не на человека. Цена — лишние конфликты и недоверие в команде. Точка роста — возвращать себе то, что приписываете другим, и проверять реальность напрямую. Этим и займёмся 14 августа.",
  },
  retroflection: {
    title: "Ретрофлексия",
    headline: "Вы разворачиваете удар на себя",
    result:
      "Вы сдержанны и не сливаете эмоции на других — снаружи выглядит как самоконтроль. Но энергию, адресованную миру, вы направляете внутрь: глотаете злость, вините себя, тянете всё сами. Тело и сон платят первыми, а близкие не понимают, что внутри буря. Точка роста — выпускать импульс наружу в безопасной форме, а не в себя. На событии — как выдерживать и выражать напряжение, не разрушая ни себя, ни отношения.",
  },
  deflection: {
    title: "Дефлексия",
    headline: "Вы уводите разговор за миг до сути",
    result:
      "Вы умеете разрядить обстановку, пошутить, переключить — с вами легко, вы гасите острые углы. Но в важные моменты тот же навык уводит от прямого контакта: сложный разговор откладывается, чувства не называются, решения повисают. Цена — накопленные недоговорённости и ощущение поверхностности. Точка роста — оставаться в контакте, когда становится горячо. Ровно это и есть тема 14 августа.",
  },
};

// Приоритет при равенстве баллов: от самых «затратных для себя» к внешним.
export const tieBreak: Mechanism[] = [
  "retroflection",
  "confluence",
  "deflection",
  "introjection",
  "projection",
];

export type Option = { label: string; mechanism: Mechanism };

export const questions: { id: number; question: string; options: Option[] }[] = [
  {
    id: 1,
    question:
      "Партнёр на встрече продавливает решение, с которым вы внутренне не согласны.",
    options: [
      {
        label: "Соглашаюсь, чтобы не портить отношения — «ладно, как скажешь».",
        mechanism: "confluence",
      },
      {
        label: "Уступаю: «хороший партнёр должен быть гибким».",
        mechanism: "introjection",
      },
      {
        label: "Уверен, что он давит специально и что-то задумал.",
        mechanism: "projection",
      },
      {
        label: "Злюсь, но глотаю; потом ругаю себя, что смолчал.",
        mechanism: "retroflection",
      },
      {
        label: "Перевожу в шутку или откладываю разговор.",
        mechanism: "deflection",
      },
    ],
  },
  {
    id: 2,
    question: "Сотрудник сорвал важный дедлайн. Ваша первая реакция?",
    options: [
      {
        label: "Вхожу в его положение так, что забываю про свой ущерб.",
        mechanism: "confluence",
      },
      {
        label: "«Руководитель должен держать лицо» — подавляю реакцию.",
        mechanism: "introjection",
      },
      {
        label: "Чувствую, что он меня не уважает или делает назло.",
        mechanism: "projection",
      },
      {
        label: "Виню себя — «плохо проконтролировал».",
        mechanism: "retroflection",
      },
      {
        label: "Заваливаю задачами вместо прямого разговора.",
        mechanism: "deflection",
      },
    ],
  },
  {
    id: 3,
    question: "Нужно сказать «нет» на выгодное, но неподъёмное предложение.",
    options: [
      {
        label: "Не могу отказать — боюсь оборвать связь.",
        mechanism: "confluence",
      },
      {
        label: "Беру, потому что «возможности нельзя упускать».",
        mechanism: "introjection",
      },
      {
        label: "Думаю: откажу сейчас — мне откажут потом.",
        mechanism: "projection",
      },
      {
        label: "Отказываю, но долго корю себя.",
        mechanism: "retroflection",
      },
      {
        label: "Тяну и отвечаю уклончиво — «позже».",
        mechanism: "deflection",
      },
    ],
  },
  {
    id: 4,
    question: "На близкого человека накопилось раздражение.",
    options: [
      {
        label: "Подстраиваюсь под его настроение, своё отодвигаю.",
        mechanism: "confluence",
      },
      {
        label: "Запрещаю себе чувство — «нельзя злиться на близких».",
        mechanism: "introjection",
      },
      {
        label: "Мне кажется, что это он на меня злится.",
        mechanism: "projection",
      },
      {
        label: "Держу в себе — бьёт по сну, телу, работе.",
        mechanism: "retroflection",
      },
      {
        label: "Ухожу в работу, телефон или юмор.",
        mechanism: "deflection",
      },
    ],
  },
  {
    id: 5,
    question: "На вас публично и несправедливо наехали.",
    options: [
      {
        label: "Соглашаюсь с нападающим, лишь бы сгладить.",
        mechanism: "confluence",
      },
      {
        label: "Молчу по установке «нужно быть выше этого».",
        mechanism: "introjection",
      },
      {
        label: "Вижу врагов и умысел, которых может и не быть.",
        mechanism: "projection",
      },
      {
        label: "Сжимаюсь, потом переигрываю в голове ответ.",
        mechanism: "retroflection",
      },
      {
        label: "Отшучиваюсь, не отвечая по сути.",
        mechanism: "deflection",
      },
    ],
  },
  {
    id: 6,
    question: "Команда ждёт от вас решения в неопределённой ситуации.",
    options: [
      {
        label: "Подстраиваюсь под общее настроение, теряю позицию.",
        mechanism: "confluence",
      },
      {
        label: "Действую по «как должно быть», а не по ситуации.",
        mechanism: "introjection",
      },
      {
        label: "Приписываю команде сомнения во мне.",
        mechanism: "projection",
      },
      {
        label: "Беру всё на себя, перегружаюсь, не делегирую.",
        mechanism: "retroflection",
      },
      {
        label: "Ухожу в анализ и детали, оттягивая решение.",
        mechanism: "deflection",
      },
    ],
  },
  {
    id: 7,
    question: "Вам говорят искреннюю благодарность или комплимент.",
    options: [
      {
        label: "Сразу возвращаю фокус на другого.",
        mechanism: "confluence",
      },
      {
        label: "Обесцениваю — «нельзя зазнаваться».",
        mechanism: "introjection",
      },
      {
        label: "Подозреваю, что от меня чего-то хотят.",
        mechanism: "projection",
      },
      {
        label: "Становится неловко, глушу тепло внутри.",
        mechanism: "retroflection",
      },
      {
        label: "Отшучиваюсь и перевожу тему.",
        mechanism: "deflection",
      },
    ],
  },
];

export function scoreAnswers(picked: Mechanism[]): {
  primary: Mechanism;
  secondary: Mechanism | null;
} {
  const counts = {
    confluence: 0,
    introjection: 0,
    projection: 0,
    retroflection: 0,
    deflection: 0,
  } as Record<Mechanism, number>;
  for (const m of picked) counts[m] += 1;

  const ranked = (Object.keys(counts) as Mechanism[]).sort((a, b) => {
    if (counts[b] !== counts[a]) return counts[b] - counts[a];
    return tieBreak.indexOf(a) - tieBreak.indexOf(b);
  });

  const primary = ranked[0];
  const second = ranked[1];
  const secondary = counts[second] >= 3 ? second : null;
  return { primary, secondary };
}
