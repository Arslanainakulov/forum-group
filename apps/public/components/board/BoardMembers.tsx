"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef } from "react";
import { SectionLabel } from "../SectionLabel";
import { TrackedInstagramLink } from "./TrackedInstagramLink";

type BoardMember = {
  name: string;
  groups: string;
  niche: string;
  company?: string;
  instagram: string;
  image: string;
  crop?: string;
  zoom?: number;
};

const MEMBERS: BoardMember[] = [
  { name: "Аян Биримжан", groups: "2", niche: "Инвестор и ресторатор", company: "Drinkit Coffee · Health Project · Soultrix.ai", instagram: "@Ayan.birimzhan", image: "/board-members/ayan-birimzhan.webp", crop: "50% 18%", zoom: 1 },
  { name: "Джамбул Байсаренов", groups: "1 · 3", niche: "Сеть караоке-баров", company: "Janymsoul", instagram: "Instagram не указан", image: "/board-members/jambyl-baisarenov.webp", zoom: 1.2 },
  { name: "Талгат Сатыбалдин", groups: "1 · 4", niche: "Серийный предприниматель", instagram: "@talgat_satybaldin", image: "/board-members/talgat-satybaldin.webp", zoom: 1.3 },
  { name: "Мирас Байжигит", groups: "2", niche: "IT-проект по отслеживанию лошадей · Forbes 30 Under 30", company: "IGPS", instagram: "@miras.baizhigit", image: "/board-members/miras-baizhigit.webp" },
  { name: "Евгений Долдырин", groups: "3", niche: "Проектирование жилых и общественных зданий", company: "Monarch", instagram: "@doldyr_in", image: "/board-members/evgeniy-doldyrin.webp" },
  { name: "Аманбек Бекбауов", groups: "3", niche: "Образовательный центр", company: "Senim", instagram: "@amanbekbekbauov", image: "/board-members/amanbek-bekbauov.webp" },
  { name: "Мубарак Искаков", groups: "1 · 3", niche: "Маркетинговые исследования", company: "Data Hunters Research", instagram: "@mubarak.iskakov", image: "/board-members/mubarak-iskakov.webp" },
  { name: "Куаныш Оспанов", groups: "2", niche: "Консалтинг для цветочного бизнеса", instagram: "@kuanysh_ospanv", image: "/board-members/kuanysh-ospanov.webp" },
  { name: "Нурбай Кыдырбай", groups: "3", niche: "Мебельный бизнес", company: "Noni", instagram: "@nurbay_kydyrbayev", image: "/board-members/nurbay-kydyrbay.webp" },
  { name: "Андрей Ким", groups: "2 · 4", niche: "Лидер международной сетевой компании", company: "NL", instagram: "@andreykimkz", image: "/board-members/andrey-kim.webp" },
  { name: "Дастан Рахманов", groups: "1 · 3", niche: "Бизнес в сфере строительства", instagram: "@dastan_rmv", image: "/board-members/dastan-rakhmanov.webp" },
  { name: "Нурбек Жагипаров", groups: "1", niche: "Креативное агентство", instagram: "@turbo_nurba", image: "/board-members/nurbek-zhagiparov.webp" },
  { name: "Рамазан Сабит", groups: "2 · 4", niche: "Магазин морепродуктов и доставка роллов", company: "Fish Time", instagram: "@ramazan_sabit", image: "/board-members/ramazan-sabit.webp" },
  { name: "Ерлан Сундетбаев", groups: "1", niche: "Агентство недвижимости", company: "Freedom", instagram: "@erlansun", image: "/board-members/erlan-sundetbayev.webp" },
  { name: "Айбол Нигметов", groups: "1 · 3", niche: "Экспорт сельхозпродукции и трейдинг с Китаем", instagram: "@aibol", image: "/board-members/aibol-nigmetov.webp" },
  { name: "Амирбек Бекенов", groups: "3", niche: "Магазин игрушек", company: "FluffyLlama", instagram: "@beqamir", image: "/board-members/amirbek-bekenov.webp" },
  { name: "Абай Сауытбек", groups: "3", niche: "Оценочная компания", company: "Центр Оценки", instagram: "@abai_astana", image: "/board-members/abai-sauytbek.webp" },
  { name: "Данияр Курманбаев", groups: "2 · 3", niche: "Футбольная академия и мебельное производство", company: "Жастар · Stone mebel", instagram: "@daniyar.kurmanbayev", image: "/board-members/daniyar-kurmanbayev.webp" },
  { name: "Максим Кравченко", groups: "3", niche: "Школа дизайна и кофейня", company: "Indigo Artstudio · Hive Indigo", instagram: "@maks_kravchenko", image: "/board-members/maxim-kravchenko.webp" },
  { name: "Азамат Шарипов", groups: "3", niche: "Таксопарк по городам Казахстана", company: "Beikam", instagram: "@sharipov_azamat10", image: "/board-members/azamat-sharipov.webp" },
  { name: "Ерлан Муханжаров", groups: "2", niche: "Мебельное производство", company: "Massive", instagram: "@yerlan_mukhanzharov", image: "/board-members/erlan-mukhanzharov.webp" },
  { name: "Даурен Даулетулы", groups: "2", niche: "Промышленные сети и общепит", company: "DopDoner", instagram: "@dauren__dauletuly", image: "/board-members/dauren-dauletuly.webp" },
  { name: "Алексей Дьяков", groups: "2", niche: "Автомаркет", company: "Kingservise", instagram: "@king_01kz", image: "/board-members/alexey-dyakov.webp" },
];

const SLIDES = [MEMBERS[MEMBERS.length - 1], ...MEMBERS, MEMBERS[0]];

export function BoardMembers() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const isVisible = useRef(false);
  const pausedUntil = useRef(0);
  const activeIndex = useRef(1);

  const centerCard = useCallback((index: number, behavior: ScrollBehavior = "smooth") => {
    const node = track.current;
    const card = node?.children.item(index) as HTMLElement | null;
    if (!node || !card) return;
    node.scrollTo({
      left: card.offsetLeft - (node.clientWidth - card.offsetWidth) / 2,
      behavior,
    });
  }, []);

  const move = useCallback((direction: -1 | 1, manual = true) => {
    const node = track.current;
    if (!node) return;

    if (manual) pausedUntil.current = Date.now() + 9000;

    const target = Math.max(0, Math.min(SLIDES.length - 1, activeIndex.current + direction));
    activeIndex.current = target;
    centerCard(target);
  }, [centerCard]);

  useEffect(() => {
    const node = track.current;
    if (!node) return;
    const sync = () => {
      const center = node.scrollLeft + node.clientWidth / 2;
      const cards = Array.from(node.children) as HTMLElement[];
      const nearest = cards.reduce((best, card, index) =>
        Math.abs(card.offsetLeft + card.offsetWidth / 2 - center) <
        Math.abs(cards[best].offsetLeft + cards[best].offsetWidth / 2 - center) ? index : best, 0);
      if (nearest === 0) {
        activeIndex.current = MEMBERS.length;
        centerCard(MEMBERS.length, "instant");
      } else if (nearest === SLIDES.length - 1) {
        activeIndex.current = 1;
        centerCard(1, "instant");
      } else {
        activeIndex.current = nearest;
      }
    };
    const resize = () => centerCard(activeIndex.current, "instant");
    node.addEventListener("scrollend", sync);
    window.addEventListener("resize", resize);
    centerCard(1, "instant");
    return () => {
      node.removeEventListener("scrollend", sync);
      window.removeEventListener("resize", resize);
    };
  }, [centerCard]);

  useEffect(() => {
    const node = section.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible.current = entry.isIntersecting;
        if (entry.isIntersecting) pausedUntil.current = Date.now() + 2500;
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    const timer = window.setInterval(() => {
      if (!isVisible.current || document.hidden || Date.now() < pausedUntil.current) return;
      move(1, false);
    }, 5200);

    return () => window.clearInterval(timer);
  }, [move]);

  const pause = () => {
    pausedUntil.current = Number.POSITIVE_INFINITY;
  };

  const resume = () => {
    pausedUntil.current = Date.now() + 2500;
  };

  return (
    <section ref={section} id="members" className="border-t border-line/50 py-20 md:py-28 overflow-hidden">
      <div className="mx-auto max-w-[1240px] px-6 md:px-12">
        <div className="flex items-end justify-between gap-8">
          <div className="max-w-4xl">
            <SectionLabel index="03" name="Члены Совета" />
            <h2 className="mt-8 font-serif text-[44px] md:text-[80px] leading-[0.95] tracking-[-0.01em]">
              Члены <span className="italic text-brass">Совета Директоров.</span>
            </h2>
            <p className="mt-6 max-w-[58ch] font-sans text-[17px] leading-[1.65] text-sand md:text-[19px]">
              Предприниматели из разных отраслей. В кругу — их опыт,
              сильные вопросы и ответственность за решения.
            </p>
          </div>

          <div className="hidden shrink-0 gap-2 sm:flex">
            <button type="button" onClick={() => move(-1)} aria-label="Предыдущие участники" className="h-12 w-12 border border-line text-2xl text-paper transition hover:border-brass hover:text-brass">
              ←
            </button>
            <button type="button" onClick={() => move(1)} aria-label="Следующие участники" className="h-12 w-12 border border-line text-2xl text-paper transition hover:border-brass hover:text-brass">
              →
            </button>
          </div>
        </div>

        <div
          ref={track}
          aria-label="Галерея членов Совета Директоров"
          onMouseEnter={pause}
          onMouseLeave={resume}
          onFocusCapture={pause}
          onBlurCapture={resume}
          onPointerDown={() => {
            pausedUntil.current = Date.now() + 9000;
          }}
          className="board-members-scroll relative mt-10 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-6 md:gap-5"
        >
          {SLIDES.map((member, index) => (
            <article key={`${member.name}-${index}`} aria-hidden={index === 0 || index === SLIDES.length - 1} className="group w-[58vw] max-w-[280px] shrink-0 snap-center sm:w-[36vw] sm:max-w-[300px] lg:w-[240px]">
              <div className="relative aspect-square overflow-hidden bg-charcoal">
                <Image src={member.image} alt={member.name} fill sizes="(max-width: 640px) 58vw, (max-width: 1024px) 36vw, 240px" className="object-cover" style={{ objectPosition: member.crop ?? "center top", transform: `scale(${member.zoom ?? 1.12})`, transformOrigin: "center top" }} />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
                <div className="absolute right-4 top-4 border border-paper/20 bg-ink/75 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-paper backdrop-blur">
                  {member.groups.includes("·") ? "Группы" : "Группа"} {member.groups}
                </div>
              </div>

              <div className="border-t border-brass/70 pt-5">
                <h3 className="font-serif text-[25px] leading-tight text-paper">{member.name}</h3>
                <p className="mt-3 min-h-[52px] font-sans text-[14px] leading-[1.55] text-sand">
                  {member.niche}{member.company ? ` · ${member.company}` : ""}
                </p>
                <p className="mt-4 font-mono text-[11px] tracking-[0.12em] text-mute">{member.instagram}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-3 flex gap-2 sm:hidden">
          <button type="button" onClick={() => move(-1)} aria-label="Предыдущие участники" className="h-12 flex-1 border border-line text-xl text-paper">←</button>
          <button type="button" onClick={() => move(1)} aria-label="Следующие участники" className="h-12 flex-1 border border-line text-xl text-paper">→</button>
        </div>
        <p className="mt-5 font-sans text-[13px] leading-relaxed text-mute">Цели и процесс их достижения остаются конфиденциальными. Публичную информацию о Совете можно посмотреть в Instagram: <TrackedInstagramLink place="members" className="text-brass underline underline-offset-4">@private_advisory_board</TrackedInstagramLink></p>
      </div>
    </section>
  );
}
