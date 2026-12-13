import { useEffect, useRef, useState } from 'react'
import { askBeSafe } from './aiApi'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const COPY = {
  en: { open:'Ask BeSafe AI', title:'BeSafe AI', intro:"Hi. You can tell me what happened at your own pace, or just ask a question. There’s no need to share your name or address.", placeholder:'Write a message…', send:'Send', clear:'Clear conversation', close:'Close', disclaimer:'AI can make mistakes. This is not an emergency service. If you are in immediate danger, call 112 or 102.', error:'I could not respond right now. Please try again in a minute. If you are in danger or might hurt yourself, call 112 now.', prompts:['How does anonymous reporting work?','Help me understand the map','Where can I find support?'] },
  ru: { open:'Спросить BeSafe AI', title:'BeSafe AI', intro:'Привет. Здесь можно спокойно рассказать, что случилось, или просто задать вопрос. Имя и адрес указывать не нужно.', placeholder:'Напишите сообщение…', send:'Отправить', clear:'Очистить диалог', close:'Закрыть', disclaimer:'ИИ может ошибаться. Это не экстренная служба. При непосредственной опасности звоните 112 или 102.', error:'Сейчас не удалось ответить. Попробуйте ещё раз через минуту. Если вы в опасности или можете причинить себе вред, звоните 112 прямо сейчас.', prompts:['Как работает анонимная отправка?','Помоги разобраться с картой','Где найти поддержку?'] },
  kk: { open:'BeSafe AI-дан сұрау', title:'BeSafe AI', intro:'Сәлеметсіз бе. Мұнда не болғанын асықпай айтып беруге немесе жай ғана сұрақ қоюға болады. Атыңызды және мекенжайыңызды жазудың қажеті жоқ.', placeholder:'Хабарлама жазыңыз…', send:'Жіберу', clear:'Әңгімені тазарту', close:'Жабу', disclaimer:'ЖИ қателесуі мүмкін. Бұл шұғыл көмек қызметі емес. Тікелей қауіп болса, 112 немесе 102 нөміріне қоңырау шалыңыз.', error:'Қазір жауап беру мүмкін болмады. Бір минуттан кейін қайталап көріңіз. Қауіп төнсе немесе өзіңізге зиян келтіруіңіз мүмкін болса, дереу 112 нөміріне қоңырау шалыңыз.', prompts:['Анонимді хабарлама қалай жіберіледі?','Картаны түсіндіріп бер','Қолдауды қайдан табуға болады?'] },
}

export default function AIChatWidget() {
  const [language, setLanguage] = useState(() => document.documentElement.lang || 'en')
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const endRef = useRef(null)
  const t = COPY[language] || COPY.en

  useEffect(() => {
    const update = (event) => setLanguage(event.detail || document.documentElement.lang || 'en')
    window.addEventListener('besafe-language-change', update)
    return () => window.removeEventListener('besafe-language-change', update)
  }, [])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior:'smooth', block:'end' }) }, [messages, busy, open])

  async function send(text = draft) {
    const content = text.trim()
    if (!content || busy) return
    const history = messages.filter((item) => !item.failed).slice(-10).map(({ role, content }) => ({ role, content }))
    setMessages((items) => [...items, { role:'user', content }])
    setDraft('')
    setBusy(true)
    try {
      const result = await askBeSafe(content, language, history)
      setMessages((items) => [...items, { role:'assistant', content:result.reply }])
    } catch {
      setMessages((items) => [...items, { role:'assistant', content:t.error, failed:true }])
    } finally { setBusy(false) }
  }

  return <>
    <button className="besafe-ai-launcher" type="button" onClick={() => setOpen(true)} aria-label={t.open}>
      <span className="besafe-ai-launcher-icon" aria-hidden="true">✳</span><span>{t.open}</span>
    </button>
    {open && <div className="besafe-ai-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false) }}>
      <section className="besafe-ai-panel" role="dialog" aria-modal="true" aria-label={t.title}>
        <header className="besafe-ai-header"><div><span className="besafe-ai-mark">✳</span><div><strong>{t.title}</strong><small>Almaty · Safety companion</small></div></div><div className="besafe-ai-header-actions"><button type="button" onClick={() => setMessages([])}>{t.clear}</button><button type="button" aria-label={t.close} onClick={() => setOpen(false)}>×</button></div></header>
        <div className="besafe-ai-messages" aria-live="polite">
          {!messages.length && <div className="besafe-ai-welcome"><span className="besafe-ai-mark large">✳</span><h3>{t.title}</h3><p>{t.intro}</p><div className="besafe-ai-prompts">{t.prompts.map((prompt) => <button type="button" key={prompt} onClick={() => send(prompt)}>{prompt}</button>)}</div></div>}
          {messages.map((message, index) => (
  <div
    key={`${index}-${message.role}`}
    className={`besafe-ai-message ${message.role}`}
  >
    {message.role === 'assistant' ? (
      <div className="besafe-markdown">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {message.content || ''}
        </ReactMarkdown>
      </div>
    ) : (
      message.content
    )}
  </div>
))}
          {busy && <div className="besafe-ai-message assistant typing">•••</div>}<div ref={endRef}/>
        </div>
        <form className="besafe-ai-compose" onSubmit={(e) => { e.preventDefault(); send() }}><textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t.placeholder} rows="2" maxLength="2000"/><button type="submit" disabled={!draft.trim() || busy}>{t.send}</button></form>
        <p className="besafe-ai-disclaimer">{t.disclaimer}</p>
      </section>
    </div>}
  </>
}
