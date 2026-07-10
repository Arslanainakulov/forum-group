import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Hero } from "../components/sections/Hero";
import { Vision } from "../components/sections/Vision";
import { ForWhom } from "../components/sections/ForWhom";
import { Tools } from "../components/sections/Tools";
import { Principles } from "../components/sections/Principles";
import { HowItWorks } from "../components/sections/HowItWorks";
import { Expectations } from "../components/sections/Expectations";
import { FAQ } from "../components/sections/FAQ";
import { Organizer } from "../components/sections/Organizer";

export default function HomePage() {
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
      <Footer />
    </>
  );
}
