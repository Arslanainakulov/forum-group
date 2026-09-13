"use client";

import { FormEvent, useState } from "react";
import { trackBoardEvent } from "./analytics";

export function ApplyForm() {
  const [started, setStarted] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setState("sending");
    try {
      const response = await fetch("/api/board-application", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error("send_failed");
      trackBoardEvent("form_submit");
      setState("done");
      form.reset();
    } catch {
      setState("error");
    }
  }

  const input = "mt-2 w-full rounded-none border border-line bg-ink px-4 py-3 font-sans text-paper outline-none focus:border-brass";
  return <div id="apply-form" className="border border-line bg-ink p-6 md:p-8 scroll-mt-24">
    <h3 className="font-serif text-[28px] leading-tight text-paper">Оставить контакт</h3>
    <p className="mt-3 font-sans text-[15px] leading-relaxed text-sand">Не пишете в мессенджеры — оставьте контакт, напишу сам.</p>
    {state === "done" ? <p role="status" className="mt-8 font-sans text-sand">Принято. Напишу в течение дня.</p> : <form onSubmit={submit} className="mt-8 space-y-5">
      <div><label htmlFor="board-name" className="font-mono text-caption text-mute">Имя</label><input id="board-name" name="name" type="text" required maxLength={100} autoComplete="name" onFocus={() => { if (!started) { setStarted(true); trackBoardEvent("form_start"); } }} className={input} /></div>
      <div><label htmlFor="board-business" className="font-mono text-caption text-mute">Бизнес / сфера</label><input id="board-business" name="business" type="text" required maxLength={150} className={input} /></div>
      <div><label htmlFor="board-contact" className="font-mono text-caption text-mute">Телефон или Telegram</label><input id="board-contact" name="contact" type="text" required maxLength={100} autoComplete="tel" className={input} /></div>
      <div><label htmlFor="board-question" className="font-mono text-caption text-mute">Какой вопрос сейчас стоит дороже всего <span className="normal-case">(необязательно)</span></label><textarea id="board-question" name="question" maxLength={300} rows={3} className={input} /></div>
      <div className="absolute left-[-9999px]" aria-hidden="true"><label htmlFor="board-website">Сайт</label><input id="board-website" name="website" type="text" tabIndex={-1} autoComplete="off" /></div>
      <label className="flex items-start gap-3 font-sans text-[13px] leading-relaxed text-mute"><input type="checkbox" name="consent" value="yes" required className="mt-1 accent-[#a8874b]" /><span>Согласен на обработку персональных данных согласно <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">политике конфиденциальности</a>.</span></label>
      {state === "error" && <p role="alert" className="font-sans text-[14px] text-sand">Не удалось отправить. Попробуйте позже или напишите в WhatsApp.</p>}
      <button type="submit" disabled={state === "sending"} className="rounded-full bg-brass px-7 py-3 font-sans text-[14px] font-medium text-ink transition-colors hover:bg-[#caa162] disabled:opacity-60">{state === "sending" ? "Отправляем…" : "Оставить заявку"}</button>
    </form>}
  </div>;
}
