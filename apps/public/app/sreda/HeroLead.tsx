"use client";

import { useEffect, useState } from "react";

// A/B тест подзаголовка hero.
// На проде: зафиксировать вариант в localStorage, чтобы посетитель видел один и тот же,
// и прокидывать hero_variant во ВСЕ события (quiz_start, pay_click, apply_submit) для атрибуции.
const VARIANTS: Record<string, string> = {
  A: "Вы годами глотаете злость — и платите за это собой: молчите там, где теряете деньги, уступаете там, где теряете уважение, срываетесь на самых близких. Подавленная агрессия не растворяется — она разрушает вас изнутри. За один живой день 14 августа мы развернём эту силу обратно: из того, что вас съедает, — в опору, на которой вы стоите.",
  B: "Вы думаете, что держите себя в руках. На самом деле это злость держит вас: заставляет терпеть, молчать, избегать сложных разговоров и срываться на близких. Каждый проглоченный конфликт — минус деньги, минус уважение, минус близость. За один живой день 14 августа мы превратим эту агрессию из того, что вас разрушает, в силу, которая вас защищает.",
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
