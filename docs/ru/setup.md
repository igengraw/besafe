# Установка и деплой

## Что понадобится

- Node.js 20.19 или новее в ветке 20 либо 22.12 и новее;
- аккаунты [Supabase](https://supabase.com), [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) и [Groq](https://console.groq.com);
- Docker, только если хотите запускать Supabase локально.

## Быстрый запуск с готовым проектом Supabase

Это самый простой путь, если база и функции команды уже работают.

```bash
cd frontend
npm install
```

Скопируйте `frontend/.env.example` в `frontend/.env.local` и заполните значения:

| Переменная | Обязательна | Где взять |
|---|---|---|
| `VITE_SUPABASE_URL` | да | Supabase, настройки API |
| `VITE_SUPABASE_ANON_KEY` | да | Там же, publishable key (или старый anon key) |
| `VITE_TURNSTILE_SITE_KEY` | да, для отправки сообщений | Cloudflare Turnstile, Site key |
| `VITE_CARTO_KEY` | нет | CARTO. Без ключа используются карты Esri |

```bash
npm run dev
```

Откройте адрес из терминала, обычно <http://localhost:5173>. После изменения `.env.local` перезапустите команду.

> Всё, что начинается с `VITE_`, попадает в код сайта и видно каждому. Секретные ключи сюда класть нельзя.

## Развёртывание с нуля

### 1. База данных

Примените файлы из `supabase/migrations/` по порядку имён через SQL Editor:

1. `20260101000000_init_reports.sql` — базовая схема, только для новой базы;
2. `20260101000001_stats.sql` — статистика;
3. `20260103000000_captcha_close_insert.sql` — закрывает прямую запись;
4. `20261203000000_moderator_workflow.sql` — модераторы;
5. `20261214000000_ai_foundation.sql` — результаты анализа ИИ;
6. `20261215000000_protect_descriptions.sql` — скрывает описания от посетителей;
7. `20261216000000_edit_descriptions.sql` — разрешает модераторам править описание.

Если обновляете уже работающий сайт, третий файл применяйте **после** деплоя `submit-report`. Иначе отправка сообщений временно сломается.

### 2. Секреты функций

```bash
npx supabase login
npx supabase link --project-ref ВАШ_PROJECT_REF
npx supabase secrets set TURNSTILE_SECRET_KEY=... GROQ_API_KEY=... AI_ALLOWED_ORIGIN=https://ваш-сайт
```

| Секрет | Нужен функциям | Назначение |
|---|---|---|
| `TURNSTILE_SECRET_KEY` | `submit-report` | Проверка капчи |
| `GROQ_API_KEY` | обеим функциям ИИ | Доступ к модели |
| `GROQ_MODEL` | обеим функциям ИИ, необязательно | По умолчанию `openai/gpt-oss-20b` |
| `AI_ALLOWED_ORIGIN` | обеим функциям ИИ | Один адрес сайта. Без него разрешены запросы с любых сайтов |

Переменные `SUPABASE_*` задавать не нужно: Supabase добавляет их сам и [не разрешает создавать секреты с таким началом](https://supabase.com/docs/guides/functions/secrets).

### 3. Функции

```bash
npx supabase functions deploy submit-report
npx supabase functions deploy ai-assistant
npx supabase functions deploy ai-moderator-copilot
npx supabase functions deploy create-moderator-invite
npx supabase functions deploy redeem-moderator-invite
```

Файлы из `_shared` загружаются вместе с функцией, которая их использует.

### 4. Вход модераторов

В настройках Supabase Auth укажите адрес сайта в Site URL и добавьте его в разрешённые адреса перенаправления. Иначе ссылка из письма с подтверждением приведёт не туда.

### 5. Первый администратор

Первого администратора нельзя создать через сайт. Зарегистрируйтесь на странице `#/moderator/register` без кода, подтвердите почту и выполните в SQL Editor:

```sql
insert into public.moderators (user_id, role)
select id, 'admin' from auth.users where email = 'admin@example.com'
on conflict (user_id) do update set role = 'admin';
```

Остальных модераторов администратор приглашает из панели.

### 6. Сайт

```bash
cd frontend
npm ci
npm run build
```

Разместите содержимое `frontend/dist` на любом статическом хостинге. Переменные `VITE_*` должны быть заданы **во время сборки**. Добавьте домен сайта в настройки виджета Turnstile. Конкретный хостинг в репозитории не зафиксирован.

## Запуск функций локально

1. Скопируйте `supabase/functions/.env.example` в `supabase/functions/.env` и впишите ключи.
2. Запустите `npx supabase start`, затем:

```bash
npx supabase functions serve --env-file supabase/functions/.env
```

3. Укажите в `frontend/.env.local` локальные адрес и ключ, которые вывела команда `start`.

Для разработки Cloudflare даёт тестовые ключи, с которыми капча всегда проходит: site key `1x00000000000000000000AA`, secret key `1x0000000000000000000000000000000AA`. Используйте их только вместе и никогда на рабочем сайте.

## Проверка перед публикацией

```bash
cd frontend && npm run lint && npm run build && cd ..
node --test "supabase/functions/_shared/*.test.ts"
```

Для тестов на TypeScript нужен Node.js 22.18 или новее. Других автоматических тестов в проекте нет, поэтому проверьте вручную:

- [ ] сообщение отправляется и появляется в очереди модератора;
- [ ] на карте его нет до одобрения и оно есть после;
- [ ] отклонить без причины нельзя;
- [ ] обычный аккаунт без приглашения не видит панель;
- [ ] чат отвечает на трёх языках и помнит предыдущую реплику;
- [ ] на сообщение об опасности чат сразу называет 112 или 102;
- [ ] сайт удобен на телефоне.

## Если что-то не работает

| Симптом | Вероятная причина |
|---|---|
| `Could not find a matching package` при `deno check` | Не установлены npm-пакеты для Deno. На деплой это не влияет |
| Капча не появляется | Нет `VITE_TURNSTILE_SITE_KEY` или домен не добавлен в Turnstile |
| `Captcha verification failed` | Site key и secret key от разных виджетов, либо токен уже использован |
| Чат пишет, что не удалось ответить | Нет `GROQ_API_KEY`, неверная модель или исчерпан лимит Groq. Смотрите логи `ai-assistant` |
| Ошибка CORS в чате | `AI_ALLOWED_ORIGIN` не совпадает с адресом сайта, включая `https://` |
| Статистика «считается в браузере» | Не применена миграция `stats` |
| Карта пустая и без ошибки | Не загрузились сообщения: сайт [не показывает эту ошибку](known-issues.md). Смотрите консоль браузера |
| Панель модератора бесконечно загружается | Вы не вошли. Откройте `#/moderator/login` |
