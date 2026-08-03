"use client";

import { useEffect, useState } from "react";

// A/B тест подзаголовка hero.
// На проде: зафиксировать вариант в localStorage, чтобы посетитель видел один и тот же,
// и прокидывать hero_variant во ВСЕ события (quiz_start, pay_click, apply_submit) для атрибуции.
const VARIANTS: Record<string, string> = {
  A: "Каждый раз, когда вы проглатываете злость, вы платите за это собой — деньгами, уважением и отношениями. Подавленная агрессия не исчезает: она всегда находит выход. За один живой день направьте энергию на созидание, пока она не разрушила вас.",
  B: "Вы думаете, что контролируете жизнь. На самом деле кто-то управляет вашей жизнью: заставляет терпеть и молчать, избегать сложных разговоров, срываться на близких и разрушать себя. Верните управление своей жизнью за один живой день с нами.",
};

export default function HeroLead() {
  const [variant, setVariant] = useState<"A" | "B">("A");

  useEffect(() => {
    let v = window.localStorage.getItem("hero_variant") as "A" | "B" | null;
    if (v !== "A" && v !== "B") {
      v = Math.random() < 0.5 ? "A" : "B";
      window.localStorage.setItem("hero_variant", v);
    }
    setVariant(v);
    (window as unknown as { __heroVariant?: string }).__heroVariant = v;
    const w = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ event: "hero_ab_view", hero_variant: v });
  }, []);

  return (
    <p className="lead" id="hero-lead" data-variant={variant}>
      {VARIANTS[variant]}
    </p>
  );
}
