import { useState } from 'react'
import { improveReportDescription } from './aiApi'

const COPY = {
  en:{title:'AI writing support',button:'Help me improve this description',loading:'Reviewing…',use:'Use suggestion',dismiss:'Keep my version',empty:'Add a short description first.',note:'AI suggestions may be inaccurate. Review every word before using them.'},
  ru:{title:'Помощь ИИ с текстом',button:'Помочь улучшить описание',loading:'Анализ…',use:'Использовать вариант',dismiss:'Оставить мой текст',empty:'Сначала добавьте краткое описание.',note:'Предложения ИИ могут быть неточными. Проверьте текст перед использованием.'},
  kk:{title:'Мәтінге ЖИ көмегі',button:'Сипаттаманы жақсарту',loading:'Тексерілуде…',use:'Ұсынысты қолдану',dismiss:'Өз мәтінімді қалдыру',empty:'Алдымен қысқаша сипаттама жазыңыз.',note:'ЖИ ұсыныстары қате болуы мүмкін. Қолданар алдында тексеріңіз.'},
}
export default function ReportAIHelper({ description, onApply, language='en' }) {
  const [suggestion,setSuggestion]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const t=COPY[language]||COPY.en
  async function run(){
    if(!description.trim()){setError(t.empty);return}
    setBusy(true);setError('');setSuggestion('')
    try{const result=await improveReportDescription(description,language);setSuggestion(result.suggestion||'')}
    catch(e){setError(e.message||'AI service unavailable.')}
    finally{setBusy(false)}
  }
  return <section className="besafe-report-ai">
    <div className="besafe-report-ai-heading"><span>✳</span><div><strong>{t.title}</strong><small>{t.note}</small></div></div>
    <button type="button" className="besafe-ai-outline-button" onClick={run} disabled={busy}>{busy?t.loading:t.button}</button>
    {error&&<p className="besafe-ai-inline-error" role="status">{error}</p>}
    {suggestion&&<div className="besafe-ai-suggestion"><p>{suggestion}</p><div><button type="button" onClick={()=>{onApply(suggestion);setSuggestion('')}}>{t.use}</button><button type="button" className="quiet" onClick={()=>setSuggestion('')}>{t.dismiss}</button></div></div>}
  </section>
}
