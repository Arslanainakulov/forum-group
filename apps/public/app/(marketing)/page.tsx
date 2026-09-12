import type { Metadata } from "next";
import { BoardHeader } from "../../components/board/BoardHeader";
import { BoardFooter } from "../../components/board/BoardFooter";
import { BoardFAQ } from "../../components/board/BoardFAQ";
import { BoardMembers } from "../../components/board/BoardMembers";
import {
  BoardHero,
  Problem,
  Dimension,
  Competencies,
  Composition,
  Decisions,
  BeyondBusiness,
  Mechanics,
  ExperienceNotAdvice,
  Methods,
  WhatsNotHere,
  Principles,
  PersistentComposition,
  Format,
  Selection,
  Facilitator,
  FinalCTA,
} from "../../components/board/sections";

export const metadata: Metadata = {
  title: "Совет Директоров — Private Advisory Board для предпринимателей",
  description:
    "Закрытый Совет из 8–12 предпринимателей для бизнес-разборов, сильных решений и честной обратной связи. Астана. Отбор в два этапа.",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Совет Директоров — Private Advisory Board",
    description:
      "Закрытый стол из 8–12 предпринимателей: глубокие разборы, сильные решения, честная обратная связь. Астана.",
    url: "/",
    siteName: "Совет Директоров",
    locale: "ru_RU",
    type: "website",
  },
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-ink text-paper">
      <BoardHeader />
      <main>
        <BoardHero />
        <Problem />
        <Dimension />
        <Competencies />
        <Composition />
        <BoardMembers />
        <Decisions />
        <BeyondBusiness />
        <Mechanics />
        <ExperienceNotAdvice />
        <Methods />
        <WhatsNotHere />
        <Principles />
        <PersistentComposition />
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
