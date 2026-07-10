"use client";

import { useState } from "react";
import { faq } from "../../data/faq";
import { SectionLabel } from "../SectionLabel";

export function FAQ() {
  const [active, setActive] = useState(faq[0].id);
  const [open, setOpen] = useState<string | null>(`${faq[0].id}-0`);

  const current = faq.find((c) => c.id === active)!;

  return (
    <section id="faq" className="py-28 md:py-40 border-t border-line/50">
      <div className="mx-auto max-w-[1240px] px-6 md:px-12">
        <div className="text-center max-w-2xl mx-auto">
          <SectionLabel index="07" name="Сомнения" />
          <h2 className="mt-10 font-serif text-[44px] md:text-[80px] leading-[0.95] tracking-[-0.01em]">
            Часто <span className="italic text-brass">спрашивают.</span>
          </h2>
          <p className="mt-8 font-sans text-[17px] leading-[1.65] text-sand">
            Выбери тему — ответы собраны по блокам, чтобы было удобно.
          </p>
        </div>

        {/* Минимальные текстовые табы */}
        <div className="mt-16 flex flex-wrap justify-center gap-x-8 gap-y-4 max-w-4xl mx-auto pb-6 border-b border-line">
          {faq.map((cat) => {
            const isActive = cat.id === active;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setActive(cat.id);
                  setOpen(`${cat.id}-0`);
                }}
                className={`group inline-flex items-baseline gap-2 font-mono text-caption tracking-caption uppercase transition-colors pb-1 ${
                  isActive
                    ? "text-brass"
                    : "text-mute hover:text-paper"
                }`}
              >
                <span
                  className={`relative ${
                    isActive
                      ? "after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-[7px] after:h-px after:bg-brass"
                      : ""
                  }`}
                >
                  {cat.label}
                </span>
                <span className="text-[10px] opacity-60">
                  {cat.items.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-16 max-w-3xl mx-auto">
          {current.items.map((item, i) => {
            const id = `${current.id}-${i}`;
            const isOpen = open === id;
            return (
              <div key={id} className="border-t border-line first:border-t-0">
                <button
                  onClick={() => setOpen(isOpen ? null : id)}
                  className="w-full flex items-start justify-between gap-8 py-8 text-left group"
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
                  <p className="font-sans text-[16px] leading-[1.7] text-sand pb-10 max-w-[58ch]">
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
