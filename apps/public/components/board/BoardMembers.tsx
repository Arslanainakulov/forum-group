"use client";

import Image from "next/image";
import { useRef } from "react";
import { SectionLabel } from "../SectionLabel";

type BoardMember = {
  name: string;
  groups: string;
  niche: string;
  company?: string;
  instagram: string;
  image: string;
};

const MEMBERS: BoardMember[] = [
  { name: "Джамбул Байсаренов", groups: "1 · 3", niche: "Сеть караоке-баров", company: "Janymsoul", instagram: "Instagram не указан", image: "/board-members/jambyl-baisarenov.webp" },
  { name: "Талгат Сатыбалдин", groups: "1 · 4", niche: "Серийный предприниматель", instagram: "@talgat_satybaldin", image: "/board-members/talgat-satybaldin.webp" },
  { name: "Мубарак Искаков", groups: "1 · 3", niche: "Маркетинговые исследования", company: "Data Hunters Research", instagram: "@mubarak.iskakov", image: "/board-members/mubarak-iskakov.webp" },
  { name: "Ерлан Сундетбаев", groups: "1", niche: "Агентство недвижимости", company: "Freedom", instagram: "@erlansun", image: "/board-members/erlan-sundetbayev.webp" },
  { name: "Дастан Рахманов", groups: "1 · 3", niche: "Бизнес в сфере строительства", instagram: "@dastan_rmv", image: "/board-members/dastan-rakhmanov.webp" },
  { name: "Айбол Нигметов", groups: "1 · 3", niche: "Экспорт сельхозпродукции и трейдинг с Китаем", instagram: "@aibol", image: "/board-members/aibol-nigmetov.webp" },
  { name: "Нурбай Кыдырбай", groups: "3", niche: "Мебельный бизнес", company: "Noni", instagram: "@nurbay_kydyrbayev", image: "/board-members/nurbay-kydyrbay.webp" },
  { name: "Аманбек Бекбауов", groups: "3", niche: "Образовательный центр", company: "Senim", instagram: "@amanbekbekbauov", image: "/board-members/amanbek-bekbauov.webp" },
  { name: "Амирбек Бекенов", groups: "3", niche: "Магазин игрушек", company: "FluffyLlama", instagram: "@beqamir", image: "/board-members/amirbek-bekenov.webp" },
  { name: "Абай Сауытбек", groups: "3", niche: "Оценочная компания", company: "Центр Оценки", instagram: "@abai_astana", image: "/board-members/abai-sauytbek.webp" },
  { name: "Данияр Курманбаев", groups: "2 · 3", niche: "Футбольная академия и мебельное производство", company: "Жастар · Stone mebel", instagram: "@daniyar.kurmanbayev", image: "/board-members/daniyar-kurmanbayev.webp" },
  { name: "Максим Кравченко", groups: "3", niche: "Школа дизайна и кофейня", company: "Indigo Artstudio · Hive Indigo", instagram: "@maks_kravchenko", image: "/board-members/maxim-kravchenko.webp" },
  { name: "Евгений Долдырин", groups: "3", niche: "Проектирование жилых и общественных зданий", company: "Monarch", instagram: "@doldyr_in", image: "/board-members/evgeniy-doldyrin.webp" },
  { name: "Азамат Шарипов", groups: "3", niche: "Таксопарк по городам Казахстана", company: "Beikam", instagram: "@sharipov_azamat10", image: "/board-members/azamat-sharipov.webp" },
  { name: "Даурен Даулетулы", groups: "2", niche: "Промышленные сети и общепит", company: "DopDoner", instagram: "@dauren__dauletuly", image: "/board-members/dauren-dauletuly.webp" },
  { name: "Андрей Ким", groups: "2 · 4", niche: "Лидер международной сетевой компании", company: "NL", instagram: "@andreykimkz", image: "/board-members/andrey-kim.webp" },
  { name: "Куаныш Оспанов", groups: "2", niche: "Консалтинг для цветочного бизнеса", instagram: "@kuanysh_ospanv", image: "/board-members/kuanysh-ospanov.webp" },
  { name: "Алексей Дьяков", groups: "2", niche: "Автомаркет", company: "Kingservise", instagram: "@king_01kz", image: "/board-members/alexey-dyakov.webp" },
  { name: "Аян Биримжан", groups: "2", niche: "Инвестор и ресторатор", company: "Drinkit Coffee · Health Project · Soultrix.ai", instagram: "@Ayan.birimzhan", image: "/board-members/ayan-birimzhan.webp" },
  { name: "Рамазан Сабит", groups: "2 · 4", niche: "Магазин морепродуктов и доставка роллов", company: "Fish Time", instagram: "@ramazan_sabit", image: "/board-members/ramazan-sabit.webp" },
  { name: "Мирас Байжигит", groups: "2", niche: "IT-проект по отслеживанию лошадей · Forbes 30 Under 30", company: "IGPS", instagram: "@miras.baizhigit", image: "/board-members/miras-baizhigit.webp" },
];

export function BoardMembers() {
  const track = useRef<HTMLDivElement>(null);

  const move = (direction: -1 | 1) => {
    const node = track.current;
    if (!node) return;
    node.scrollBy({ left: direction * node.clientWidth * 0.82, behavior: "smooth" });
  };

  return (
    <section id="members" className="border-t border-line/50 py-28 md:py-40 overflow-hidden">
      <div className="mx-auto max-w-[1240px] px-6 md:px-12">
        <div className="flex items-end justify-between gap-8">
          <div className="max-w-4xl">
            <SectionLabel index="21" name="предприниматель" />
            <h2 className="mt-10 font-serif text-[44px] md:text-[80px] leading-[0.95] tracking-[-0.01em]">
              Члены <span className="italic text-brass">Совета Директоров.</span>
            </h2>
            <p className="mt-8 max-w-[58ch] font-sans text-[17px] leading-[1.65] text-sand md:text-[19px]">
              Предприниматели из разных отраслей, которые приносят за стол свой
              практический опыт, сильные вопросы и ответственность за решения.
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

        <div ref={track} className="board-members-scroll mt-16 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-6 md:gap-6">
          {MEMBERS.map((member) => (
            <article key={member.name} className="group w-[82vw] max-w-[330px] shrink-0 snap-start sm:w-[44vw] lg:w-[calc((100%-72px)/4)] lg:max-w-none">
              <div className="relative aspect-[4/5] overflow-hidden bg-charcoal">
                <Image src={member.image} alt={member.name} fill sizes="(max-width: 640px) 82vw, (max-width: 1024px) 44vw, 280px" className="object-cover transition duration-700 group-hover:scale-[1.025]" />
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
      </div>
    </section>
  );
}
