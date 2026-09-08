# Forum Group

Монорепо для проекта **FORUM GROUP** (концепция «Орбита», Астана 2026).

- `apps/public` — публичный лендинг (`forumgroups.kz`)
- `apps/members` — закрытый портал участников (`app.forumgroups.kz`)
- `packages/brand` — токены, шрифты, лого, Tailwind preset

## Запуск (этап 1 — каркас)

```bash
nvm use 20
pnpm install
pnpm dev
```

→ `http://localhost:3000`

## Стек

Next.js 14 · TypeScript · Tailwind · pnpm workspaces. Деплой — Vercel.

## Договоры (MVP)

Локальный запуск, схема данных и ограничения: [docs/CONTRACTS_MVP.md](docs/CONTRACTS_MVP.md).
