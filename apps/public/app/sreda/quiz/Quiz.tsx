"use client";

import { useMemo, useState } from "react";

const WA = "https://wa.me/77019796928";

// ==== Данные теста. Формулировки — черновик, финал за Танатом. ====
// Типы: kop = гнев-внутрь (Копящий), vzr = гнев-наружу (Взрывной),
//       izb = уход/дефлексия (Избегающий), opora = ассертивный (Опора).
type ProfileKey = "kop" | "vzr" | "izb" | "opora";
type Option = { t: ProfileKey; x: string };
type Question = { s: string; q: string; o: Option[] };

const QUESTIONS: Question[] = [
  {
    s: "Кафе или сервис",
    q: "Вам принесли не то и ответили грубо. Вы:",
    o: [
      { t: "kop", x: "Ничего не скажу — заберу испорченное настроение с собой" },
      { t: "vzr", x: "Резко поставлю на место, чтобы знали" },
      { t: "izb", x: "Отшучусь, сделаю вид, что всё ок — но осадок останется" },
      { t: "opora", x: "Спокойно скажу, что не так, и попрошу исправить" },
    ],
  },
  {
    s: "Близкий человек",
    q: "Близкий обесценил то, что для вас важно. Вы:",
    o: [
      { t: "kop", x: "Промолчу, но отдалюсь и затаю обиду" },
      { t: "vzr", x: "Резко отвечу — и разговор перейдёт в ссору" },
      { t: "izb", x: "Переведу тему, будто меня это не задело" },
      { t: "opora", x: "Скажу, что меня это задело, и чего мне не хватает" },
    ],
  },
  {
    s: "Работа",
    q: "Коллега присвоил вашу идею при всех. Вы:",
    o: [
      { t: "kop", x: "Смолчу, но буду прокручивать это неделю" },
      { t: "vzr", x: "Тут же при всех выскажу резко" },
      { t: "izb", x: "Промолчу и сведу к шутке" },
      { t: "opora", x: "Спокойно верну авторство: «это моё предложение»" },
    ],
  },
  {
    s: "Деньги",
    q: "Нужно назвать цену или попросить прибавку. Вы:",
    o: [
      { t: "kop", x: "Занижу, лишь бы не спорить — потом жалею" },
      { t: "vzr", x: "Если начнут торговаться — вспылю" },
      { t: "izb", x: "Уйду от разговора: «давайте потом»" },
      { t: "opora", x: "Назову свою цифру спокойно и обосную" },
    ],
  },
  {
    s: "Критика",
    q: "Вас критикуют несправедливо. Вы:",
    o: [
      { t: "kop", x: "Соглашусь внешне, а внутри будет грызть" },
      { t: "vzr", x: "Перейду в контратаку" },
      { t: "izb", x: "Кивну и постараюсь скорее закончить разговор" },
      { t: "opora", x: "Спрошу конкретику и отделю дело от эмоций" },
    ],
  },
  {
    s: "Просьба",
    q: "Просят об одолжении, которое вам неудобно. Вы:",
    o: [
      { t: "kop", x: "Соглашусь через силу и буду злиться на себя" },
      { t: "vzr", x: "Раздражённо откажу" },
      { t: "izb", x: "Пообещаю уклончиво и потом потяну время" },
      { t: "opora", x: "Спокойно откажу — без чувства вины" },
    ],
  },
  {
    s: "Соцсети",
    q: "В сети вас публично задели. Вы:",
    o: [
      { t: "kop", x: "Ничего не отвечу, но буду прокручивать в голове" },
      { t: "vzr", x: "Отвечу жёстко, чтобы неповадно было" },
      { t: "izb", x: "Сделаю вид, что не заметил" },
      { t: "opora", x: "Обозначу позицию или выйду — без оправданий" },
    ],
  },
  {
    s: "Конец дня",
    q: "К вечеру внутри копится злость. Обычно она:",
    o: [
      { t: "kop", x: "Остаётся во мне — потом тело и плохой сон" },
      { t: "vzr", x: "Выходит на тех, кто под руку" },
      { t: "izb", x: "Глушится сериалом, едой или телефоном" },
      { t: "opora", x: "Проговаривается вовремя, до взрыва" },
    ],
  },
];

const PROFILES: Record<ProfileKey, { name: string; lede: string; desc: string; todo: string }> = {
  kop: {
    name: "Копящий",
    lede: "Гнев-внутрь · подавление",
    desc: "Вы держите удар в себе. Со стороны — спокойный и удобный, внутри — накопленное давление. Подавленная злость уходит в тело, тревогу и самокритику, а иногда прорывается на самых близких. Ваша сила не потеряна — она просто заперта.",
    todo: "Научиться называть злость словами вовремя — пока она не превратилась в усталость и обиду. Ровно это мы и тренируем 14 августа.",
  },
  vzr: {
    name: "Взрывной",
    lede: "Гнев-наружу · разрядка",
    desc: "Ваша агрессия быстрая и заметная. Вы не терпите — вы реагируете, часто раньше, чем успеваете подумать. Плюс: вы отстаиваете себя. Минус: цена — отношения, репутация и чувство вины после.",
    todo: "Сохранить силу, но вернуть ей управление: бить по причине, а не по людям. На тренинге вы попробуете это в безопасной группе, а не в реальном конфликте с ценой.",
  },
  izb: {
    name: "Избегающий",
    lede: "Уход · дефлексия",
    desc: "Вы уводите напряжение в сторону — шуткой, сменой темы, «потом разберёмся». Конфликт как будто не случился, но и контакт тоже. Нерешённое копится и тихо забирает энергию и близость.",
    todo: "Научиться оставаться в сложном разговоре, а не выходить из него. 14 августа — про то, как выдерживать напряжение и не сбегать.",
  },
  opora: {
    name: "Опора",
    lede: "Ассертивность · зрелая агрессия",
    desc: "У вас уже есть здоровый доступ к агрессии: вы говорите прямо и держите границу без вины. Это редко и ценно. Но и у устойчивых есть ситуации, где сдают нервы.",
    todo: "Тренинг для вас — не «починка», а усиление: как опираться на эту силу в самых острых ситуациях. Приходите отточить то, что уже работает.",
  },
};

const ORDER: ProfileKey[] = ["kop", "vzr", "izb", "opora"];

function shuffle<T>(a: T[]): T[] {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function track(event: string, data?: Record<string, unknown>) {
  const w = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event, ...(data || {}) });
}

export function Quiz() {
  const [screen, setScreen] = useState<"intro" | "q" | "result">("intro");
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<(ProfileKey | undefined)[]>(
    () => new Array(QUESTIONS.length).fill(undefined)
  );

  // Порядок вариантов перемешиваем один раз на монтировании — стабильно при «назад».
  const shuffled = useMemo(() => QUESTIONS.map((Q) => shuffle(Q.o)), []);

  function start() {
    track("quiz_start");
    setIdx(0);
    setScreen("q");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function choose(t: ProfileKey) {
    const na = answers.slice();
    na[idx] = t;
    setAnswers(na);
    window.setTimeout(() => {
      if (idx + 1 >= QUESTIONS.length) {
        finish(na);
      } else {
        setIdx(idx + 1);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 180);
  }

  function back() {
    if (idx > 0) {
      setIdx(idx - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function finish(finalAnswers: (ProfileKey | undefined)[]) {
    const scores: Record<ProfileKey, number> = { kop: 0, vzr: 0, izb: 0, opora: 0 };
    finalAnswers.forEach((t) => {
      if (t) scores[t]++;
    });
    let win: ProfileKey = ORDER[0];
    ORDER.forEach((k) => {
      if (scores[k] > scores[win]) win = k;
    });
    track("quiz_complete", { profile: win });
    setResult({ win, scores });
    setScreen("result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const [result, setResult] = useState<{
    win: ProfileKey;
    scores: Record<ProfileKey, number>;
  } | null>(null);

  const Q = QUESTIONS[idx];
  const progress = screen === "result" ? 100 : (idx / QUESTIONS.length) * 100;

  return (
    <div className="app">
      <div className="top">
        <svg className="logo" viewBox="0 0 150 150" fill="none">
          <path d="M69 13 A62 62 0 0 0 69 137 Z" fill="#EFEBE2" />
          <path d="M81 13 A62 62 0 0 1 81 137" fill="none" stroke="#EFEBE2" strokeWidth="6" />
          <rect x="72" y="2" width="6" height="146" fill="#BC4B2B" />
        </svg>
        <span className="brand">SREDA</span>
        <a className="back" href="/sreda">
          ← к событию
        </a>
      </div>

      {/* INTRO */}
      {screen === "intro" && (
        <section className="center">
          <div className="kicker">Бесплатный тест · 2 минуты</div>
          <h1>Какая у вас агрессия?</h1>
          <p className="sub">
            Злость есть у всех. Вопрос — куда она уходит: в молчание, во взрыв, в уход от разговора
            или в силу, которая вас защищает.
          </p>
          <p className="sub">
            8 бытовых ситуаций. Отвечайте так, как реагируете на самом деле, а не как «правильно».
          </p>
          <div className="meta">Анонимно · Без правильных ответов · Это не диагноз, а зеркало</div>
          <button className="btn btn-primary start-btn" onClick={start}>
            Начать тест <span className="arw">→</span>
          </button>
        </section>
      )}

      {/* QUESTION */}
      {screen === "q" && (
        <section className="center">
          {idx > 0 && (
            <button className="qback" onClick={back}>
              ← Назад
            </button>
          )}
          <div className="progress">
            <div className="lbl">
              Вопрос {idx + 1} из {QUESTIONS.length}
            </div>
            <div className="bar">
              <i style={{ width: `${progress}%` }} />
            </div>
          </div>
          <div className="q-scenario">{Q.s}</div>
          <div className="q-title">{Q.q}</div>
          <div className="options">
            {shuffled[idx].map((opt, i) => (
              <button
                key={i}
                className={`opt${answers[idx] === opt.t ? " sel" : ""}`}
                onClick={() => choose(opt.t)}
              >
                {opt.x}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* RESULT */}
      {screen === "result" && result && (
        <section className="center">
          <div className="res-tag">Ваш профиль</div>
          <div className={`res-name ${result.win}`}>{PROFILES[result.win].name}</div>
          <div className="res-lede">{PROFILES[result.win].lede}</div>
          <div className="res-desc">{PROFILES[result.win].desc}</div>
          <div className="res-do">
            <div className="h">Что с этим делать</div>
            <p>{PROFILES[result.win].todo}</p>
          </div>
          <div className="res-cta">
            <a
              className="btn btn-primary"
              href={`${WA}?text=${encodeURIComponent(
                `Здравствуйте! Прошёл тест SREDA, мой профиль — «${PROFILES[result.win].name}». Хочу занять место на 14 августа.\n\n— Откуда: квиз (результат)`
              )}`}
              onClick={() => track("pay_click", { source: "quiz_result", profile: result.win })}
            >
              Занять место на 14 августа <span className="arw">→</span>
            </a>
            <a className="btn btn-ghost" href="/sreda">
              Вернуться к событию
            </a>
          </div>
          <div className="mix">
            {ORDER.map((k) => {
              const pct = Math.round((result.scores[k] / QUESTIONS.length) * 100);
              return (
                <div className={`row${k === result.win ? " top" : ""}`} key={k}>
                  <span>{PROFILES[k].name}</span>
                  <span className="track">
                    <i style={{ width: `${pct}%` }} />
                  </span>
                  <span>{pct}%</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
