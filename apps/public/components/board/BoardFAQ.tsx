"use client";

import { useState } from "react";
import { trackBoardEvent } from "./analytics";

const QA = [
  {
    q: "Почему мне недостаточно бизнес-клуба?",
    a: "Клуб даёт связи и среду. Совет даёт работу над конкретной задачей постоянным составом: те же люди неделя за неделей знают твой контекст и держат ответственность. Ценность здесь не в количестве знакомств, а в глубине разбора.",
  },
  {
    q: "Зачем обсуждать бизнес с предпринимателями из других отраслей?",
    a: "Ограничение роста почти никогда не отраслевое. Финансы, партнёрства, найм, масштабирование, переговоры устроены похоже везде. Взгляд из другой сферы чаще видит то, что внутри отрасли считается «нормой» и потому не подвергается сомнению.",
  },
  {
    q: "Что если участники окажутся слабее меня?",
    a: "Состав собирается под уровень и совместимость. Мы не обещаем эксперта по каждой функции в каждой группе. В кругу — разный предпринимательский опыт и сильные стороны, которые дополняют друг друга.",
  },
  {
    q: "Что если я не хочу раскрывать цифры?",
    a: "Глубина раскрытия — твой выбор. Но чем точнее запрос, тем сильнее обратная связь. Всё сказанное защищено NDA и остаётся внутри Совета.",
  },
  {
    q: "Как обеспечивается конфиденциальность?",
    a: "NDA и жёсткое правило: всё, что прозвучало в кругу, остаётся в кругу. Без этого честная работа невозможна, поэтому это первое условие участия.",
  },
  {
    q: "Сколько стоит участие?",
    a: "Участие платное, стоимость обсуждается на личном разговоре. Место нельзя купить: оплата — после отбора, не вместо него.",
  },
];

export function BoardFAQ() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="py-20 md:py-28 border-t border-line/50">
      <div className="mx-auto max-w-[1240px] px-6 md:px-12">
        <div className="max-w-2xl">
          <div className="font-mono text-caption tracking-caption uppercase text-brass">Сомнения</div>
          <h2 className="mt-10 font-serif text-[44px] md:text-[80px] leading-[0.95] tracking-[-0.01em]">
            Честные <span className="italic text-brass">вопросы.</span>
          </h2>
        </div>

        <div className="mt-12 max-w-3xl">
          {QA.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className="border-t border-line first:border-t-0">
                <button
                  onClick={() => { setOpen(isOpen ? null : i); if (!isOpen) trackBoardEvent("faq_open", { question: item.q }); }}
                  aria-expanded={isOpen}
                  className="w-full flex items-start justify-between gap-8 py-5 md:py-7 text-left group"
                >
                  <span
                    className={`font-serif text-[22px] md:text-[26px] leading-snug transition-colors ${
                      isOpen ? "text-paper" : "text-paper/85 group-hover:text-paper"
                    }`}
                  >
                    {item.q}
                  </span>
                  <span
                    className={`shrink-0 font-mono text-caption tracking-caption transition-colors ${
                      isOpen ? "text-brass" : "text-mute group-hover:text-paper"
                    }`}
                  >
                    {isOpen ? "—" : "+"}
                  </span>
                </button>
                {isOpen && (
                  <p className="font-sans text-[16px] leading-[1.7] text-sand pb-6 max-w-[62ch]">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
