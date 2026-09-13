# MVP договоров

Ветка `feat/contracts-mvp` основана на production кабинета `bb37555` и объединена
с `main` (`daff01a`), чтобы сохранить актуальный публичный сайт. Production не
развёртывался, миграции на Tencent не выполнялись.

## Архитектура

- `apps/public/app/contracts`: `/contracts`, `/contracts/[token]`.
- `apps/public/next.config.mjs`: проксирует только `/api/contracts/*` в кабинет.
- `apps/members/app/admin/contracts`: шаблоны, группы, создание, фиксация, реестр и журнал.
- `apps/members/app/api/contracts/[token]/route.ts`: публичный API с token-scoped доступом.
- `apps/members/server/contracts`: доменные операции, криптография, OTP transport.
- Существующая PostgreSQL/Drizzle, те же организации и права администратора.
- Авторизация кабинета не изменена. После подписи одноразовая ссылка создаёт обычную
  сессию участника и открывает выбранную группу; новый участник сначала задаёт пароль.
  На публичной странице до подписи cookie кабинета не нужна.
- В MVP один клиент-подписант; подписи организатора и eGov/ЭЦП не реализованы.

Маркетинговые маршруты перемещены под `(marketing)` без изменения URL. У договоров
отдельный root layout без Meta Pixel и Webvisor. Переход между root layouts приводит
к полной загрузке страницы, чтобы ранее загруженная аналитика не осталась активной.

## Документ и состояния

Администратор один раз загружает PDF-шаблон до 5 МБ для каждого вида договора.
Шаблоны версионируются и не изменяются: новая загрузка создаёт следующую версию.
Затем администратор выбирает группу и вводит ФИО, ИИН/БИН, телефон, e-mail, адрес и сумму.
Система автоматически присваивает номер `<номер группы>-<порядковый номер>`, рассчитывает
транши 50/25/25 и подставляет данные в PDF. Название, номер и текст вручную не вводятся.
PDF хранится в PostgreSQL в base64; отдельное файловое хранилище на этом этапе не нужно.

Кнопка «Зафиксировать версию и получить ссылку» в транзакции создаёт версию 1,
замораживает реквизиты, сохраняет хеш случайного 256-битного токена и выставляет `sent`.
Это создание приглашения, не фактическая отправка уведомления: ссылку передаёт администратор.
**Ссылка показывается один раз. Скопируйте её до обновления страницы.** В базе нет
открытого токена. Восстановление/перевыпуск ссылки в этот MVP не входит.

- `documentHash`: SHA-256 точных байтов сформированного PDF.
- `snapshotHash`: SHA-256 JSON snapshot, включающего реквизиты, документ и `documentHash`.
- Клиент видит оба хеша и номер версии.
- Изменение имени/телефона профиля не меняет подписанный snapshot.
- Для исправленного договора нужно создать новый черновик; редактирование версий отсутствует.

Состояния в интерфейсе: `Черновик → Отправлен → Просмотрен → Код отправлен → Подписан`.
Неподписанное приглашение истекает через 7 дней (`expired`). В админке просроченность
вычисляется при чтении; при обращении к публичному API статус и событие `expired`
фиксируются в БД. `signed` не истекает, документ остаётся доступен по той же секретной ссылке.

## Коды подтверждения

6 цифр из криптографического генератора, срок 5 минут, повторная отправка не чаще
раза в минуту, максимум 5 выдач и 5 ошибочных проверок на договор. Повторная выдача
не обнуляет счётчик ошибок и заменяет старый код.

В БД хранится HMAC-SHA256 кода, связанный с договором, версией, snapshot hash и телефоном.
Сравнение constant-time; блокировка строки договора сериализует выдачу/проверку.
Проверка, погашение кода, подпись, статус и audit event записываются атомарно.
Повторное подтверждение уже подписанного договора идемпотентно.

Без настроенного Telegram транспорт `developmentDelivery` вызывается только при `NODE_ENV=development`:

```
[contracts development OTP] contract=<uuid> code=<6 цифр>
```

Код не возвращается в HTTP/Server Action, не хранится открытым в БД, не выводится
в браузер или audit trail. В `production` и `test` fake SMS отключена; тесты явно
включают development только в изолированных кейсах и перехватывают журнал.
Подпись имеет `method=development_otp`: это тестовое подтверждение.

При настроенном Telegram участник получает одноразовую ссылку `t.me/...?...`, запускает
бота и передаёт свой контакт штатной кнопкой Telegram. Webhook принимает только запросы
с `X-Telegram-Bot-Api-Secret-Token`, проверяет, что контакт принадлежит отправителю,
и сравнивает нормализованный номер с телефоном договора. После привязки код отправляется
в личный чат ботом; в доказательствах подписи сохраняется `method=telegram_otp`.
Бот не может первым начать диалог, поэтому запуск по ссылке обязателен.

Для локальной проверки без публичного webhook добавлена команда `telegram:poll`.
В production используется `/api/telegram/contracts`; development transport автоматически
не включается в production.

## Таблицы

Схема добавляется отдельными миграциями `0010_contracts_mvp.sql`,
`0011_contract_groups_and_access.sql`, `0012_contract_templates_and_numbering.sql`
и `0013_contract_telegram.sql`.
Существующие таблицы не перестраиваются; добавлены внешние ключи к профилям/организациям.

| Таблица | Поля |
|---|---|
| `contracts` | `id UUID PK`, `organization_id UUID FK`, `group_id UUID FK`, `template_id UUID FK`, `sequence_number INTEGER`, `created_by UUID FK`, `content JSONB`, `status TEXT CHECK`, `token_hash TEXT UNIQUE NULL`, `expires_at TIMESTAMPTZ NULL`, `created_at TIMESTAMPTZ` |
| `contract_templates` | `id UUID PK`, `organization_id UUID FK`, `type TEXT`, `name TEXT`, `pdf TEXT`, `document_hash TEXT`, `version INTEGER`, `uploaded_by UUID FK`, `created_at TIMESTAMPTZ` |
| `contract_versions` | `id UUID PK`, `contract_id UUID UNIQUE FK`, `version INTEGER`, `payload TEXT`, `document_hash TEXT`, `snapshot_hash TEXT`, `created_at TIMESTAMPTZ` |
| `contract_otps` | `id UUID PK`, `contract_id UUID UNIQUE FK`, `digest TEXT`, `attempts INTEGER`, `sends INTEGER`, `delivery_channel TEXT`, `expires_at TIMESTAMPTZ`, `sent_at TIMESTAMPTZ`, `consumed_at TIMESTAMPTZ NULL` |
| `contract_signatures` | `id UUID PK`, `contract_id UUID UNIQUE FK`, `version_id UUID FK`, `evidence JSONB`, `signed_at TIMESTAMPTZ` |
| `contract_events` | `id UUID PK`, `contract_id UUID FK`, `action TEXT`, `actor_profile_id UUID FK NULL`, `created_at TIMESTAMPTZ` |
| `contract_access_tokens` | `id UUID PK`, `contract_id UUID FK`, `profile_id UUID FK`, `token_hash TEXT UNIQUE`, `expires_at TIMESTAMPTZ`, `consumed_at TIMESTAMPTZ NULL`, `created_at TIMESTAMPTZ` |
| `contract_telegram_bindings` | `id UUID PK`, `contract_id UUID UNIQUE FK`, `token_hash TEXT UNIQUE`, `telegram_user_id TEXT`, `chat_id TEXT`, `verified_phone TEXT`, `expires_at TIMESTAMPTZ`, `verified_at TIMESTAMPTZ NULL`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ` |

`evidence`: телефон, ФИО/название клиента, IP, user-agent, UTC-время, хеш документа,
хеш snapshot, версия, точный текст согласия, статус и метод подтверждения.
В локальном loopback-сценарии IP — `127.0.0.1`; при Vercel используется платформенный
`x-vercel-forwarded-for`. Обычный пользовательский `x-forwarded-for` не считается
доверенным. Для другого reverse proxy потребуется отдельная настройка доверенных адресов;
в неизвестном окружении IP записывается как `unknown`.

SQL triggers запрещают UPDATE/DELETE шаблонов, версий, подписей и событий. После `sent`
запрещено менять snapshot-реквизиты, организацию, токен или срок договора;
`signed` нельзя вернуть в другое состояние. Это защита от обычных операций приложения,
не защита от суперпользователя PostgreSQL, способного отключить triggers.
Существующий `audit_events` не заменён: договоры имеют отдельный append-only журнал.

## Локальный запуск

Нужны Node >=20, pnpm 10.33.2, локальный PostgreSQL (или Docker).
Все следующие действия — **только с отдельной локальной БД синтетических данных**.
Не подставляйте production DATABASE_URL, особенно в seed/tests.

Из корня проекта:

```sh
pnpm install --frozen-lockfile
docker compose -f compose.contracts.yml up -d --wait
export DATABASE_URL='postgres://forum_group:forum_group_dev_only@127.0.0.1:5433/forum_group_members'
pnpm --filter @forum-group/members db:migrate
# Только один раз для пустой локальной БД: создаёт синтетические аккаунты.
pnpm --filter @forum-group/members db:seed
cp apps/members/.env.example apps/members/.env.local
cp apps/public/.env.example apps/public/.env.local
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

В `apps/members/.env.local` задайте тот же локальный `DATABASE_URL`, вставьте сгенерированный
секрет в `CONTRACTS_OTP_SECRET`, оставьте `CONTRACTS_PUBLIC_ORIGIN=http://localhost:3000`.
Для Telegram также задайте `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` и случайный
`TELEGRAM_WEBHOOK_SECRET`. Эти значения хранятся только в `.env.local`.
В `apps/public/.env.local`: `CONTRACTS_BACKEND_ORIGIN=http://localhost:3001`.
Next читает `.env.local`, но CLI миграций и тестов использует экспортированный `DATABASE_URL`.

Терминал 1:

```sh
pnpm --filter @forum-group/members exec next dev -p 3001 -H 127.0.0.1
```

Терминал 2:

```sh
pnpm --filter @forum-group/public exec next dev -p 3000 -H 127.0.0.1
```

Терминал 3 для реального Telegram при локальной проверке:

```sh
pnpm --filter @forum-group/members telegram:poll
```

Открывайте именно `localhost`, как в `CONTRACTS_PUBLIC_ORIGIN`: проверка Origin точная.

1. Открыть `http://localhost:3001/login`. Синтетический администратор:
   телефон `+77010000001`, пароль `forum-dev-2026`.
2. Если показан onboarding — заполнить тестовую компанию и пройти локальную форму.
3. Открыть `http://localhost:3001/admin/contracts`.
4. В блоке «Шаблоны договоров» загрузить PDF-шаблон договора участника.
5. Нажать нужную группу и создать договор. Номер и транши появятся автоматически.
6. Зафиксировать версию, скопировать появившуюся ссылку.
7. Открыть ссылку в другом браузере/инкогнито: вход в кабинет не требуется.
8. Скачать сформированный PDF и отметить согласие.
9. Если Telegram настроен: открыть бота, поделиться своим номером, проверить привязку
   на странице и запросить код. Без Telegram взять тестовый код из **терминала 1**.
10. Ввести полученный код на странице договора.
11. После подтверждения откроется кабинет участника в выбранной группе. Для нового
    участника штатная авторизация сначала попросит задать пароль.
12. Обновить админку: статус «Подписан», раскрыть журнал и данные подтверждения.
13. Повторная отправка подтверждения не создаёт вторую подпись. Неверный код,
    истёкший код и превышенный лимит не подписывают документ.

## Проверки

```sh
# DATABASE_URL по-прежнему указывает только на локальную синтетическую БД.
pnpm --filter @forum-group/members test
pnpm lint
pnpm --filter @forum-group/members typecheck
pnpm --filter @forum-group/public typecheck
```

Новые тесты проверяют полный жизненный цикл, автоматическую нумерацию, расчёт траншей,
создание PDF, запрет чужой организации, неизменяемость на уровне SQL, конкурентное
подтверждение, лимиты, срок, production guard, Origin, отсутствие OTP в API,
одноразовый вход в кабинет, Telegram webhook, сверку собственного контакта,
отсутствие кода в браузере и сохранение серверного контекста.

Миграция проверена на отдельном реальном PostgreSQL, не на mock. Для проверки на этой
машине PostgreSQL был временно запущен из `/tmp` на порту 55439; он не является частью
production-инфраструктуры или обязательной runtime-зависимостью проекта.

## Деплой

Ветка `feat/contracts-mvp` опубликована в GitHub. Vercel собрал её в двух отдельных
preview-проектах (`members` и `forum-group-public`). Маршрут `/admin/contracts` в preview
перенаправляет на штатный вход. Публичный `/contracts/[token]` собран, но preview
публичного проекта пока не имеет `CONTRACTS_BACKEND_ORIGIN`, поэтому запрос документа
через `/api/contracts/*` в этом окружении не работает. Это не сквозная проверка preview.

Production **не переключён**; миграции `0010`–`0013` на Tencent не применялись.
Текущий production кабинет и публичный сайт развёртываются разными проектами Vercel:
кабинет использует `apps/members`, сайт — `apps/public`. Последняя работающая production
сборка кабинета — `bb37555` из `feat/members-pilot`. Последующие сборки `main` для кабинета
ошибочны, потому что публичный `main` содержит только `apps/public`; работающий домен
пока остаётся на прежней сборке. Выпуск требует осознанно перевести каждый проект на
подготовленный commit и его переменные; отправка feature-ветки создаёт только preview.

Перед выпуском: создать и проверить резервную копию production PostgreSQL, затем
применить миграции и убедиться, что существующие таблицы и вход в кабинет работают.
В кабинете настроить `CONTRACTS_OTP_SECRET`, `CONTRACTS_PUBLIC_ORIGIN`,
`MEMBERS_APP_ORIGIN`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`,
`TELEGRAM_WEBHOOK_SECRET`; на публичном проекте — `CONTRACTS_BACKEND_ORIGIN`.
После выпуска кабинета установить webhook Telegram на
`https://app.forumgroups.kz/api/telegram/contracts` с тем же секретом заголовка,
проверить подпись отдельным тестовым участником и только после этого открыть
`/contracts/[token]` на публичном домене.

В `production` тестовый код в журнале отключён. Реальная SMS-отправка не нужна для
Telegram-подтверждения, но eGov/ЭЦП и SMS-провайдер в эту поставку не входят.

## Полный список файлов MVP

Относительно объединённой базы сайта и кабинета; публичные URL при перемещении не изменены.

| Изменение | Файл |
|---|---|
| Изменён | `.gitignore` |
| Изменён | `README.md` |
| Изменён | `apps/members/.env.example` |
| Добавлен | `apps/members/app/admin/contracts/Forms.tsx` |
| Добавлен | `apps/members/app/admin/contracts/actions.ts` |
| Добавлен | `apps/members/app/admin/contracts/page.tsx` |
| Изменён | `apps/members/app/admin/page.tsx` |
| Добавлен | `apps/members/app/api/contracts/[token]/route.ts` |
| Изменён | `apps/members/next.config.mjs` |
| Изменён | `apps/members/package.json` |
| Добавлен | `apps/members/server/contracts/core.ts` |
| Добавлен | `apps/members/server/contracts/provider.ts` |
| Добавлен | `apps/members/server/contracts/service.ts` |
| Добавлен | `apps/members/server/contracts/template-pdf.ts` |
| Добавлен | `apps/members/server/contracts/telegram.ts` |
| Добавлен | `apps/members/server/db/migrations/0010_contracts_mvp.sql` |
| Добавлен | `apps/members/server/db/migrations/0011_contract_groups_and_access.sql` |
| Добавлен | `apps/members/server/db/migrations/0012_contract_templates_and_numbering.sql` |
| Добавлен | `apps/members/server/db/migrations/0013_contract_telegram.sql` |
| Добавлен | `apps/members/server/db/migrations/meta/0010_snapshot.json` |
| Изменён | `apps/members/server/db/migrations/meta/_journal.json` |
| Изменён | `apps/members/server/db/schema.ts` |
| Добавлен | `apps/members/tests/contracts/api.test.ts` |
| Добавлен | `apps/members/tests/contracts/contracts.test.ts` |
| Добавлен | `apps/members/app/contracts/access/[token]/route.ts` |
| Добавлен | `apps/members/app/api/telegram/contracts/route.ts` |
| Добавлен | `apps/members/scripts/telegram-poll.ts` |
| Изменён | `apps/members/app/cycle/page.tsx` |
| Добавлен | `apps/public/.env.example` |
| Добавлен | `apps/public/.eslintrc.json` |
| Перемещён | `apps/public/app/(marketing)/fg/page.tsx` |
| Перемещён | `apps/public/app/(marketing)/layout.tsx` |
| Перемещён | `apps/public/app/(marketing)/master/opengraph-image.tsx` |
| Перемещён | `apps/public/app/(marketing)/master/page.tsx` |
| Перемещён | `apps/public/app/(marketing)/page.tsx` |
| Перемещён | `apps/public/app/(marketing)/sreda/fonts.ts` |
| Перемещён | `apps/public/app/(marketing)/sreda/page.tsx` |
| Перемещён | `apps/public/app/(marketing)/sreda/quiz/Quiz.tsx` |
| Перемещён | `apps/public/app/(marketing)/sreda/quiz/page.tsx` |
| Добавлен | `apps/public/app/contracts/SigningForm.tsx` |
| Добавлен | `apps/public/app/contracts/[token]/page.tsx` |
| Добавлен | `apps/public/app/contracts/layout.tsx` |
| Добавлен | `apps/public/app/contracts/page.tsx` |
| Изменён | `apps/public/next.config.mjs` |
| Изменён | `apps/public/package.json` |
| Добавлен | `compose.contracts.yml` |
| Добавлен | `docs/CONTRACTS_MVP.md` |
| Изменён | `pnpm-lock.yaml` |

Проверено: 134 теста в 23 файлах; lint и typecheck обоих приложений;
ручной локальный browser-flow от создания черновика до signed с проверкой evidence.
Пять прежних публичных маршрутов и оба маршрута договоров возвращают HTTP 200;
маркетинговая аналитика присутствует только на прежних страницах.
