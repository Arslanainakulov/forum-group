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
  .wrap { max-width: 1120px; margin: 0 auto; padding-inline: clamp(20px, 5vw, 80px); }

  .nav-sticky { position: sticky; top: 0; z-index: 50; background: var(--bes-sand); }
  @media (max-width: 768px) { .nav-sticky { position: static; } }
  .nav { display: flex; align-items: center; justify-content: space-between; padding: 28px 0; flex-wrap: wrap; gap: 16px; }
  .nav-write {
    display: inline-flex;
    min-height: auto;
    padding: 0;
    gap: 0;
    opacity: 0;
    pointer-events: none;
    transition: opacity .2s ease;
    color: var(--bes-clay-deep);
    font-size: var(--bes-small);
    letter-spacing: normal;
    text-decoration: underline;
    text-underline-offset: 3px;
    background: none;
  }
  .nav-write::before { display: none; }
  .nav-write.is-visible { opacity: 1; pointer-events: auto; }
  @media (max-width: 768px) { .nav-write.cta-whatsapp { display: none; } }

  .hero { position: relative; overflow: hidden; min-height: 78vh; display: flex; flex-direction: column; justify-content: center; padding-block: 88px 112px; }
  .hero > .wrap { position: relative; z-index: 1; }
  .hero-chairs { position: absolute; top: 50%; right: -8%; transform: translateY(-50%); width: min(60vw, 620px); height: auto; color: var(--bes-cypress); opacity: 0.1; pointer-events: none; z-index: 0; }
  .hero h1 { font-size: clamp(34px, 5.4vw, 60px); max-width: 16ch; }
  .hero .bes-lead-quote { display: block; margin-top: 18px; font-family: var(--bes-display); font-style: italic; font-weight: 600; font-size: clamp(18px, 2.2vw, 21px); color: var(--bes-cypress-2); }
  .hero p.lead { font-size: clamp(17px, 2vw, 21px); margin-top: 28px; max-width: 48ch; color: var(--bes-muted); }
  .hero .bes-accent-rule { margin: 36px 0 32px; }
  .hero-anchor { margin-top: 44px; font-size: var(--bes-small); color: var(--bes-cypress); opacity: 0.65; max-width: 48ch; }
  @media (max-width: 900px) { .hero-chairs { opacity: 0.08; width: 85vw; right: -22%; } }
  @media (max-width: 640px) { .hero-chairs { display: none; } }

  .band { background: var(--bes-cypress); color: var(--bes-sand); padding: 96px 0; }
  .band .bes-epigraph { color: var(--bes-clay); font-size: clamp(24px, 3.4vw, 38px); max-width: 20ch; }
  .band .bes-epigraph--quote { font-style: italic; font-weight: 500; font-size: clamp(19px, 2.3vw, 27px); max-width: 58ch; line-height: 1.5; }
  .band .cite { display: block; margin-top: 24px; font-family: var(--bes-text); font-size: var(--bes-small); letter-spacing: 0.08em; text-transform: uppercase; color: var(--bes-sand); opacity: 0.6; }

  .cols { display: flex; flex-wrap: wrap; gap: 48px; }
  .cols > .col-head { flex: 1 1 260px; }
  .cols > .col-body { flex: 2 1 420px; min-width: 0; }

  .sec { padding-block: 88px; }
  .sec.bg-alt { background: var(--bes-sand-3); }
  .sec .kicker { margin-bottom: 14px; }

  .facts-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 48px; }
  .fact { padding: 28px 24px; border: 1px solid var(--bes-rule); border-radius: 4px; }
  .fact b { display: block; font-family: var(--bes-display); font-weight: 800; font-size: 46px; color: var(--bes-cypress); line-height: 1; }
  .fact span { display: block; margin-top: 10px; font-size: var(--bes-small); color: var(--bes-ink); }

  .numbered { margin: 0; padding: 0; list-style: none; max-width: var(--bes-measure); }
  .numbered li { padding: 24px 0; border-top: 1px solid var(--bes-rule); display: flex; gap: 22px; }
  .numbered li:last-child { border-bottom: 1px solid var(--bes-rule); }
  .numbered b { font-family: var(--bes-display); font-weight: 800; color: var(--bes-clay-deep); flex: none; width: 32px; }
  .numbered .item-title { display: block; font-weight: 600; margin-bottom: 6px; color: var(--bes-ink); }
  .numbered p { margin: 0; }

  .calendar { margin-top: 40px; }
  .calendar h3 { margin-bottom: 20px; }
  .calendar-list { margin: 0; padding: 0; list-style: none; max-width: 420px; }
  .calendar-list li { padding: 14px 0; border-top: 1px solid var(--bes-rule); display: flex; gap: 22px; align-items: baseline; }
  .calendar-list li:last-child { border-bottom: 1px solid var(--bes-rule); }
  .calendar-list li.is-past { opacity: 0.4; }
  .calendar-list b { font-family: var(--bes-display); font-weight: 800; color: var(--bes-clay-deep); flex: none; width: 48px; }
  .calendar-list span { font-size: 17px; }

  .refs-strip { background: var(--bes-sand-2); padding: 88px 0; }
  .refs-strip .kicker { margin-bottom: 14px; }
  .refs-strip h2 { margin-bottom: 40px; }
  .refs-list { margin: 0; padding: 0; list-style: none; max-width: var(--bes-measure); }
  .refs-list li { display: flex; gap: 32px; padding: 32px 0; border-top: 1px solid var(--bes-rule); align-items: flex-start; }
  .refs-list li:last-child { border-bottom: 1px solid var(--bes-rule); }
  .refs-list img { width: 200px; flex: none; aspect-ratio: 16/9; object-fit: cover; display: block; border-radius: 3px; filter: grayscale(1) contrast(1.08); transition: filter .35s ease; }
  .refs-list li:hover img { filter: grayscale(0); }
  .refs-list .item-title { display: block; font-family: var(--bes-display); font-weight: 700; color: var(--bes-cypress); margin-bottom: 10px; font-size: 18px; }
  .refs-list p { margin: 0; }
  @media (max-width: 640px) {
    .refs-list li { flex-direction: column; gap: 16px; }
    .refs-list img { width: 100%; }
  }

  .quotes { margin: 40px 0 0; display: flex; flex-direction: column; gap: 36px; max-width: var(--bes-measure); }
  .quotes q { display: block; font-family: var(--bes-display); font-style: italic; font-weight: 600; font-size: clamp(19px, 2.2vw, 23px); color: var(--bes-cypress); margin-bottom: 8px; quotes: none; }

  .days { display: flex; flex-wrap: wrap; gap: 40px; margin: 40px 0; }
  .days > div { flex: 1 1 320px; }
  .days h3 { font-size: var(--bes-h3); margin-bottom: 10px; }

  .observation { margin-top: 8px; padding: 28px; background: var(--bes-sand-2); font-size: var(--bes-small); color: var(--bes-cypress); opacity: 0.65; }

  .year-start { margin-top: 64px; padding-top: 48px; border-top: 1px solid var(--bes-rule); }

  .filter { display: flex; flex-wrap: wrap; gap: 56px; margin-top: 40px; }
  .filter > div { flex: 1 1 320px; }
  .filter ul { margin: 0 0 20px; padding-left: 20px; max-width: var(--bes-measure); }
  .filter li { margin-bottom: 12px; }
  .not-promised { font-size: var(--bes-small); color: var(--bes-cypress); opacity: 0.65; max-width: var(--bes-measure); }
  .not-now { background: var(--bes-cypress); color: var(--bes-sand); padding: 40px; }
  .not-now h3, .not-now p { color: var(--bes-sand); }
  .not-now p { color: var(--bes-on-dark); }

  .leader p { font-size: 17px; }
  .leader .note { margin-top: 24px; padding-top: 24px; border-top: 1px solid var(--bes-rule); color: var(--bes-cypress); opacity: 0.65; font-size: var(--bes-small); }

  .rules-list { margin: 0 0 32px; padding: 0; list-style: none; max-width: 56ch; }
  .rules-list li { padding: 18px 0; border-top: 1px solid var(--bes-rule); font-size: 17px; }
  .rules-list li:last-child { border-bottom: 1px solid var(--bes-rule); }

  .values-list { margin: 24px 0 0; padding: 0; list-style: none; max-width: var(--bes-measure); }
  .values-list li { padding: 20px 0; border-top: 1px solid var(--bes-rule); }
  .values-list li:last-child { border-bottom: 1px solid var(--bes-rule); }
  .values-list b { display: block; font-family: var(--bes-display); font-weight: 800; color: var(--bes-cypress); margin-bottom: 8px; }
  .values-list p { margin: 0 0 4px; }
  .values-list p.violation { color: var(--bes-clay-deep); margin-bottom: 0; }

  .entry { background: var(--bes-sand-2); padding: 80px 0; }
  .entry p.lede-text { margin-top: 20px; max-width: var(--bes-measure); }
  .entry .cta-caption { margin-top: 18px; font-size: var(--bes-small); color: var(--bes-cypress); opacity: 0.65; }
  .entry .cta-caption a { color: var(--bes-clay-deep); opacity: 1; }

  .cta-repeat { margin-top: 64px; padding-top: 48px; border-top: 1px solid var(--bes-rule); }

  .foot { padding-block: 48px 64px; display: flex; flex-wrap: wrap; gap: 24px; justify-content: space-between; align-items: baseline; font-size: var(--bes-small); color: var(--bes-cypress); opacity: 0.65; }

  /* Кнопка CTA */
  .cta-whatsapp {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 56px;
    padding: 0 32px;
    font-size: 15px;
    letter-spacing: 0.06em;
  }
  .cta-whatsapp::before {
    content: "";
    width: 18px;
    height: 18px;
    flex: none;
    background-color: currentColor;
    -webkit-mask-image: url('data:image/svg+xml;charset=utf-8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12.04 2c-5.5 0-10 4.49-10 10.02 0 1.77.46 3.48 1.35 5L2 22l5.1-1.34a9.99 9.99 0 0 0 4.94 1.3h.01c5.5 0 10-4.49 10-10.02C22.05 6.5 17.55 2 12.05 2zm5.87 14.34c-.25.7-1.45 1.33-2 1.42-.54.08-1.17.11-1.89-.12a16.9 16.9 0 0 1-1.7-.63c-3-1.3-4.96-4.32-5.11-4.52-.15-.2-1.23-1.64-1.23-3.13s.78-2.22 1.06-2.52c.27-.3.6-.37.8-.37h.58c.18 0 .43-.07.67.52.25.6.84 2.08.92 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.31.4-.45.54-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.05 1.14 1.02 2.1 1.33 2.4 1.48.3.15.48.13.65-.08.18-.2.76-.88.97-1.19.2-.3.4-.25.68-.15.27.1 1.75.83 2.05.98.3.15.5.22.57.35.08.13.08.73-.17 1.44z"/></svg>');
    mask-image: url('data:image/svg+xml;charset=utf-8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12.04 2c-5.5 0-10 4.49-10 10.02 0 1.77.46 3.48 1.35 5L2 22l5.1-1.34a9.99 9.99 0 0 0 4.94 1.3h.01c5.5 0 10-4.49 10-10.02C22.05 6.5 17.55 2 12.05 2zm5.87 14.34c-.25.7-1.45 1.33-2 1.42-.54.08-1.17.11-1.89-.12a16.9 16.9 0 0 1-1.7-.63c-3-1.3-4.96-4.32-5.11-4.52-.15-.2-1.23-1.64-1.23-3.13s.78-2.22 1.06-2.52c.27-.3.6-.37.8-.37h.58c.18 0 .43-.07.67.52.25.6.84 2.08.92 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.31.4-.45.54-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.05 1.14 1.02 2.1 1.33 2.4 1.48.3.15.48.13.65-.08.18-.2.76-.88.97-1.19.2-.3.4-.25.68-.15.27.1 1.75.83 2.05.98.3.15.5.22.57.35.08.13.08.73-.17 1.44z"/></svg>');
    -webkit-mask-size: contain;
    mask-size: contain;
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    -webkit-mask-position: center;
    mask-position: center;
  }
  .cta-whatsapp:hover { filter: brightness(0.9); }
  .cta-whatsapp:focus-visible { outline: 2px solid var(--bes-clay-deep); outline-offset: 2px; }

  @media (max-width: 640px) {
    .cta-whatsapp { width: 100%; justify-content: center; }
    .hero { min-height: auto; padding-block: 56px 72px; }
    .sec { padding-block: 56px; }
    .band, .entry, .refs-strip { padding: 56px 0; }
    .facts-row { grid-template-columns: 1fr; gap: 20px; }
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
