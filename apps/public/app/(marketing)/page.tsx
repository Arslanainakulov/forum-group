import type { Metadata } from "next";
import { BoardHeader } from "../../components/board/BoardHeader";
import { BoardFooter } from "../../components/board/BoardFooter";
import { BoardFAQ } from "../../components/board/BoardFAQ";
import { BoardMembers } from "../../components/board/BoardMembers";
import { BoardAnalytics } from "../../components/board/BoardAnalytics";
import { StickyApply } from "../../components/board/StickyApply";
import {
  BoardHero,
  Problem,
  Competencies,
  Mechanics,
  Methods,
  Principles,
  Format,
  Selection,
  Facilitator,
  FinalCTA,
} from "../../components/board/sections";

export const metadata: Metadata = {
  title: "Совет Директоров — Private Advisory Board для предпринимателей",
  description:
    "Совет Директоров: 1 цель, 3 месяца, 12 зрелых предпринимателей. Постоянный круг, глубокие разборы и честная обратная связь.",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Совет Директоров — Private Advisory Board",
    description:
      "Совет Директоров: 1 цель, 3 месяца, 12 зрелых предпринимателей. Постоянный круг, глубокие разборы и честная обратная связь.",
    url: "/",
    siteName: "Совет Директоров",
    locale: "ru_RU",
    type: "website",
  },
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-ink text-paper">
      <BoardAnalytics />
      <BoardHeader />
      <StickyApply />
      <main className="pb-24 md:pb-0">
        <BoardHero />
        <Problem />
        <Competencies />
        <BoardMembers />
        <Mechanics />
        <Principles />
        <Methods />
        <Format />
        <Selection />
        <Facilitator />
        <BoardFAQ />
        <FinalCTA />
      </main>
      <BoardFooter />
    </div>
  );
}
