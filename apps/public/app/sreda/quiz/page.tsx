import type { Metadata } from "next";
import { aggFontVars } from "../fonts";
import { Quiz } from "./Quiz";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.forumgroups.kz"),
  title: "SREDA — Тест: какая у вас агрессия",
  description:
    "Бесплатный тест из 8 бытовых ситуаций. В конце — честное описание вашего профиля агрессии. Не диагноз, а зеркало.",
  alternates: { canonical: "/sreda/quiz" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Какая у вас агрессия?",
    description: "8 ситуаций — и честное описание вашего профиля агрессии.",
    url: "/sreda/quiz",
    siteName: "SREDA",
    locale: "ru_RU",
    type: "website",
  },
};

const CSS = `
  .quizroot{
    --bg:#1C1E22;--bg-2:#16181A;--paper:#EFEBE2;--accent:#BC4B2B;
    --grey:#8A8681;--line:rgba(239,235,226,.12);--good:#7FA07A;
    background:var(--bg);color:var(--paper);
    font-family:var(--font-u-sans),sans-serif;line-height:1.6;
    -webkit-font-smoothing:antialiased;min-height:100vh;
  }
  .quizroot *{box-sizing:border-box}
  .quizroot .mono{font-family:var(--font-u-mono),monospace;text-transform:uppercase;letter-spacing:.22em;font-size:12px;color:var(--grey)}
  .quizroot .app{max-width:660px;margin:0 auto;padding:40px 24px 80px;min-height:100vh;display:flex;flex-direction:column}

  .quizroot .top{display:flex;align-items:center;gap:12px;margin-bottom:44px}
  .quizroot .logo{width:26px;height:26px;flex:0 0 auto}
  .quizroot .top .brand{font-family:var(--font-u-mono),monospace;letter-spacing:.24em;font-size:13px}
  .quizroot .top .back{margin-left:auto;font-family:var(--font-u-mono),monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--grey);text-decoration:none}
  .quizroot .top .back:hover{color:var(--paper)}

  .quizroot .btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;font-family:var(--font-u-sans),sans-serif;font-weight:600;font-size:16px;padding:16px 26px;border-radius:2px;text-decoration:none;cursor:pointer;border:1.5px solid transparent;transition:transform .18s ease,box-shadow .18s ease,background .18s ease,border-color .18s ease}
  .quizroot .btn .arw{display:inline-block;transition:transform .18s ease}
  .quizroot .btn:hover .arw{transform:translateX(5px)}
  .quizroot .btn-primary{background:var(--accent);color:#fff;box-shadow:0 6px 20px rgba(188,75,43,.28)}
  .quizroot .btn-primary:hover{background:#a53f22;transform:translateY(-2px);box-shadow:0 12px 30px rgba(188,75,43,.5)}
  .quizroot .btn-ghost{background:rgba(239,235,226,.03);color:var(--paper);border-color:var(--accent)}
  .quizroot .btn-ghost:hover{background:rgba(188,75,43,.12);transform:translateY(-2px)}

  .quizroot .center{flex:1;display:flex;flex-direction:column;justify-content:center}
  .quizroot .kicker{font-family:var(--font-u-mono),monospace;font-size:12px;letter-spacing:.18em;color:var(--accent);text-transform:uppercase;margin-bottom:18px}
  .quizroot h1{font-family:var(--font-u-serif),serif;font-weight:600;font-size:clamp(30px,6vw,46px);line-height:1.08;letter-spacing:-.01em;margin-bottom:20px}
  .quizroot .sub{font-size:18px;color:#D9D4C9;max-width:520px;margin-bottom:14px}
  .quizroot .meta{font-family:var(--font-u-mono),monospace;font-size:12px;letter-spacing:.08em;color:var(--grey);text-transform:uppercase;margin:22px 0 30px;padding-top:18px;border-top:1px solid var(--line)}
  .quizroot .start-btn{align-self:flex-start}

  .quizroot .qback{background:none;border:none;color:var(--grey);font-family:var(--font-u-mono),monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;margin-bottom:18px;padding:4px 0}
  .quizroot .qback:hover{color:var(--paper)}

  .quizroot .progress{margin-bottom:34px}
  .quizroot .progress .lbl{font-family:var(--font-u-mono),monospace;font-size:11px;letter-spacing:.14em;color:var(--grey);text-transform:uppercase;margin-bottom:10px}
  .quizroot .bar{height:3px;background:var(--line);border-radius:2px;overflow:hidden}
  .quizroot .bar > i{display:block;height:100%;background:var(--accent);width:0;transition:width .35s ease}

  .quizroot .q-scenario{font-family:var(--font-u-mono),monospace;font-size:11px;letter-spacing:.14em;color:var(--accent);text-transform:uppercase;margin-bottom:14px}
  .quizroot .q-title{font-family:var(--font-u-serif),serif;font-weight:600;font-size:clamp(22px,3.6vw,30px);line-height:1.2;margin-bottom:28px}
  .quizroot .options{display:grid;gap:12px}
  .quizroot .opt{text-align:left;background:var(--bg-2);border:1px solid var(--line);color:var(--paper);font-family:var(--font-u-sans),sans-serif;font-size:16px;line-height:1.45;padding:18px 20px;border-radius:2px;cursor:pointer;transition:border-color .15s ease,background .15s ease,transform .1s ease}
  .quizroot .opt:hover{border-color:var(--accent);background:rgba(188,75,43,.07)}
  .quizroot .opt:active{transform:scale(.995)}
  .quizroot .opt.sel{border-color:var(--accent);background:rgba(188,75,43,.12)}

  .quizroot .res-tag{font-family:var(--font-u-mono),monospace;font-size:11px;letter-spacing:.16em;color:var(--grey);text-transform:uppercase;margin-bottom:14px}
  .quizroot .res-name{font-family:var(--font-u-serif),serif;font-weight:600;font-size:clamp(30px,6vw,48px);line-height:1.05;margin-bottom:8px}
  .quizroot .res-name.kop,.quizroot .res-name.vzr,.quizroot .res-name.izb{color:var(--accent)}
  .quizroot .res-name.opora{color:var(--good)}
  .quizroot .res-lede{font-size:15px;color:var(--grey);margin-bottom:24px}
  .quizroot .res-desc{font-size:17px;color:#E4DFD3;margin-bottom:22px}
  .quizroot .res-do{border-left:2px solid var(--accent);padding:4px 0 4px 18px;margin-bottom:32px}
  .quizroot .res-do .h{font-family:var(--font-u-mono),monospace;font-size:11px;letter-spacing:.14em;color:var(--accent);text-transform:uppercase;margin-bottom:8px}
  .quizroot .res-do p{font-size:16px;color:#D9D4C9}
  .quizroot .res-cta{display:flex;flex-wrap:wrap;gap:14px;margin-bottom:26px}
  .quizroot .mix{display:grid;gap:8px;margin-bottom:8px}
  .quizroot .mix .row{display:grid;grid-template-columns:120px 1fr 34px;align-items:center;gap:12px;font-size:13px;color:var(--grey)}
  .quizroot .mix .track{height:6px;background:var(--line);border-radius:3px;overflow:hidden}
  .quizroot .mix .track > i{display:block;height:100%;background:var(--grey)}
  .quizroot .mix .row.top .track > i{background:var(--accent)}
  .quizroot .mix .row.top{color:var(--paper)}

  @media(max-width:600px){.quizroot .res-cta .btn{width:100%}}
`;

export default function SredaQuizPage() {
  return (
    <div className={`quizroot ${aggFontVars}`}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <Quiz />
    </div>
  );
}
