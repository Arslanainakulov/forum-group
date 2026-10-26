import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "БЕСЕДА — закрытый круг, Астана",
  description:
    "Говорить с другим. Услышать себя. Закрытый круг из десяти-двенадцати человек. Год, двенадцать модулей. Астана.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "БЕСЕДА",
    description: "Говорить с другим. Услышать себя.",
    type: "website",
  },
  icons: { icon: "/beseda/logo/beseda-znak-temnyy.svg" },
};

export const viewport: Viewport = {
  themeColor: "#F0EDE4",
};

const pageStyles = `
  .wrap { max-width: 1080px; margin: 0 auto; padding: 0 40px; }

  .nav { display: flex; align-items: center; justify-content: space-between; padding: 28px 0; flex-wrap: wrap; gap: 16px; }

  .hero { padding: 88px 0 112px; }
  .hero h1 { font-size: clamp(34px, 5.4vw, 60px); max-width: 15ch; }
  .hero p.lead { font-size: clamp(17px, 2vw, 21px); margin-top: 28px; max-width: 46ch; color: var(--bes-muted); }
  .hero .bes-accent-rule { margin: 36px 0 32px; }
  .hero-anchor { margin-top: 44px; font-size: var(--bes-small); color: var(--bes-muted); max-width: 48ch; }

  .band { background: var(--bes-cypress); color: var(--bes-sand); padding: 96px 0; }
  .band .bes-epigraph { color: var(--bes-clay); font-size: clamp(24px, 3.4vw, 38px); max-width: 20ch; }

  .cols { display: flex; flex-wrap: wrap; gap: 48px; }
  .cols > .col-head { flex: 1 1 260px; }
  .cols > .col-body { flex: 2 1 420px; min-width: 0; }

  .sec { padding: 88px 0; }
  .sec + .sec { border-top: 1px solid var(--bes-rule); }
  .sec .kicker { margin-bottom: 14px; }

  .facts-row { display: flex; flex-wrap: wrap; gap: 48px; margin-top: 48px; }
  .fact b { display: block; font-family: var(--bes-display); font-weight: 800; font-size: 46px; color: var(--bes-cypress); line-height: 1; }
  .fact span { display: block; margin-top: 10px; font-size: var(--bes-small); color: var(--bes-muted); }

  .numbered { margin: 0; padding: 0; list-style: none; max-width: var(--bes-measure); }
  .numbered li { padding: 24px 0; border-top: 1px solid var(--bes-rule); display: flex; gap: 22px; }
  .numbered li:last-child { border-bottom: 1px solid var(--bes-rule); }
  .numbered b { font-family: var(--bes-display); font-weight: 800; color: var(--bes-clay-deep); flex: none; width: 32px; }
  .numbered .item-title { display: block; font-weight: 600; margin-bottom: 6px; color: var(--bes-ink); }
  .numbered p { margin: 0; }

  .quotes { margin: 40px 0 0; display: flex; flex-direction: column; gap: 36px; max-width: var(--bes-measure); }
  .quotes q { display: block; font-family: var(--bes-display); font-style: italic; font-weight: 600; font-size: clamp(19px, 2.2vw, 23px); color: var(--bes-cypress); margin-bottom: 8px; quotes: none; }

  .days { display: flex; flex-wrap: wrap; gap: 40px; margin: 40px 0; }
  .days > div { flex: 1 1 320px; }
  .days h3 { font-size: var(--bes-h3); margin-bottom: 10px; }

  .observation { margin-top: 8px; padding: 28px; background: var(--bes-sand-2); font-size: var(--bes-small); color: var(--bes-muted); }

  .year-start { margin-top: 64px; padding-top: 48px; border-top: 1px solid var(--bes-rule); }

  .filter { display: flex; flex-wrap: wrap; gap: 56px; margin-top: 40px; }
  .filter > div { flex: 1 1 320px; }
  .filter ul { margin: 0 0 20px; padding-left: 20px; max-width: var(--bes-measure); }
  .filter li { margin-bottom: 12px; }
  .not-promised { font-size: var(--bes-small); color: var(--bes-muted); max-width: var(--bes-measure); }
  .not-now { background: var(--bes-cypress); color: var(--bes-sand); padding: 40px; }
  .not-now h3, .not-now p { color: var(--bes-sand); }
  .not-now p { color: var(--bes-on-dark); }

  .leader p { font-size: 17px; }
  .leader .note { margin-top: 24px; padding-top: 24px; border-top: 1px solid var(--bes-rule); color: var(--bes-muted); font-size: var(--bes-small); }

  .rules-list { margin: 0 0 32px; padding: 0; list-style: none; max-width: 56ch; }
  .rules-list li { padding: 18px 0; border-top: 1px solid var(--bes-rule); font-size: 17px; }
  .rules-list li:last-child { border-bottom: 1px solid var(--bes-rule); }

  .entry { background: var(--bes-sand-2); padding: 80px 0; }
  .entry p.lede-text { margin-top: 20px; max-width: var(--bes-measure); }
  .entry .cta-caption { margin-top: 18px; font-size: var(--bes-small); color: var(--bes-muted); }

  .cta-repeat { margin-top: 64px; padding-top: 48px; border-top: 1px solid var(--bes-rule); }

  .foot { padding: 48px 0 64px; display: flex; flex-wrap: wrap; gap: 24px; justify-content: space-between; align-items: baseline; font-size: var(--bes-small); color: var(--bes-muted); }

  .refs-strip { padding: 64px 0; border-top: 1px solid var(--bes-rule); border-bottom: 1px solid var(--bes-rule); }
  .refs-track {
    display: flex;
    gap: 16px;
    overflow-x: auto;
    padding: 0 40px 8px;
    scroll-snap-type: x proximity;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
  }
  .refs-track figure {
    margin: 0;
    flex: 0 0 auto;
    width: min(78vw, 300px);
    scroll-snap-align: start;
  }
  .refs-track img {
    display: block;
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    border-radius: 2px;
  }
  @media (max-width: 640px) {
    .refs-track { padding: 0 20px 8px; }
  }

  @media (max-width: 640px) {
    .wrap { padding: 0 20px; }
    .hero { padding: 56px 0 72px; }
    .sec, .band, .entry { padding: 56px 0; }
    .facts-row { gap: 28px; }
    .filter { gap: 40px; }
  }

  @media (prefers-reduced-motion: no-preference) {
    .reveal { opacity: 0; transform: translateY(10px); transition: opacity .5s ease, transform .5s ease; }
    .reveal.is-visible { opacity: 1; transform: none; }
  }

  /* brand.css: ".bes a" (0,1,1) beats ".bes-tag" (0,1,0), overriding the button's
     sand text color. Restore it with matching specificity. */
  a.bes-tag { color: var(--bes-sand); }
`;

export default function BesedaLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <link rel="stylesheet" href="/beseda/brand.css" />
        <style dangerouslySetInnerHTML={{ __html: pageStyles }} />
      </head>
      <body className="bes">{children}</body>
    </html>
  );
}
