# BeSafe AI integration

## Product decisions
- User AI: full public assistant plus optional report-writing support.
- Moderator AI: Copilot only; suggestions never trigger moderation actions.
- Privacy: minimal; no persistent public chat history and no raw AI prompt logs.

## Components
- `frontend/src/ai/AIChatWidget.jsx`: public assistant.
- `frontend/src/ai/ReportAIHelper.jsx`: optional report description helper.
- `frontend/src/ai/ModeratorCopilot.jsx`: moderator-only report analysis and aggregate Q&A.
- `supabase/functions/ai-assistant`: public AI and report-writing endpoint.
- `supabase/functions/ai-moderator-copilot`: JWT/role-gated moderator endpoint.
- `supabase/migrations/20261214000000_ai_foundation.sql`: moderator analysis storage.

## Human oversight
AI cannot submit reports, change categories, approve/reject reports, publish content, or delete records.
The moderator's existing controls and secure `moderate_report` RPC remain authoritative.

## Production checklist
- Configure `OPENAI_API_KEY` as a Supabase secret.
- Configure `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` for the moderator function.
- Set `AI_ALLOWED_ORIGIN` to the deployed frontend domain.
- Deploy both Edge Functions.
- Apply the additive migration.
- Configure rate limits at the gateway/WAF layer before public launch.
- Confirm the provider's retention and data-processing terms.
- Review redaction behavior against representative Kazakh, Russian and English examples.
- Test access using a non-moderator account and an anonymous visitor.
