
import { useState } from 'react'
import { askModeratorCopilot } from './aiApi'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const COPY = {
  en: {
    title: 'AI Moderator Assistant',
    subtitle: 'Ask questions about moderation data and trends.',
    placeholder: 'Ask about moderation data...',
    send: 'Send',
    thinking: 'Thinking...',
    empty: 'Ask a question to get insights from the available moderation data.',
    warning: 'AI-generated insights may be inaccurate. Use them as support, not as a substitute for moderator judgment.',
    error: 'The AI assistant is currently unavailable.',
  },
  ru: {
    title: 'AI-помощник модератора',
    subtitle: 'Задавайте вопросы о данных и тенденциях модерации.',
    placeholder: 'Задайте вопрос о данных модерации...',
    send: 'Отправить',
    thinking: 'Думаю...',
    empty: 'Задайте вопрос, чтобы получить аналитику на основе доступных данных модерации.',
    warning: 'Ответы ИИ могут быть неточными. Используйте их как вспомогательный инструмент, а не замену решению модератора.',
    error: 'Сейчас AI-помощник недоступен.',
  },
  kk: {
    title: 'AI модератор көмекшісі',
    subtitle: 'Модерация деректері мен үрдістері туралы сұрақ қойыңыз.',
    placeholder: 'Модерация деректері туралы сұрақ қойыңыз...',
    send: 'Жіберу',
    thinking: 'Ойланып жатыр...',
    empty: 'Қолжетімді модерация деректері бойынша ақпарат алу үшін сұрақ қойыңыз.',
    warning: 'AI жауаптары дәл болмауы мүмкін. Оларды модератор шешімінің орнына емес, көмекші құрал ретінде пайдаланыңыз.',
    error: 'Қазір AI көмекшісі қолжетімсіз.',
  },
}

export default function ModeratorAssistant({ language = 'en' }) {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const t = COPY[language] || COPY.en

  async function sendQuestion(event) {
    event.preventDefault()

    const prompt = question.trim()
    if (!prompt || busy) return

    setQuestion('')
    setError('')
    setBusy(true)

    try {
      const result = await askModeratorCopilot(prompt, language)

      setMessages(current => [
        ...current,
        {
          question: prompt,
          answer: result.answer || '—',
        },
      ])
    } catch (e) {
      setQuestion(prompt)
      setError(e.message || t.error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="besafe-copilot besafe-moderator-assistant">
      <div className="besafe-copilot-head">
        <span>✦</span>
        <div>
          <strong>{t.title}</strong>
          <small>{t.subtitle}</small>
        </div>
      </div>

      <div className="besafe-assistant-messages" aria-live="polite">
        {messages.length === 0 && (
          <p className="besafe-copilot-empty">{t.empty}</p>
        )}

        {messages.map((item, index) => (
          <article className="besafe-assistant-message" key={index}>
            <div className="besafe-assistant-question">
              <strong>{language === 'ru' ? 'Ваш вопрос' : language === 'kk' ? 'Сұрағыңыз' : 'Your question'}</strong>
              <p>{item.question}</p>
            </div>

            <div className="besafe-copilot-answer">
  <strong className="besafe-ai-label">✦ BeSafe AI</strong>

  <div className="besafe-markdown">
    <ReactMarkdown remarkPlugins={[remarkGfm]}>
      {item.answer || ''}
    </ReactMarkdown>
  </div>
</div>
          </article>
        ))}

        {busy && (
          <p className="besafe-copilot-empty">{t.thinking}</p>
        )}
      </div>

      {error && (
        <p className="besafe-ai-inline-error">{error}</p>
      )}

      <form className="besafe-copilot-ask" onSubmit={sendQuestion}>
        <input
          value={question}
          onChange={event => setQuestion(event.target.value)}
          placeholder={t.placeholder}
          disabled={busy}
        />
        <button type="submit" disabled={!question.trim() || busy}>
          {busy ? '...' : t.send}
        </button>
      </form>

      <p className="besafe-copilot-warning">{t.warning}</p>
    </section>
  )
}
