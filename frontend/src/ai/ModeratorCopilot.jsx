import { useState } from 'react'
import { analyzeReport, askModeratorCopilot } from './aiApi'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const COPY={
 en:{title:'AI Copilot',sub:'Suggestions for human review only.',analyze:'Analyze this report',working:'Analyzing…',summary:'Summary',privacy:'Privacy flags',next:'Suggested next step',related:'Related reports',question:'Ask about moderation data…',ask:'Ask',no:'No analysis yet. Run an analysis when you are ready.',warning:'AI output can be wrong. Verify the report yourself; AI never approves or rejects it.',error:'AI analysis is unavailable right now.'},
 ru:{title:'AI Copilot',sub:'Рекомендации только для проверки человеком.',analyze:'Проанализировать сообщение',working:'Анализ…',summary:'Краткое содержание',privacy:'Риски конфиденциальности',next:'Рекомендуемый следующий шаг',related:'Похожие сообщения',question:'Задайте вопрос по данным модерации…',ask:'Спросить',no:'Анализа пока нет. Запустите его, когда будете готовы.',warning:'ИИ может ошибаться. Проверяйте сообщение самостоятельно; ИИ не одобряет и не отклоняет сообщения.',error:'Сейчас анализ ИИ недоступен.'},
 kk:{title:'AI Copilot',sub:'Тек адам тексеруіне арналған ұсыныстар.',analyze:'Хабарламаны талдау',working:'Талдануда…',summary:'Қысқаша мазмұн',privacy:'Құпиялылық белгілері',next:'Ұсынылатын келесі қадам',related:'Ұқсас хабарламалар',question:'Модерация деректері туралы сұраңыз…',ask:'Сұрау',no:'Әзірге талдау жоқ. Қажет кезде бастаңыз.',warning:'ЖИ қателесуі мүмкін. Хабарламаны өзіңіз тексеріңіз; ЖИ мақұлдамайды немесе қабылдамайды.',error:'Қазір ЖИ талдауы қолжетімсіз.'}
}
export default function ModeratorCopilot({report,language='en'}){
 const [analysis,setAnalysis]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const [question,setQuestion]=useState(''),[answer,setAnswer]=useState(''),[asking,setAsking]=useState(false)
 const t=COPY[language]||COPY.en
 async function run(){setBusy(true);setError('');try{const result=await analyzeReport(report.id);setAnalysis(result.analysis)}catch(e){setError(e.message||t.error)}finally{setBusy(false)}}
 async function ask(e){e.preventDefault();if(!question.trim())return;setAsking(true);setAnswer('');try{const result=await askModeratorCopilot(question,language);setAnswer(result.answer)}catch(e){setError(e.message||t.error)}finally{setAsking(false)}}
 return <section className="besafe-copilot">
  <div className="besafe-copilot-head"><span>✳</span><div><strong>{t.title}</strong><small>{t.sub}</small></div></div>
  <button className="besafe-copilot-run" type="button" disabled={busy} onClick={run}>{busy?t.working:t.analyze}</button>
  {error&&<p className="besafe-ai-inline-error">{error}</p>}
  {analysis?<div className="besafe-copilot-result">
   <strong>{t.summary}</strong><p>{analysis.summary}</p>
   <strong>{t.privacy}</strong>{(analysis.privacy_flags||[]).length?<ul>{analysis.privacy_flags.map((x,i)=><li key={i}>{x}</li>)}</ul>:<p>—</p>}
   <strong>{t.next}</strong><p>{analysis.suggested_next_step}</p>
   {(analysis.related_report_ids||[]).length>0&&<><strong>{t.related}</strong><p>{analysis.related_report_ids.join(', ')}</p></>}
  </div>:<p className="besafe-copilot-empty">{t.no}</p>}
  <p className="besafe-copilot-warning">{t.warning}</p>
  <form className="besafe-copilot-ask" onSubmit={ask}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder={t.question}/><button disabled={!question.trim()||asking}>{asking?'…':t.ask}</button></form>
  {answer&&<p className="besafe-copilot-answer">{answer}</p>}
 </section>
}
