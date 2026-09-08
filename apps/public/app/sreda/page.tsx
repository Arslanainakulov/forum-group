import type { Metadata } from "next";
import { aggFontVars } from "./fonts";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.forumgroups.kz"),
  title: "SREDA — Агрессия как ресурс · 14 августа",
  description:
    "Один живой день о том, как превращать агрессию в силу: защищать границы, говорить прямо и не разрушать отношения. Астана, 14 августа.",
  alternates: { canonical: "/sreda" },
  robots: { index: true, follow: true },
};

const CSS = `
  .agg{
    --bg:#1C1E22;--bg-2:#16181A;--paper:#EFEBE2;--accent:#BC4B2B;
    --grey:#8A8681;--line:rgba(239,235,226,.12);--good:#7FA07A;
    background:var(--bg);color:var(--paper);
    font-family:var(--font-u-sans),sans-serif;line-height:1.6;
    -webkit-font-smoothing:antialiased;min-height:100vh;padding-bottom:76px;
  }
  .agg *{box-sizing:border-box}
  .agg .wrap{max-width:920px;margin:0 auto;padding:0 24px}
  .agg .mono{font-family:var(--font-u-mono),monospace;text-transform:uppercase;letter-spacing:.22em;font-size:12px;color:var(--grey)}
  .agg .serif{font-family:var(--font-u-serif),serif}
  .agg section{padding:72px 0;border-bottom:1px solid var(--line)}
  .agg h1{font-family:var(--font-u-sans),sans-serif;font-weight:800;font-size:clamp(42px,8.6vw,84px);line-height:.95;letter-spacing:-.025em;text-transform:uppercase;margin:18px 0}
  .agg h2{font-family:var(--font-u-sans),sans-serif;font-weight:800;font-size:clamp(28px,4.6vw,46px);line-height:1;letter-spacing:-.02em;text-transform:uppercase;margin-bottom:28px}
  .agg p{font-size:17px;color:#D9D4C9}
  .agg .accent{color:var(--accent)}

  .agg .btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:10px;font-family:var(--font-u-sans),sans-serif;font-weight:600;font-size:16px;padding:16px 26px;border-radius:2px;text-decoration:none;cursor:pointer;border:1.5px solid transparent;transition:transform .18s ease,box-shadow .18s ease,background .18s ease,border-color .18s ease}
  .agg .btn .arw{display:inline-block;transition:transform .18s ease}
  .agg .btn:hover .arw{transform:translateX(5px)}
  .agg .btn-primary{background:var(--accent);color:#fff;box-shadow:0 6px 20px rgba(188,75,43,.28);animation:aggPulseGlow 2.6s ease-in-out infinite}
  .agg .btn-primary:hover{background:#a53f22;transform:translateY(-2px);box-shadow:0 12px 30px rgba(188,75,43,.5);animation:none}
  @keyframes aggPulseGlow{0%,100%{box-shadow:0 6px 20px rgba(188,75,43,.25)}50%{box-shadow:0 8px 30px rgba(188,75,43,.5)}}
  .agg .btn-ghost{background:rgba(239,235,226,.03);color:var(--paper);border-color:var(--accent)}
  .agg .btn-ghost:hover{background:rgba(188,75,43,.12);border-color:var(--accent);transform:translateY(-2px);box-shadow:0 8px 22px rgba(0,0,0,.35)}
  .agg .btn-row{display:flex;flex-wrap:wrap;gap:14px;margin-top:32px}
  @media(prefers-reduced-motion:reduce){.agg .btn-primary{animation:none}}

  .agg .cta-cards{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:34px}
  .agg .cta-card{border:1px solid var(--line);padding:22px;display:flex;flex-direction:column;gap:14px}
  .agg .cta-card .btn{width:100%}
  .agg .cta-cap{font-family:var(--font-u-serif),serif;font-size:18px;line-height:1.3;color:var(--paper)}
  .agg .cta-cap.accent-cap{color:#F0C9A8}
  .agg .cta-sub{font-family:var(--font-u-mono),monospace;font-size:11px;letter-spacing:.08em;color:var(--grey);text-transform:uppercase}
  .agg .seats-cap{color:var(--paper)}
  .agg .seats-cap b{color:var(--accent)}
  @media(max-width:620px){.agg .cta-cards{grid-template-columns:1fr}}

  .agg .hero{padding-top:clamp(90px,15vh,168px)}
  .agg .hero h1{margin-top:26px}
  .agg .hero .lead{margin-top:24px}
  .agg .facts{font-family:var(--font-u-mono),monospace;font-size:13px;letter-spacing:.08em;color:var(--paper);margin-top:26px;padding-top:20px;border-top:1px solid var(--line);display:inline-block}
  .agg .lead{font-size:clamp(18px,2.4vw,21px);color:#D9D4C9;max-width:640px;margin-top:6px}

  .agg .marks{display:flex;gap:10px;align-items:center}
  .agg .mk{width:16px;height:16px}

  .agg .quote{padding:96px 0}
  .agg .quote blockquote{font-family:var(--font-u-serif),serif;font-style:italic;font-weight:400;font-size:clamp(24px,4.2vw,38px);line-height:1.3;max-width:760px}
  .agg .quote .sig{margin-top:22px;font-family:var(--font-u-mono),monospace;font-size:12px;letter-spacing:.18em;color:var(--grey);text-transform:uppercase}

  .agg .qi{padding:72px 0;background:var(--bg-2)}
  .agg .qi-card{display:grid;grid-template-columns:0.9fr 1.3fr;align-items:center;gap:20px}
  .agg .qi-visual{display:flex;align-items:center;justify-content:center;min-height:240px;padding:28px}
  .agg .qi-text{padding:20px 8px}
  .agg .qi-text .k{font-family:var(--font-u-mono),monospace;font-size:12px;letter-spacing:.16em;color:var(--accent);text-transform:uppercase;margin-bottom:16px}
  .agg .qi-title{font-family:var(--font-u-sans),sans-serif;font-weight:800;font-size:clamp(24px,3.8vw,38px);line-height:1;letter-spacing:-.02em;text-transform:uppercase;margin-bottom:18px}
  .agg .qi-title .accent{color:var(--accent)}
  .agg .qi-text blockquote{font-family:var(--font-u-serif),serif;font-style:italic;font-weight:400;font-size:clamp(18px,2.4vw,24px);line-height:1.4;color:#C9C4B9;padding-left:18px;border-left:2px solid var(--accent)}
  @media(max-width:620px){.agg .qi-card{grid-template-columns:1fr}.agg .qi-visual{min-height:160px}}

  .agg .cmp .intro{max-width:680px;margin-bottom:38px;font-size:18px}
  .agg .cmp-cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:stretch}
  .agg .cmp-col{padding:30px;border:1px solid var(--line);display:flex;flex-direction:column}
  .agg .cmp-col.bad{background:rgba(188,75,43,.06);border-color:rgba(188,75,43,.28)}
  .agg .cmp-col.good{background:rgba(127,160,122,.06);border-color:rgba(127,160,122,.30)}
  .agg .cmp-col h3{font-family:var(--font-u-serif),serif;font-weight:600;font-size:20px;line-height:1.25;margin-bottom:20px}
  .agg .cmp-col.bad h3{color:#D96A46}
  .agg .cmp-col.good h3{color:#93B98C}
  .agg .cmp-col ul{list-style:none;display:grid;gap:13px;margin-bottom:26px}
  .agg .cmp-col .btn{width:100%;margin-top:auto}
  .agg .btn-good{background:#7FA07A;color:#16181A;box-shadow:0 6px 20px rgba(127,160,122,.28);animation:aggPulseGood 2.6s ease-in-out infinite}
  .agg .btn-good:hover{background:#8fb089;transform:translateY(-2px);box-shadow:0 12px 30px rgba(127,160,122,.5);animation:none}
  @keyframes aggPulseGood{0%,100%{box-shadow:0 6px 20px rgba(127,160,122,.25)}50%{box-shadow:0 8px 30px rgba(127,160,122,.5)}}
  .agg .btn-dead{background:rgba(138,134,129,.08);color:var(--grey);border-color:var(--line);cursor:not-allowed;box-shadow:none;opacity:.7}
  .agg .cmp-col li{position:relative;padding-left:26px;font-size:15.5px;line-height:1.45;color:#E4DFD3}
  .agg .cmp-col li::before{position:absolute;left:0;top:0;font-family:var(--font-u-mono),monospace;font-weight:500;font-size:16px}
  .agg .cmp-col.bad li::before{content:"–";color:#D96A46}
  .agg .cmp-col.good li::before{content:"+";color:#93B98C}
  @media(max-width:640px){.agg .cmp-cols{grid-template-columns:1fr}.agg .cmp-col{padding:24px}}

  .agg .hosts{display:grid;grid-template-columns:1fr 1fr;gap:24px}
  .agg .host{border:1px solid var(--line);padding:26px}
  .agg .host .ph{aspect-ratio:1/1;border:1.5px dashed var(--accent);border-radius:2px;display:flex;align-items:center;justify-content:center;color:var(--grey);font-family:var(--font-u-mono),monospace;font-size:11px;letter-spacing:.12em;text-align:center;margin-bottom:20px;overflow:hidden}
  .agg .host .ph.ph--photo{border:none;padding:0}
  .agg .host .ph img{width:100%;height:100%;object-fit:cover;object-position:54% 42%;display:block}
  .agg .host h3{font-family:var(--font-u-serif),serif;font-size:24px;font-weight:600}
  .agg .host .role{color:var(--accent);font-size:14px;margin:4px 0 14px}
  .agg .host ul{padding-left:18px}
  .agg .host li{font-size:15px;color:#D9D4C9;margin-bottom:6px}
  .agg .host .ig{display:inline-flex;align-items:center;gap:7px;margin-top:16px;color:var(--grey);font-family:var(--font-u-mono),monospace;font-size:12px;letter-spacing:.04em;text-decoration:none;transition:color .16s ease}
  .agg .host .ig svg{width:15px;height:15px;stroke:currentColor;fill:none;flex:0 0 auto}
  .agg .host .ig:hover{color:var(--accent)}
  .agg .paper .host .ig{color:#6E6A64}
  .agg .paper .host .ig:hover{color:var(--accent)}

  .agg .hosts-sec{background:var(--bg-2)}

  .agg .testcta{text-align:center}
  .agg .testcta .tc-kicker{font-family:var(--font-u-mono),monospace;font-size:12px;letter-spacing:.18em;color:var(--accent);text-transform:uppercase;margin-bottom:16px}
  .agg .testcta h2{max-width:720px;margin:0 auto 18px}
  .agg .testcta .tc-lead{font-size:17px;max-width:600px;margin:0 auto}
  .agg .testcta .btn-row{justify-content:center;margin-top:28px}
  .agg .testcta .tc-sub{font-family:var(--font-u-mono),monospace;font-size:11px;letter-spacing:.1em;color:var(--grey);text-transform:uppercase;margin-top:16px}

  .agg .outcome .o-kicker{font-family:var(--font-u-mono),monospace;font-size:12px;letter-spacing:.18em;color:var(--accent);text-transform:uppercase;margin-bottom:16px}
  .agg .outcome .o-intro{max-width:680px;margin-bottom:34px;font-size:17px}
  .agg .outcome .o-rows{display:grid}
  .agg .outcome .o-row{display:grid;grid-template-columns:1fr 40px 1fr;align-items:center;gap:16px;padding:20px 0;border-top:1px solid rgba(28,30,34,.12)}
  .agg .outcome .o-row:last-child{border-bottom:1px solid rgba(28,30,34,.12)}
  .agg .outcome .o-was{color:var(--grey);font-size:16px;line-height:1.4}
  .agg .outcome .o-arrow{color:var(--accent);text-align:center;font-family:var(--font-u-mono),monospace;font-size:20px}
  .agg .outcome .o-now{color:var(--accent);font-weight:600;font-size:16px;line-height:1.4}
  @media(max-width:640px){
    .agg .outcome .o-row{grid-template-columns:1fr;gap:6px;padding:16px 0}
    .agg .outcome .o-arrow{text-align:left;transform:rotate(90deg);width:20px}
  }

  .agg .terms{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--line);border:1px solid var(--line);margin-top:8px}
  .agg .terms .t{background:var(--bg);padding:24px}
  .agg .terms .k{font-family:var(--font-u-mono),monospace;font-size:11px;letter-spacing:.14em;color:var(--grey);text-transform:uppercase}
  .agg .terms .v{font-family:var(--font-u-serif),serif;font-size:22px;margin-top:8px}
  .agg .price-note{font-size:14px;color:var(--grey);margin-top:6px}
  .agg .placeholder{border:1.5px dashed var(--accent);padding:2px 8px;border-radius:2px;color:var(--grey);font-size:13px;font-family:var(--font-u-mono),monospace}
  .agg .seats{margin-top:22px;font-family:var(--font-u-mono),monospace;font-size:13px;letter-spacing:.06em;color:var(--paper)}
  .agg .seats b{color:var(--accent)}

  .agg .faq-wrap{max-width:760px}
  .agg .faq details{border-top:1px solid var(--line)}
  .agg .faq details:last-child{border-bottom:1px solid var(--line)}
  .agg .faq summary{list-style:none;cursor:pointer;padding:16px 0;display:flex;justify-content:space-between;align-items:baseline;gap:16px;font-family:var(--font-u-serif),serif;font-size:17px;color:var(--paper)}
  .agg .faq summary::-webkit-details-marker{display:none}
  .agg .faq summary::after{content:"+";color:var(--accent);font-family:var(--font-u-mono),monospace;font-size:20px;line-height:1}
  .agg .faq details[open] summary::after{content:"–"}
  .agg .faq details p{padding:0 0 18px;margin:0;font-size:15px;line-height:1.5;color:#C9C4B9;max-width:640px}

  .agg .final{text-align:center;padding:96px 0}
  .agg .final h2{margin-bottom:14px}
  .agg .manager{margin-top:26px}
  .agg .manager a{color:var(--paper);text-decoration:underline;text-underline-offset:4px;text-decoration-color:var(--accent)}

  .agg footer{padding:40px 0;text-align:center;color:var(--grey);font-family:var(--font-u-mono),monospace;font-size:11px;letter-spacing:.14em;text-transform:uppercase}

  .agg section.paper{background:var(--paper);color:#1C1E22;border-bottom-color:rgba(28,30,34,.12)}
  .agg .paper .mono{color:#6E6A64}
  .agg .paper p{color:#3E4247}
  .agg .paper h2,.agg .paper h3{color:#1C1E22}
  .agg .paper.qi{background:var(--paper)}
  .agg .paper .qi-text .k{color:var(--accent)}
  .agg .paper .qi-title{color:#1C1E22}
  .agg .paper .qi-title .accent{color:var(--accent)}
  .agg .paper .qi-text blockquote{color:#4A4D52;border-left-color:var(--accent)}
  .agg .paper .qi-text blockquote .accent{color:var(--accent)}
  .agg .paper .qi-visual svg > path:first-of-type{fill:#1C1E22}
  .agg .paper .qi-visual svg > path:nth-of-type(2){stroke:#1C1E22}
  .agg .paper .host{border-color:rgba(28,30,34,.14)}
  .agg .paper .host .ph{border-color:var(--accent);color:#6E6A64}
  .agg .paper .host .role{color:var(--accent)}
  .agg .paper .host li{color:#3E4247}
  .agg .paper.faq details{border-top-color:rgba(28,30,34,.14)}
  .agg .paper.faq details:last-child{border-bottom-color:rgba(28,30,34,.14)}
  .agg .paper.faq summary{color:#1C1E22}
  .agg .paper.faq summary::after{color:var(--accent)}
  .agg .paper.faq details p{color:#4A4D52}

  .agg .sticky{position:fixed;left:0;right:0;bottom:0;background:var(--bg-2);border-top:1px solid var(--line);padding:12px 16px;display:flex;gap:10px;z-index:50}
  .agg .sticky .btn{flex:1;padding:14px}
  @media(min-width:760px){.agg .sticky{display:none}.agg{padding-bottom:0}}
  @media(max-width:620px){
    .agg .hosts,.agg .terms{grid-template-columns:1fr}
    .agg section{padding:56px 0}
  }
`;

// Все заявки идут в WhatsApp. В каждую кнопку подставляем готовое сообщение
// от первого лица — своя формулировка под смысл кнопки, чтобы по тексту было
// видно, с какой кнопки написал человек.
const WA_PHONE = "77019796928";
function wa(msg: string) {
  return `https://wa.me/${WA_PHONE}?text=${encodeURIComponent(msg)}`;
}

export default function SredaPage() {
  return (
    <div className={`agg ${aggFontVars}`}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* HERO */}
      <section className="hero">
        <div className="wrap">
          <div className="marks" style={{ marginBottom: 18 }}>
            <svg className="mk" viewBox="0 0 16 16">
              <circle cx="8" cy="8" r="7" fill="none" stroke="#EFEBE2" strokeWidth="1.5" />
              <path d="M8 1 a7 7 0 0 1 0 14 z" fill="#BC4B2B" />
            </svg>
            <span className="mono">SREDA · Астана · 14 августа</span>
          </div>
          <h1>
            Агрессия
            <br />
            как <span className="accent">ресурс</span>
          </h1>
          <p className="lead">
            Мы не продаём мотивацию и не обещаем «волшебную таблетку». За один живой день мы даём
            среду, в которой ваша агрессия становится энергией вместо взрыва или паралича.
          </p>
          <div className="cta-cards">
            <div className="cta-card">
              <div className="cta-cap">Ещё не уверены, что это про вас?</div>
              <a className="btn btn-ghost" href="/sreda/quiz">
                Пройти тест <span className="arw">→</span>
              </a>
              <div className="cta-sub">Бесплатно · 2 минуты</div>
            </div>
            <div className="cta-card">
              <div className="cta-cap accent-cap">Научитесь превращать агрессию в силу</div>
              <a className="btn btn-primary" href={wa("Здравствуйте! Хочу занять место на SREDA 14 августа.")}>
                Занять место <span className="arw">→</span>
              </a>
              <div className="cta-sub">Участие 50 000 ₸ · предоплата 25 000 ₸ закрепляет место</div>
              <div className="cta-sub seats-cap">
                Осталось <b>14 из 30</b> мест
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUOTE + IMAGE */}
      <section className="qi paper">
        <div className="wrap">
          <div className="qi-card">
            <div className="qi-visual">
              <svg width="170" height="170" viewBox="0 0 150 150" fill="none" role="img" aria-label="SREDA">
                <path d="M69 13 A62 62 0 0 0 69 137 Z" fill="#EFEBE2" />
                <path d="M81 13 A62 62 0 0 1 81 137" fill="none" stroke="#EFEBE2" strokeWidth="5" />
                <rect x="72" y="2" width="6" height="146" fill="#BC4B2B" />
              </svg>
            </div>
            <div className="qi-text">
              <h3 className="qi-title">
                Агрессия — это <span className="accent">не про разрушение</span>
              </h3>
              <blockquote>
                Это энергия, которая защищает ваши границы, даёт силу говорить прямо и двигает вас к
                тому, что важно. <span className="accent">Подавленная агрессия</span> найдёт выход
                через разрушение отношений, бизнеса и себя. Присвоенная станет вашей{" "}
                <span className="accent">опорой</span>.
              </blockquote>
            </div>
          </div>
        </div>
      </section>

      {/* COMPARISON */}
      <section className="cmp">
        <div className="wrap">
          <h2>Две версии одной <span className="accent">жизни</span></h2>
          <p className="intro">
            Когда агрессия подавляется, она превращается в тревогу, прокрастинацию, самокритику и
            хроническую усталость. Один день, чтобы вернуть ей естественное место.
          </p>

          <div className="cmp-cols">
            <div className="cmp-col bad">
              <h3>Пока агрессия подавлена, вы:</h3>
              <ul>
                <li>откладываете сложные разговоры и решения</li>
                <li>думаете вместо того, чтобы действовать</li>
                <li>соглашаетесь, когда хотите отказаться</li>
                <li>боитесь поднять цену и часто недозарабатываете</li>
                <li>копите обиды вместо того, чтобы говорить прямо</li>
                <li>незаметно теряете деньги, энергию и уважение к себе</li>
                <li>срываетесь на близких, а не на причине</li>
              </ul>
              <span className="btn btn-dead" aria-disabled="true">
                Оставить как есть
              </span>
            </div>
            <div className="cmp-col good">
              <h3>Когда агрессия становится вашей силой, вы:</h3>
              <ul>
                <li>инициируете сложные разговоры и требуете ясности</li>
                <li>защищаете свои интересы без чувства вины</li>
                <li>прямо просите то, что вам действительно нужно</li>
                <li>выдерживаете конфликт, не разрушая отношения</li>
                <li>принимаете решения вовремя и доводите начатое до конца</li>
                <li>направляете энергию в действия, бизнес и отношения, а не против себя</li>
              </ul>
              <a className="btn btn-good" href={wa("Здравствуйте! Хочу прийти на SREDA 14 августа и вернуть себе силу.")}>
                Получить силу <span className="arw">→</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* TEST CTA */}
      <section className="testcta paper">
        <div className="wrap">
          <div className="tc-kicker">Бесплатный тест · 2 минуты</div>
          <h2>
            Какой у вас уровень <span className="accent">агрессии</span> и потери энергии сейчас?
          </h2>
          <p className="tc-lead">
            8 бытовых ситуаций — и вы увидите, куда сейчас уходит ваша злость: в молчание, во взрыв,
            в уход от разговора или в силу, которая вас защищает. Это не диагноз, а зеркало.
          </p>
          <div className="btn-row">
            <a className="btn btn-primary" href="/sreda/quiz">
              Пройти тест <span className="arw">→</span>
            </a>
          </div>
          <div className="tc-sub">Анонимно · Без правильных ответов</div>
        </div>
      </section>

      {/* HOSTS */}
      <section className="hosts-sec">
        <div className="wrap">
          <h2>
            Кто <span className="accent">ведёт</span>
          </h2>
          <div className="hosts">
            <div className="host">
              <div className="ph ph--photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/tanat.jpg" alt="Танат — методология, групповая терапия" />
              </div>
              <h3>Танат Сарсенов</h3>
              <div className="role">Методология, групповая терапия</div>
              <ul>
                <li>Психолог, гештальт-терапевт МГИ, групповой терапевт</li>
                <li>CEPMLP, University of Dundee</li>
                <li>Учредитель производственной компании Metako</li>
              </ul>
              <a
                className="ig"
                href="https://instagram.com/tanat.sars"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Таната"
              >
                <svg viewBox="0 0 24 24" strokeWidth="1.6">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
                </svg>
                @tanat.sars
              </a>
            </div>
            <div className="host">
              <div className="ph ph--photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/arslan.jpg" alt="Арслан — работа с предпринимателями" />
              </div>
              <h3>Арслан Айнакулов</h3>
              <div className="role">Развитие проекта, практическая часть</div>
              <ul>
                <li>МГИ — 2 ступень гештальт-терапии</li>
                <li>Серийный предприниматель</li>
                <li>Провожу закрытые группы предпринимателей</li>
              </ul>
              <a
                className="ig"
                href="https://instagram.com/arslanainakulov"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Арслана"
              >
                <svg viewBox="0 0 24 24" strokeWidth="1.6">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
                </svg>
                @arslanainakulov
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* OUTCOME — было → стало */}
      <section className="outcome paper">
        <div className="wrap">
          <div className="o-kicker">Итог</div>
          <h2>
            Куда вы приходите и что <span className="accent">забираете</span>
          </h2>
          <p className="o-intro">
            Неизбежный процесс запустится после тренинга. Не потому что понято головой, а потому что
            прожито через личный опыт.
          </p>
          <div className="o-rows">
            {[
              ["Копите раздражение и срываетесь", "Агрессия стала энергией и опорой"],
              ["Молчите, чтобы не спорить", "Говорите прямо, не разрушая отношений"],
              ["Не понимаете, чего хотите", "Ясно чувствуете свои желания и границы"],
              ["Держитесь на силе воли", "Живучесть, которую не выбить из седла"],
              ["Один на один со всем", "За спиной группа, которая знает вас настоящим"],
            ].map(([was, now], i) => (
              <div className="o-row" key={i}>
                <div className="o-was">{was}</div>
                <div className="o-arrow">→</div>
                <div className="o-now">{now}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TERMS */}
      <section>
        <div className="wrap">
          <h2>
            Формат и <span className="accent">условия</span>
          </h2>
          <div className="terms">
            <div className="t">
              <div className="k">Дата и время</div>
              <div className="v">14 августа · 11:00–18:00</div>
            </div>
            <div className="t">
              <div className="k">Место</div>
              <div className="v">
                <span className="placeholder">адрес предоставится после внесения предоплаты</span>
              </div>
            </div>
            <div className="t">
              <div className="k">Формат</div>
              <div className="v">80% практики, 20% теории</div>
            </div>
            <div className="t">
              <div className="k">Участники</div>
              <div className="v">
                Зрелые, готовые люди, которые сталкиваются с вызовами в бизнесе, на работе, в семье и
                личной жизни
              </div>
            </div>
            <div className="t">
              <div className="k">Стоимость</div>
              <div className="v">50 000 ₸</div>
              <div className="price-note">
                предоплата 25 000 ₸ фиксирует место · 25 000 ₸ в день тренинга
              </div>
            </div>
          </div>
          <div className="seats">
            Осталось <b>14 из 30</b> мест
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="faq paper">
        <div className="wrap faq-wrap">
          <h2>
            Вопросы и <span className="accent">ответы</span>
          </h2>
          <details>
            <summary>Нужна ли подготовка или опыт?</summary>
            <p>
              Нет. Ничего не нужно читать или готовить заранее — приходите как есть. Всё, что важно,
              происходит в этот день, в группе.
            </p>
          </details>
          <details>
            <summary>Это терапия? Меня будут «разбирать» при всех?</summary>
            <p>
              Нет. Это живой практический день, а не лечение. Вы участвуете ровно настолько, насколько
              готовы — никого не заставляют и не выставляют напоказ.
            </p>
          </details>
          <details>
            <summary>Насколько это безопасно и конфиденциально?</summary>
            <p>
              Группа закрытая, всё сказанное остаётся внутри. Ведут двое: за безопасностью и этикой
              следит психотерапевт.
            </p>
          </details>
          <details>
            <summary>Как оплатить и что с предоплатой?</summary>
            <p>
              Участие 50 000 ₸: предоплата 25 000 ₸ закрепляет за вами место, остаток 25 000 ₸ — в
              день тренинга. Оплата и все вопросы — через WhatsApp.
            </p>
          </details>
          <details>
            <summary>Сколько человек в группе?</summary>
            <p>
              До 30 участников. Мест немного намеренно — чтобы каждый успел поработать и был услышан.
            </p>
          </details>
          <details>
            <summary>Что взять с собой?</summary>
            <p>Только удобную одежду и готовность включиться. Всё остальное — наша забота.</p>
          </details>
        </div>
      </section>

      {/* FINAL */}
      <section className="final">
        <div className="wrap">
          <h2>
            14 августа вы либо снова сдержитесь —
            <br />
            либо попробуете <span className="accent">иначе</span>
          </h2>
          <p>Мест ограничено. Предоплата фиксирует ваше.</p>
          <div className="btn-row" style={{ justifyContent: "center" }}>
            <a className="btn btn-primary" href={wa("Здравствуйте! Хочу оплатить участие в SREDA 14 августа.")}>
              Оплатить участие
            </a>
            <a className="btn btn-ghost" href="/sreda/quiz">
              Сначала пройти квиз
            </a>
          </div>
          <div className="manager">
            <span className="mono">Остались вопросы?</span> &nbsp;{" "}
            <a href={wa("Здравствуйте! У меня есть вопрос по SREDA 14 августа.")}>
              Написать менеджеру в WhatsApp
            </a>
          </div>
        </div>
      </section>

      <footer>SREDA · Совет Директоров · Астана · 2026</footer>

      {/* STICKY MOBILE CTA */}
      <div className="sticky">
        <a className="btn btn-ghost" href="/sreda/quiz">
          Пройти тест
        </a>
        <a className="btn btn-primary" href={wa("Здравствуйте! Хочу забронировать место на SREDA 14 августа.")}>
          Занять место
        </a>
      </div>
    </div>
  );
}
