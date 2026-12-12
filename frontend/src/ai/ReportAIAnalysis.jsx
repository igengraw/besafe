
import { useState } from 'react'
import { analyzeReport } from './aiApi'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const COPY = {
  en: {
    title: 'AI Report Analysis',
    subtitle: 'AI recommendations for human review only.',
    analyze: 'Analyze this report',
    working: 'Analyzing...',
    summary: 'Summary',
    privacy: 'Privacy flags',
    next: 'Suggested next step',
    related: 'Related reports',
    no: 'No analysis yet. Run an analysis when ready.',
    warning: 'AI can make mistakes. Verify all findings yourself. AI never approves or rejects reports.',
    error: 'AI analysis is currently unavailable.',
  },
  ru: {
    title: 'AI-анализ сообщения',
    subtitle: 'Рекомендации ИИ только для проверки модератором.',
    analyze: 'Проанализировать сообщение',
    working: 'Анализируем...',
    summary: 'Краткое содержание',
    privacy: 'Риски конфиденциальности',
    next: 'Рекомендуемый следующий шаг',
    related: 'Похожие сообщения',
    no: 'Анализ ещё не выполнен. Запустите его, когда будете готовы.',
    warning: 'ИИ может ошибаться. Самостоятельно проверяйте все результаты. ИИ не одобряет и не отклоняет сообщения.',
    error: 'Сейчас анализ ИИ недоступен.',
  },
  kk: {
    title: 'AI хабарлама талдауы',
    subtitle: 'AI ұсыныстары тек модератордың тексеруіне арналған.',
    analyze: 'Хабарламаны талдау',
    working: 'Талданып жатыр...',
    summary: 'Қысқаша мазмұны',
    privacy: 'Құпиялылық тәуекелдері',
    next: 'Ұсынылатын келесі қадам',
    related: 'Ұқсас хабарламалар',
    no: 'Әзірге талдау жоқ. Дайын болғанда талдауды бастаңыз.',
    warning: 'AI қателесуі мүмкін. Нәтижелерді өзіңіз тексеріңіз. AI хабарламаларды мақұлдамайды немесе қабылдамайды.',
    error: 'Қазір AI талдауы қолжетімсіз.',
  },
}

export default function ReportAIAnalysis({ report, language = 'en' }) {
  const [analysis, setAnalysis] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const t = COPY[language] || COPY.en

  async function run() {
    if (!report?.id || busy) return

    setBusy(true)
    setError('')
    setAnalysis(null)

    try {
      const result = await analyzeReport(report.id)
      setAnalysis(result.analysis)
    } catch (e) {
      setError(e.message || t.error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="besafe-copilot">
      <div className="besafe-copilot-head">
        <span>✦</span>
        <div>
          <strong>{t.title}</strong>
          <small>{t.subtitle}</small>
        </div>
      </div>

      <button
        className="besafe-copilot-run"
        type="button"
        disabled={busy}
        onClick={run}
      >
        {busy ? t.working : t.analyze}
      </button>

      {error && (
        <p className="besafe-ai-inline-error">{error}</p>
      )}

      {analysis ? (
        <div className="besafe-copilot-result">
          <div className="besafe-markdown">
  <ReactMarkdown remarkPlugins={[remarkGfm]}>
    {analysis.summary || '—'}
  </ReactMarkdown>
</div>

<strong>{t.privacy}</strong>

{(analysis.privacy_flags || []).length > 0 ? (
  <ul>
    {analysis.privacy_flags.map((item, index) => (
      <li key={index}>
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {item}
        </ReactMarkdown>
      </li>
    ))}
  </ul>
) : (
  <p>—</p>
)}

<strong>{t.next}</strong>

<div className="besafe-markdown">
  <ReactMarkdown remarkPlugins={[remarkGfm]}>
    {analysis.suggested_next_step || '—'}
  </ReactMarkdown>
</div>
        </div>
      ) : (
        <p className="besafe-copilot-empty">{t.no}</p>
      )}

      <p className="besafe-copilot-warning">{t.warning}</p>
    </section>
  )
}
