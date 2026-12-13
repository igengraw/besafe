# Контракт API

Здесь описано, как фронтенд обращается к серверу. Если меняете запрос или ответ, сначала обновите этот файл, затем код с обеих сторон.

## Сводка

| Функция фронтенда | Что вызывает | Доступ |
|---|---|---|
| `getApprovedReports()` | чтение `reports` | все |
| `createReport(report, captchaToken)` | `submit-report` | все, с капчей |
| `getStats({ from, to })` | RPC `get_stats` | все |
| `askBeSafe(message, language, history)` | `ai-assistant` | все |
| `improveReportDescription(description, language)` | `ai-assistant`, режим `report_assist` | все |
| `getPendingReports()` | чтение `reports` | модератор |
| `moderateReport(id, action, reason)` | RPC `moderate_report` | модератор |
| `getModerationHistory()` | чтение `moderation_log`, последние 50 | модератор |
| `updateReportDescription(id, description)` | RPC `edit_report_description` | модератор |
| `maskPersonalData(reportId)` | `ai-moderator-copilot`, `mask` | модератор |
| `analyzeReport(reportId)` | `ai-moderator-copilot`, `analyze` | модератор |
| `askModeratorCopilot(question, language)` | `ai-moderator-copilot`, `insights` | модератор |
| `getModeratorRole()` | чтение `moderators` | вошедший пользователь |
| `activateModerator(code)` | `redeem-moderator-invite` | вошедший пользователь |
| `createModeratorInvite()` | `create-moderator-invite` | администратор |

Функции доступны по адресу `https://ПРОЕКТ.supabase.co/functions/v1/ИМЯ`. Все принимают `POST` с JSON, на другие методы отвечают `405`. При ошибке в ответе есть поле `error` с текстом на английском.

## Чтение одобренных сообщений

`getApprovedReports()` запрашивает `id, lat, lng, category, who, context, time_of_day, incident_date`, сначала новые. Описание сайт не запрашивает.

## `submit-report`

```json
{
  "report": {
    "lat": 43.238,
    "lng": 76.945,
    "category": "harassment",
    "who": "unknown",
    "time_of_day": "evening",
    "incident_date": "2026-12-10",
    "description": "Текст до 1000 символов",
    "lang": "ru"
  },
  "captchaToken": "токен Turnstile"
}
```

Обязательны `lat`, `lng`, `category` и `captchaToken`. Ответ: `{ "ok": true }`.

### Допустимые значения

| Поле | Значения |
|---|---|
| `category` | `harassment, stalking, threat, physical, emotional, drink_spiking, sexual_violence, unsafe, other` |
| `who` | `known, unknown` |
| `context` | `home, public_space, transport, workplace, school_university, leisure_nightlife, relationship, online, medical, other` |
| `motivation` | `misogyny, queerphobia, transphobia, racism, ableism, ageism, abuse_of_power, personal_conflict, none, other` |
| `time_of_day` | `morning, afternoon, evening, night` |
| `lang` | `en, ru, kk` |
| `incident_date` | `ГГГГ-ММ-ДД` |

Код `unsafe` в интерфейсе называется «Online».

| Код | Причина |
|---|---|
| `400` | Неверный JSON, нет капчи, недопустимое поле |
| `403` | Капча не пройдена |
| `500` | Не удалось сохранить или функция не настроена |

## `get_stats`

Вход: `p_from` и `p_to` в формате `ГГГГ-ММ-ДД` или `null`.

```json
{
  "total": 12,
  "first_date": "2026-10-23",
  "last_date": "2026-11-20",
  "recent": { "last_7_days": 3, "last_30_days": 12 },
  "by_category": [{ "code": "harassment", "count": 4 }],
  "by_context": [],
  "by_time_of_day": [],
  "by_who": []
}
```

Функция `getStats` на фронтенде добавляет поле `source`: `rpc` или `client`. Второе означает, что функции нет в базе и цифры посчитаны в браузере.

## `ai-assistant`

**Чат**

```json
{
  "message": "Мне страшно идти домой",
  "language": "ru",
  "history": [
    { "role": "user", "content": "За мной шёл мужчина" },
    { "role": "assistant", "content": "..." }
  ]
}
```

Ответ: `{ "ok": true, "reply": "..." }`.

- `message`: 1–2000 символов.
- `language`: `en`, `ru`, `kk`; другое значение заменяется на `en`.
- `history`: необязательно. Сервер берёт последние 10 реплик с ролями `user` и `assistant`, остальное отбрасывает, каждую обрезает до 2000 символов.

**Помощь с описанием:** `{ "mode": "report_assist", "message": "...", "language": "ru" }`. Ответ: `{ "ok": true, "suggestion": "..." }`. История в этом режиме не используется.

| Код | Причина |
|---|---|
| `400` | Пустое или слишком длинное сообщение |
| `503` | Модель недоступна, не настроена или запрос повреждён |

## `ai-moderator-copilot`

Нужен заголовок `Authorization: Bearer ТОКЕН`. Функция сама проверяет сессию и наличие пользователя в `moderators`.

**Анализ сообщения:** `{ "action": "analyze", "reportId": "UUID" }`, только для `pending`.

```json
{
  "ok": true,
  "analysisId": "UUID",
  "analysis": {
    "summary": "...",
    "privacy_flags": [],
    "review_flags": [],
    "suggested_next_step": "...",
    "related_report_ids": []
  }
}
```

`related_report_ids` сейчас всегда пустой. Анализ приходит на английском.

**Скрытие личных данных:** `{ "action": "mask", "reportId": "UUID" }`, только для `pending`. Ничего не сохраняется: для сохранения есть `edit_report_description`.

```json
{ "ok": true, "masked": "█████ ждал меня", "changed": true, "aiUsed": true }
```

`aiUsed: false` означает, что ИИ не ответил и скрыты только контакты и адреса.

**Вопрос по данным:** `{ "action": "insights", "question": "...", "language": "ru" }`, вопрос до 600 символов. Ответ: `{ "ok": true, "answer": "текст в Markdown" }`.

| Код | Причина |
|---|---|
| `400` | Неверный ID, вопрос или действие |
| `401` / `403` | Нет входа / не модератор |
| `404` | Сообщение не найдено |
| `409` | Решение по сообщению уже принято |
| `503` | ИИ или база недоступны |

## `create-moderator-invite`

Тело: `{}`. Нужна сессия администратора.

```json
{ "ok": true, "invitationCode": "BESAFE-...", "expiresAt": "2026-12-14T10:00:00.000Z", "expiresInHours": 24 }
```

Код возвращается один раз. Ошибки: `401`, `403` (не администратор), `500`.

## `redeem-moderator-invite`

Тело: `{ "invitationCode": "BESAFE-..." }`, нужна сессия. Ответ: `{ "ok": true, "role": "moderator" }`.

Ошибки: `400` (код неверен, просрочен, использован или человек уже модератор), `401`, `500`.
