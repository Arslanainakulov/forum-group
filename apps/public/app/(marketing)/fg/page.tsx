import type { Metadata } from "next";
import { Header } from "../../../components/Header";
import { Footer } from "../../../components/Footer";
import { CTAButton } from "../../../components/CTAButton";
import { Hero } from "../../../components/sections/Hero";
import { Vision } from "../../../components/sections/Vision";
import { ForWhom } from "../../../components/sections/ForWhom";
import { Tools } from "../../../components/sections/Tools";
import { Principles } from "../../../components/sections/Principles";
import { HowItWorks } from "../../../components/sections/HowItWorks";
import { Expectations } from "../../../components/sections/Expectations";
import { FAQ } from "../../../components/sections/FAQ";
import { Organizer } from "../../../components/sections/Organizer";

export const metadata: Metadata = {
  title: "Совет Директоров — Private Advisory Board",
  description:
    "Закрытый совет директоров для зрелых предпринимателей. 5–12 равных. Раз в месяц. Конфиденциально.",
  alternates: { canonical: "/fg" },
};

export default function ForumGroupPage() {
  return (
    <>
      <Header />
      <main className="pt-0">
        <Hero />
        <Vision />
        <ForWhom />
        <Tools />
        <Principles />
        <HowItWorks />
        <Expectations />
        <FAQ />
        <Organizer />
      </main>

      {/* Кросс-навигация: на главную и на второй формат */}
      <nav className="border-t border-line/60" aria-label="Переходы по сайту">
        <div className="mx-auto max-w-[1240px] px-6 md:px-12 py-16 flex flex-col sm:flex-row items-center justify-center gap-4">
          <CTAButton href="/" variant="ghost">
            ← На главную
          </CTAButton>
          <CTAButton href="/sreda" variant="primary">
            Другой формат · СРЕДА →
          </CTAButton>
        </div>
      </nav>

      <Footer />
    </>
  );
}
