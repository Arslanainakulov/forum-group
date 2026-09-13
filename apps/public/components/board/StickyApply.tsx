"use client";

import { useEffect, useState } from "react";
import { CTAButton } from "../CTAButton";

export function StickyApply() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const update = () => {
      const hero = document.getElementById("top");
      const form = document.getElementById("apply-form");
      const afterHero = hero ? hero.getBoundingClientRect().bottom < 0 : false;
      const formVisible = form ? form.getBoundingClientRect().top < window.innerHeight && form.getBoundingClientRect().bottom > 0 : false;
      setVisible(afterHero && !formVisible);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  return visible ? <div className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-ink/95 px-4 py-2 text-center backdrop-blur md:hidden">
    <CTAButton href="#apply" place="sticky">Пройти отбор</CTAButton>
    <p className="mt-1 font-sans text-[10px] leading-tight text-mute">Личный разговор с Арсланом, 30 минут. Без презентаций. По итогу вы оба решаете, ваш это стол или нет.</p>
  </div> : null;
}
