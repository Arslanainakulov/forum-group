"use client";

import { useState } from "react";

// Телефон события в WhatsApp (пока общий ассистентский номер сайта).
const WA_PHONE = "77762773055";

const ROLES = ["Предприниматель", "Руководитель", "Другое"];
const SOURCES = ["Instagram", "Реклама", "Рекомендация", "Партнёр", "Другое"];

const label =
  "font-[family-name:var(--font-sreda-mono)] text-[10px] tracking-[0.22em] uppercase text-[#5A5C5E]";
const field =
  "mt-3 w-full border border-[#16181A]/25 bg-transparent px-4 py-3.5 font-sans text-[16px] text-[#16181A] placeholder:text-[#5A5C5E]/70 focus:border-[#BC4B2B] focus:outline-none transition-colors";

function utmSuffix(): string {
  if (typeof window === "undefined") return "";
  const p = new URLSearchParams(window.location.search);
  const parts = ["utm_source", "utm_medium", "utm_campaign"]
    .map((k) => (p.get(k) ? `${k}=${p.get(k)}` : null))
    .filter(Boolean);
  return parts.length ? ` [${parts.join(", ")}]` : "";
}

export function ApplyForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [source, setSource] = useState("");

  const valid = name.trim() && phone.trim() && role && source;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const text =
      `Здравствуйте! Хочу на событие 14.08 „Конфликт без разрушения“.` +
      ` Имя: ${name.trim()}. Телефон: ${phone.trim()}.` +
      ` Роль: ${role}. Источник: ${source}.${utmSuffix()}`;
    window.location.href = `https://wa.me/${WA_PHONE}?text=${encodeURIComponent(
      text,
    )}`;
  }

  return (
    <form onSubmit={submit} className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-6">
      <div className="sm:col-span-2">
        <label htmlFor="s-name" className={label}>
          Имя *
        </label>
        <input
          id="s-name"
          className={field}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Как к вам обращаться"
          required
        />
      </div>

      <div>
        <label htmlFor="s-phone" className={label}>
          Телефон (WhatsApp) *
        </label>
        <input
          id="s-phone"
          type="tel"
          inputMode="tel"
          className={field}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+7 ___ ___ __ __"
          required
        />
      </div>

      <div>
        <label htmlFor="s-role" className={label}>
          Роль *
        </label>
        <select
          id="s-role"
          className={field}
          value={role}
          onChange={(e) => setRole(e.target.value)}
          required
        >
          <option value="" disabled>
            Выберите
          </option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="s-source" className={label}>
          Откуда узнали *
        </label>
        <select
          id="s-source"
          className={field}
          value={source}
          onChange={(e) => setSource(e.target.value)}
          required
        >
          <option value="" disabled>
            Выберите
          </option>
          {SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="sm:col-span-2 mt-2">
        <button
          type="submit"
          disabled={!valid}
          className="w-full sm:w-auto inline-flex items-center justify-center bg-[#16181A] px-10 py-4 font-[family-name:var(--font-sreda-head)] font-bold text-[15px] tracking-[0.08em] uppercase text-[#EFEBE2] hover:bg-[#BC4B2B] transition-colors duration-200 disabled:opacity-40 disabled:hover:bg-[#16181A]"
        >
          Записаться → WhatsApp
        </button>
        <p className="mt-4 font-sans text-[13px] leading-[1.5] text-[#5A5C5E]">
          После отправки откроется WhatsApp с готовым текстом. Оплата —
          вручную, подтвердим бронь в переписке.
        </p>
      </div>
    </form>
  );
}
