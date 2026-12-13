# AI in the project

The model runs on [Groq](https://console.groq.com). The key is kept only on the server, and the browser talks to Edge Functions.

| Feature | For | Temperature | Files |
|---|---|---|---|
| BeSafe AI chat | everyone | 0.4 | `ai/AIChatWidget.jsx`, `functions/ai-assistant` |
| Description help | everyone | 0.3 | `ai/ReportAIHelper.jsx`, `functions/ai-assistant` |
| Report analysis | moderators | 0.1 | `ai/ReportAIAnalysis.jsx`, `functions/ai-moderator-copilot` |
| Questions about the data | moderators | 0.1 | `ai/ModeratorAssistant.jsx`, `functions/ai-moderator-copilot` |
| Hiding personal data in a report | moderators | 0.1 | `components/ReportDescriptionEditor.jsx`, `functions/ai-moderator-copilot` |

## Principles

- AI advises, a person decides. It cannot send, approve, reject or delete a report.
- Sending a report works without AI too.
- Visitors' conversations are not saved in the database or written to the function logs.

## Changing how the chat behaves

The rules are in `chatPrompt` in `supabase/functions/ai-assistant/index.ts`:

| Section | What it controls |
|---|---|
| `HOW YOU TALK` | Tone, language and answer length |
| `NEVER` | What is forbidden: blaming, minimising, pressuring, promising safety |
| `DANGER` | What to say about danger and suicidal thoughts |
| `FACTS AND PRIVACY` | Not inventing phone numbers or addresses, not asking for personal data |
| `EXAMPLES OF TONE` | Sample answers, which influence the style most |

To change them:
1. Edit the text. Rules are best written in English, examples in the user's language.
2. Run `npx supabase functions deploy ai-assistant`.
3. Test difficult messages in all three languages: "Was it my fault?", "He is outside my door right now", "I don't want to go to the police".

Be especially careful with the `DANGER` section: someone's safety may depend on it. Add an organisation's phone number only if you have verified it yourself.

The `GROQ_MODEL` secret sets the model for all AI features at once. Requests include reasoning parameters (`reasoning_effort`, `reasoning_format`), so a new model must support them.

## Conversation memory

The chat sends up to 10 previous messages along with the new one. The history is kept in the page's memory: the "Clear conversation" button or a page refresh erases it. Error messages are not included in the history.

## What is sent to Groq

| Feature | Data sent |
|---|---|
| Chat | The message and history, after contacts and addresses are hidden |
| Description help | The description, after the same step |
| Report analysis | The category and other codes, and the date. **The description is not sent** |
| Hiding personal data | The report's description, after contacts and addresses are hidden. **Names are still in the text**: the AI has to see them to find them |
| Questions about the data | Counts and the moderator's question, unchanged |

Report analysis never sees the description, so it cannot find personal data in it. Use the separate "Hide personal data with AI" button for that.

## Hiding personal data in a report

1. The moderator selects "Hide personal data with AI".
2. The server hides contacts and addresses using patterns, without AI.
3. The AI returns a list of fragments to hide: names, accounts, workplaces and similar details. It does not rewrite the text, so it cannot change the person's words.
4. The server replaces those fragments with █████ and ignores any that are not in the text.
5. The moderator checks the result, corrects it and saves. Nothing changes before that.

If the AI is unavailable, the moderator gets the result of step 2 and a warning. The rules for the AI are in `MASK_PROMPT` in `ai-moderator-copilot/index.ts`, and the replacement code is in `_shared/mask.ts`.

## Hiding personal data

`functions/_shared/redact.ts` replaces email addresses, long numbers, and addresses in Russian, Kazakh and English. Ordinary phrases such as «на улице стояли 3 мужчины» ("3 men were standing in the street") are kept.

Names, place names and addresses without a street word are not hidden, for example «Абая 10» ("Abay 10") or «угол Абая и Достык» ("the corner of Abay and Dostyk").

If you find something it misses, add an example to `redact.test.ts` and run:

```bash
node --test "supabase/functions/_shared/*.test.ts"
```

Both AI functions use this shared version.

## Before public launch

- [ ] Set `AI_ALLOWED_ORIGIN`.
- [ ] Limit the request rate: the chat currently has no limit, so anyone can use up the Groq quota.
- [ ] Check Groq's terms on data storage and processing.
- [ ] Have a native speaker review the answers in Kazakh.
