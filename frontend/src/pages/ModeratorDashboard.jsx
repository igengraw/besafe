import { useEffect, useMemo, useState } from 'react'
import LanguageAccessibility from '../components/LanguageAccessibility'
import Logo from '../components/Logo'
import ReportDescriptionEditor from '../components/ReportDescriptionEditor'
import ReportAIAnalysis from '../ai/ReportAIAnalysis'
import ModeratorAssistant from '../ai/ModeratorAssistant'
import { getModeratorRole, signOut, createModeratorInvite } from '../api/auth'
import { getPendingReports, getModerationHistory, moderateReport } from '../api/moderation'

const COPY = {
  en: {
    portal:'MODERATOR WORKSPACE', title:'Moderation workspace', subtitle:'A focused place to review reports, understand activity and keep public information reliable.', aiAssistant: 'AI Moderator Assistant', aiAssistantText: 'Explore moderation data, identify patterns and get AI-powered insights to support your decisions.', overview:'Overview', queue:'Review queue', analytics:'Analytics', activity:'Activity log', admin:'Team & access', signOut:'Sign out', refresh:'Refresh data', refreshing:'Refreshing…', pending:'Waiting for review', decisions:'Recorded decisions', approved:'Approved', rejected:'Rejected', queueTitle:'Reports waiting for review', search:'Search reports by category or description…', allCategories:'All categories', oldest:'Oldest first', newest:'Newest first', empty:'The queue is clear', emptyText:'There are no reports waiting for moderation right now.', incidentDate:'Incident date', time:'Time of day', person:'Person involved', context:'Context', description:'Report description', rejectionReason:'Reason for rejection', reasonPlaceholder:'Explain the moderation decision…', reject:'Reject report', approve:'Approve report', pendingStatus:'Pending review', confirmApprove:'Approve this report for publication?', confirmReject:'Reject this report? This action will be recorded.', reasonRequired:'Add a reason before rejecting this report.', loading:'Loading workspace…', denied:'Access denied', deniedText:'This account does not have moderator permissions.', backLogin:'Back to sign in', errorLoad:'Could not load workspace.', noHistory:'No moderation actions have been recorded yet.', noMatches:'No reports match your search.', categoryChart:'Pending reports by category', timeChart:'Pending reports by time of day', contextChart:'Pending reports by context', decisionChart:'Recorded decisions', noChart:'No data available yet', latestActivity:'Latest moderation activity', activityText:'Every decision is listed here with its timestamp and reason.', reportId:'Report ID', reason:'Reason', when:'When', action:'Action', inviteTitle:'Invite a moderator', inviteText:'Create a one-time invitation for a new moderator. It expires after 24 hours.', generate:'Generate invitation', generating:'Generating…', inviteCode:'One-time invitation code', copy:'Copy code', copied:'Invitation code copied.', expires:'Expires', secure:'Share this code securely. It will not be shown again after leaving this page.', inviteError:'Could not create invitation.', inviteSuccess:'Invitation created. Copy the code now.', copiedManual:'Select and copy the code manually.', updated:'Workspace refreshed.', approveSuccess:'Report approved.', rejectSuccess:'Report rejected.', approveError:'Could not update the report.', recent:'Recent decisions', totalPending:'Open queue', reviewTip:'Review each report for relevance, privacy and enough context before approving.', privacyTip:'Remove identifying details. Never publish names, phone numbers or exact addresses.', status:'Status', roleAdmin:'Administrator', roleModerator:'Moderator', noDescription:'No additional description was provided.', filter:'Filter', sort:'Sort', chartNote:'Charts reflect the records currently available to this moderator workspace; they are not citywide incident totals.'
  },
  ru: {
    portal:'РАБОЧЕЕ ПРОСТРАНСТВО МОДЕРАТОРА', title:'Рабочая панель модерации', subtitle:'Единое пространство для проверки сообщений, анализа активности и поддержания достоверности открытых данных.', aiAssistant: 'AI-помощник модератора', aiAssistantText: 'Анализируйте данные модерации, выявляйте закономерности и получайте рекомендации ИИ для поддержки решений.', overview:'Обзор', queue:'Очередь проверки', analytics:'Аналитика', activity:'Журнал действий', admin:'Команда и доступ', signOut:'Выйти', refresh:'Обновить данные', refreshing:'Обновление…', pending:'Ожидают проверки', decisions:'Записано решений', approved:'Одобрено', rejected:'Отклонено', queueTitle:'Сообщения на проверке', search:'Поиск по категории или описанию…', allCategories:'Все категории', oldest:'Сначала старые', newest:'Сначала новые', empty:'Очередь пуста', emptyText:'Сейчас нет сообщений, ожидающих модерации.', incidentDate:'Дата происшествия', time:'Время суток', person:'Участник', context:'Контекст', description:'Описание сообщения', rejectionReason:'Причина отклонения', reasonPlaceholder:'Укажите причину решения модерации…', reject:'Отклонить сообщение', approve:'Одобрить сообщение', pendingStatus:'Ожидает проверки', confirmApprove:'Одобрить это сообщение для публикации?', confirmReject:'Отклонить это сообщение? Решение будет записано.', reasonRequired:'Перед отклонением укажите причину.', loading:'Загрузка панели…', denied:'Доступ запрещён', deniedText:'У этой учётной записи нет прав модератора.', backLogin:'Вернуться ко входу', errorLoad:'Не удалось загрузить рабочую панель.', noHistory:'Действия модерации ещё не зарегистрированы.', noMatches:'По вашему запросу ничего не найдено.', categoryChart:'Сообщения на проверке по категориям', timeChart:'Сообщения по времени суток', contextChart:'Сообщения по контексту', decisionChart:'Записанные решения', noChart:'Пока нет данных', latestActivity:'Последние действия модерации', activityText:'Здесь отображаются решения, время и причины.', reportId:'ID сообщения', reason:'Причина', when:'Время', action:'Действие', inviteTitle:'Пригласить модератора', inviteText:'Создайте одноразовое приглашение для нового модератора. Оно действует 24 часа.', generate:'Создать приглашение', generating:'Создание…', inviteCode:'Одноразовый код приглашения', copy:'Скопировать код', copied:'Код приглашения скопирован.', expires:'Истекает', secure:'Передайте код безопасным способом. После ухода со страницы он больше не будет показан.', inviteError:'Не удалось создать приглашение.', inviteSuccess:'Приглашение создано. Скопируйте код.', copiedManual:'Выделите и скопируйте код вручную.', updated:'Данные панели обновлены.', approveSuccess:'Сообщение одобрено.', rejectSuccess:'Сообщение отклонено.', approveError:'Не удалось обновить сообщение.', recent:'Последние решения', totalPending:'Открытая очередь', reviewTip:'Перед одобрением проверьте уместность сообщения, конфиденциальность и достаточность контекста.', privacyTip:'Удаляйте идентифицирующие сведения. Не публикуйте имена, телефоны и точные адреса.', status:'Статус', roleAdmin:'Администратор', roleModerator:'Модератор', noDescription:'Дополнительное описание не предоставлено.', filter:'Фильтр', sort:'Сортировка', chartNote:'Диаграммы отражают записи, доступные в этой панели модератора, а не общее число происшествий в городе.'
  },
  kk: {
    portal:'МОДЕРАТОРДЫҢ ЖҰМЫС КЕҢІСТІГІ', title:'Модерацияның жұмыс панелі', subtitle:'Хабарламаларды тексеруге, белсенділікті талдауға және ашық деректердің сенімділігін сақтауға арналған ортақ кеңістік.', aiAssistant: 'AI модератор көмекшісі', aiAssistantText: 'Модерация деректерін талдап, үрдістерді анықтап, шешім қабылдауға көмектесетін AI ұсыныстарын алыңыз.', overview:'Шолу', queue:'Тексеру кезегі', analytics:'Талдау', activity:'Әрекеттер журналы', admin:'Топ және қолжетімділік', signOut:'Шығу', refresh:'Деректерді жаңарту', refreshing:'Жаңартылуда…', pending:'Тексеруді күтуде', decisions:'Тіркелген шешімдер', approved:'Мақұлданды', rejected:'Қабылданбады', queueTitle:'Тексеруді күтіп тұрған хабарламалар', search:'Санат немесе сипаттама бойынша іздеу…', allCategories:'Барлық санаттар', oldest:'Алдымен ескілері', newest:'Алдымен жаңалары', empty:'Кезек бос', emptyText:'Қазір модерацияны күтіп тұрған хабарламалар жоқ.', incidentDate:'Оқиға күні', time:'Тәулік уақыты', person:'Қатысушы', context:'Мәнмәтін', description:'Хабарлама сипаттамасы', rejectionReason:'Қабылдамау себебі', reasonPlaceholder:'Модерация шешімінің себебін түсіндіріңіз…', reject:'Хабарламаны қабылдамау', approve:'Хабарламаны мақұлдау', pendingStatus:'Тексеруді күтуде', confirmApprove:'Бұл хабарламаны жариялауға мақұлдайсыз ба?', confirmReject:'Бұл хабарламаны қабылдамайсыз ба? Шешім журналға жазылады.', reasonRequired:'Қабылдамау алдында себебін көрсетіңіз.', loading:'Жұмыс панелі жүктелуде…', denied:'Қолжетімділікке тыйым салынған', deniedText:'Бұл аккаунтта модератор құқығы жоқ.', backLogin:'Кіру бетіне оралу', errorLoad:'Жұмыс панелін жүктеу мүмкін болмады.', noHistory:'Модерация әрекеттері әлі тіркелмеген.', noMatches:'Іздеу бойынша хабарламалар табылмады.', categoryChart:'Санаттар бойынша тексерудегі хабарламалар', timeChart:'Тәулік уақыты бойынша хабарламалар', contextChart:'Мәнмәтін бойынша хабарламалар', decisionChart:'Тіркелген шешімдер', noChart:'Әзірге деректер жоқ', latestActivity:'Соңғы модерация әрекеттері', activityText:'Мұнда шешімдер, уақыты және себептері көрсетіледі.', reportId:'Хабарлама ID', reason:'Себебі', when:'Уақыты', action:'Әрекет', inviteTitle:'Модераторды шақыру', inviteText:'Жаңа модераторға бір реттік шақыру жасаңыз. Ол 24 сағат жарамды.', generate:'Шақыру жасау', generating:'Жасалуда…', inviteCode:'Бір реттік шақыру коды', copy:'Кодты көшіру', copied:'Шақыру коды көшірілді.', expires:'Жарамдылық мерзімі', secure:'Кодты қауіпсіз түрде бөлісіңіз. Бұл беттен шыққаннан кейін ол қайта көрсетілмейді.', inviteError:'Шақыру жасау мүмкін болмады.', inviteSuccess:'Шақыру жасалды. Кодты көшіріңіз.', copiedManual:'Кодты қолмен белгілеп, көшіріңіз.', updated:'Панель деректері жаңартылды.', approveSuccess:'Хабарлама мақұлданды.', rejectSuccess:'Хабарлама қабылданбады.', approveError:'Хабарламаны жаңарту мүмкін болмады.', recent:'Соңғы шешімдер', totalPending:'Ашық кезек', reviewTip:'Мақұлдамас бұрын хабарламаның өзектілігін, құпиялылығын және мәнмәтінінің жеткіліктілігін тексеріңіз.', privacyTip:'Жеке тұлғаны анықтайтын деректерді алып тастаңыз. Аты-жөнді, телефон нөмірін және нақты мекенжайды жарияламаңыз.', status:'Мәртебесі', roleAdmin:'Әкімші', roleModerator:'Модератор', noDescription:'Қосымша сипаттама берілмеген.', filter:'Сүзгі', sort:'Сұрыптау', chartNote:'Диаграммалар осы модератор панелінде қолжетімді жазбаларды көрсетеді; олар қаладағы оқиғалардың жалпы саны емес.'
  }
}

const CATEGORY_NAMES = {
  harassment:{en:'Harassment',ru:'Домогательства',kk:'Қудалау'}, stalking:{en:'Stalking',ru:'Преследование',kk:'Қудалау'}, physical:{en:'Unwanted physical contact',ru:'Нежелательный физический контакт',kk:'Қалаусыз физикалық жанасу'}, threat:{en:'Threats',ru:'Угрозы',kk:'Қоқан-лоқы'}, emotional:{en:'Emotional pressure',ru:'Эмоциональное давление',kk:'Психологиялық қысым'}, drink_spiking:{en:'Drink spiking',ru:'Подмешивание веществ в напиток',kk:'Сусынға зат қосу'}, sexual_violence:{en:'Sexual violence',ru:'Сексуальное насилие',kk:'Жыныстық зорлық'}, unsafe:{en:'Online safety',ru:'Онлайн-безопасность',kk:'Онлайн қауіпсіздік'}, other:{en:'Other',ru:'Другое',kk:'Басқа'}
}
const VALUE_NAMES = {
  morning:{en:'Morning',ru:'Утро',kk:'Таңертең'}, daytime:{en:'Daytime',ru:'День',kk:'Күндіз'}, afternoon:{en:'Afternoon',ru:'День',kk:'Түстен кейін'}, evening:{en:'Evening',ru:'Вечер',kk:'Кешке'}, night:{en:'Night',ru:'Ночь',kk:'Түнде'}, stranger:{en:'Stranger',ru:'Незнакомец',kk:'Бейтаныс адам'}, acquaintance:{en:'Acquaintance',ru:'Знакомый',kk:'Таныс адам'}, known:{en:'Known person',ru:'Знакомый человек',kk:'Таныс адам'}, unknown:{en:'Unknown',ru:'Неизвестно',kk:'Белгісіз'}, public_space:{en:'Public space',ru:'Общественное место',kk:'Қоғамдық орын'}, transport:{en:'Transport',ru:'Транспорт',kk:'Көлік'}, workplace:{en:'Workplace',ru:'Рабочее место',kk:'Жұмыс орны'}, school_university:{en:'School / university',ru:'Школа / университет',kk:'Мектеп / университет'}, leisure_nightlife:{en:'Leisure / nightlife',ru:'Досуг / ночная жизнь',kk:'Демалыс / түнгі өмір'}, online:{en:'Online',ru:'Онлайн',kk:'Онлайн'}, relationship:{en:'Relationship',ru:'Отношения',kk:'Қарым-қатынас'}, none:{en:'None',ru:'Не указано',kk:'Көрсетілмеген'}, not_sure:{en:'Not sure',ru:'Не уверена / не уверен',kk:'Нақты білмеймін'}, approved:{en:'Approved',ru:'Одобрено',kk:'Мақұлданды'}, rejected:{en:'Rejected',ru:'Отклонено',kk:'Қабылданбады'}, edited:{en:'Text edited',ru:'Текст изменён',kk:'Мәтін өңделді'}
}
function locale() { const l = document.documentElement.lang || 'en'; return l.startsWith('ru') ? 'ru' : l.startsWith('kk') ? 'kk' : 'en' }
function human(value, lang) { if (!value) return lang==='ru'?'Не указано':lang==='kk'?'Көрсетілмеген':'Not specified'; const key=String(value).toLowerCase().replaceAll(' ','_'); return VALUE_NAMES[key]?.[lang] || String(value).replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase()) }
function category(value, lang) { const key=String(value||'').toLowerCase().replaceAll(' ','_'); return CATEGORY_NAMES[key]?.[lang] || human(value,lang) }
function date(value, lang, withTime=false) { if (!value) return '—'; const d=new Date(value); if (Number.isNaN(d.getTime())) return String(value); return new Intl.DateTimeFormat(lang==='ru'?'ru-RU':lang==='kk'?'kk-KZ':'en-GB', withTime?{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'long',year:'numeric'}).format(d) }
function groupCounts(items, field, lang, isCategory=false) { const map=new Map(); items.forEach(item=>{ const raw=item[field] || 'not_sure'; const name=isCategory?category(raw,lang):human(raw,lang); map.set(name,(map.get(name)||0)+1) }); return [...map.entries()].sort((a,b)=>b[1]-a[1]).slice(0,7) }
function BarChart({title,items,empty}) { const max=Math.max(1,...items.map(x=>x[1])); return <section className="mw-chart-card"><h3>{title}</h3>{items.length? <div className="mw-bars">{items.map(([name,count])=><div className="mw-bar-row" key={name}><div className="mw-bar-label" title={name}>{name}</div><div className="mw-bar-track"><span style={{width:`${Math.max(4,count/max*100)}%`}}/></div><strong>{count}</strong></div>)}</div>:<p className="mw-empty-chart">{empty}</p>}</section> }

function QueueItem({report,selected,onSelect,lang,t}) {
  return <button type="button" className={`mw-queue-item ${selected?'is-selected':''}`} onClick={onSelect}>
    <div className="mw-queue-item-top"><span className="mw-category-pill">{category(report.category,lang)}</span><span className="mw-pending-pill">{t.pendingStatus}</span></div>
    <p>{report.description||t.noDescription}</p>
    <div className="mw-queue-item-meta"><span>{date(report.incident_date,lang)}</span><span>{human(report.time_of_day,lang)}</span></div>
  </button>
}

function ReportDetail({report,onDecision,onEdited,lang,t}) {
  const [editing,setEditing]=useState(false)
  const [reason,setReason]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{setReason('');setError('')},[report?.id])
  if(!report)return <section className="mw-detail-empty"><span>✦</span><h3>{t.empty}</h3><p>{t.emptyText}</p></section>
  async function decide(action) {
    if(action==='rejected'&&!reason.trim()){setError(t.reasonRequired);return}
    const confirmText=action==='approved'?t.confirmApprove:t.confirmReject
    if(!window.confirm(confirmText))return
    setBusy(true);setError('')
    try{await onDecision(report.id,action,reason)}
    catch(e){setError(e.message||t.approveError)}
    finally{setBusy(false)}
  }
  return <article className="mw-detail-panel">
    <div className="mw-detail-heading">
      <div><span className="mw-detail-kicker">{t.description}</span><h3>{category(report.category,lang)}</h3></div>
      <span className="mw-pending-pill">{t.pendingStatus}</span>
    </div>
    <div className="mw-detail-id"><span>{t.reportId}</span><code>{String(report.id).slice(0,12)}</code><time>{date(report.created_day||report.incident_date,lang)}</time></div>
    <ReportDescriptionEditor report={report} language={lang} onSaved={onEdited} onEditingChange={setEditing} />
    <ReportAIAnalysis report={report} language={lang} />
    <div className="mw-detail-facts">
      <div><span>{t.incidentDate}</span><strong>{date(report.incident_date,lang)}</strong></div>
      <div><span>{t.time}</span><strong>{human(report.time_of_day,lang)}</strong></div>
      <div><span>{t.person}</span><strong>{human(report.who,lang)}</strong></div>
      <div><span>{t.context}</span><strong>{human(report.context,lang)}</strong></div>
    </div>
    <div className="mw-review-guidance"><span>✧</span><div><strong>{lang==='ru'?'Перед публикацией':lang==='kk'?'Жарияламас бұрын':'Before publication'}</strong><p>{t.privacyTip}</p></div></div>
    <label className="mw-reason-label">{t.rejectionReason}<textarea value={reason} onChange={e=>setReason(e.target.value)} maxLength={1000} placeholder={t.reasonPlaceholder}/></label>
    {error&&<p className="moderator-message is-error" role="alert">{error}</p>}
    <div className="mw-detail-actions"><button className="mw-btn mw-btn-danger" onClick={()=>decide('rejected')} disabled={busy||editing||!reason.trim()}>{busy?'…':t.reject}</button><button className="mw-btn mw-btn-primary" onClick={()=>decide('approved')} disabled={busy||editing}>{busy?'…':t.approve}</button></div>
  </article>
}

export default function ModeratorDashboard() {
  const [lang,setLang]=useState(locale)
  useEffect(()=>{const root=document.documentElement;const observer=new MutationObserver(()=>setLang(locale()));observer.observe(root,{attributes:true,attributeFilter:['lang']});return()=>observer.disconnect()},[])
  const t=COPY[lang]
  const [role,setRole]=useState(null); const [access,setAccess]=useState('checking'); const [section,setSection]=useState('overview')
  const [reports,setReports]=useState([]); const [history,setHistory]=useState([]); const [loading,setLoading]=useState(true); const [refreshing,setRefreshing]=useState(false); const [error,setError]=useState(''); const [message,setMessage]=useState('')
  const [search,setSearch]=useState(''); const [categoryFilter,setCategoryFilter]=useState('all'); const [sort,setSort]=useState('oldest'); const [selectedReportId,setSelectedReportId]=useState(null)
  const [inviteLoading,setInviteLoading]=useState(false); const [createdInvite,setCreatedInvite]=useState(null)
  async function loadData(showRefresh=false) { if(showRefresh)setRefreshing(true);setError('');try{const [pending,logs]=await Promise.all([getPendingReports(),getModerationHistory()]);setReports(pending);setHistory(logs);if(showRefresh)setMessage(t.updated)}catch(e){setError(e.message||t.errorLoad)}finally{setLoading(false);setRefreshing(false)} }
  useEffect(()=>{let active=true;(async()=>{try{const currentRole=await getModeratorRole();if(!active)return;if(!currentRole){setAccess('denied');setLoading(false);return}setRole(currentRole);setAccess('granted');await loadData()}catch(e){if(active){setError(e.message||t.errorLoad);setLoading(false)}}})();return()=>{active=false}},[])
  async function handleDecision(id,action,reason){await moderateReport(id,action,reason);setReports(cur=>cur.filter(r=>r.id!==id));setMessage(action==='approved'?t.approveSuccess:t.rejectSuccess);await loadData()}
  function handleEdited(id,description){setReports(cur=>cur.map(r=>r.id===id?{...r,description}:r));getModerationHistory().then(setHistory).catch(()=>{})}
  async function createInvite(){setInviteLoading(true);setError('');setMessage('');try{const result=await createModeratorInvite();if(!result?.ok||!result?.invitationCode)throw new Error(t.inviteError);setCreatedInvite({code:result.invitationCode,expiresAt:result.expiresAt});setMessage(t.inviteSuccess)}catch(e){setError(e.message||t.inviteError)}finally{setInviteLoading(false)}}
  async function copyInvite(){if(!createdInvite?.code)return;try{await navigator.clipboard.writeText(createdInvite.code);setMessage(t.copied)}catch{setMessage(t.copiedManual)}}
  async function logout(){try{await signOut();window.location.hash='/moderator/login'}catch(e){setError(e.message)}}
  const filtered=useMemo(()=>reports.filter(r=>{const q=search.toLowerCase();const matches=!q||[r.description,r.category,r.context,r.who].some(v=>String(v||'').toLowerCase().includes(q));return matches&&(categoryFilter==='all'||r.category===categoryFilter)}).sort((a,b)=>{const av=new Date(a.created_day||a.incident_date||0).getTime();const bv=new Date(b.created_day||b.incident_date||0).getTime();return sort==='oldest'?av-bv:bv-av}),[reports,search,categoryFilter,sort])
  const selectedReport=filtered.find(r=>r.id===selectedReportId)||filtered[0]||null
  const approved=history.filter(x=>x.action==='approved').length;const rejected=history.filter(x=>x.action==='rejected').length;const decisions=approved+rejected
  const categories=groupCounts(reports,'category',lang,true);const times=groupCounts(reports,'time_of_day',lang);const contexts=groupCounts(reports,'context',lang)
  if(access==='checking'||loading)return <div className="mw-loading"><div className="mw-spinner"/><p>{t.loading}</p></div>
  if(access==='denied')return <div className="mw-denied"><h1>{t.denied}</h1><p>{t.deniedText}</p><a className="mw-btn mw-btn-primary" href="#/moderator/login">{t.backLogin}</a></div>
  const nav=[['overview','◫',t.overview],['queue','▤',t.queue],['analytics','▥',t.analytics],['activity','◷',t.activity], ['ai-assistant', '✦', t.aiAssistant],...(role==='admin'?[['admin','⚙',t.admin]]:[])]
  return <div className="moderator-workspace"><aside className="mw-sidebar"><a href="#/moderator/dashboard" className="mw-brand"><Logo size={34}/><span>BeSafe <small>MODERATION</small></span></a><div className="mw-side-label">{t.portal}</div><nav className="mw-side-nav" aria-label="Moderator navigation">{nav.map(([id,icon,label])=><button key={id} className={section===id?'active':''} onClick={()=>{setSection(id);setMessage('');setError('')}}><span className="mw-nav-icon">{icon}</span>{label}{id==='queue'&&<b>{reports.length}</b>}</button>)}</nav><div className="mw-sidebar-bottom"><div className="mw-security-note"><span>●</span><div><strong>{lang==='ru'?'Защищённая зона':lang==='kk'?'Қорғалған аймақ':'Secure workspace'}</strong><small>{lang==='ru'?'Доступ только для команды':lang==='kk'?'Тек топқа қолжетімді':'Team access only'}</small></div></div><button className="mw-signout" onClick={logout}>↗ {t.signOut}</button></div></aside>
    <div className="mw-main"><header className="mw-topbar"><div className="mw-breadcrumb">BeSafe <span>/</span> {t.portal}</div><div className="mw-top-actions"><LanguageAccessibility/><span className="mw-role-tag">{role==='admin'?t.roleAdmin:t.roleModerator}</span><button className="mw-refresh" onClick={()=>loadData(true)} disabled={refreshing} title={t.refresh}>↻ <span>{refreshing?t.refreshing:t.refresh}</span></button></div></header>
      <main className="mw-content">

<div className="mw-page-heading">
  <div>
    <p className="mw-eyebrow">{t.portal}</p>

    <h1>
      {section === 'overview' && t.title}
      {section === 'queue' && t.queueTitle}
      {section === 'analytics' && t.analytics}
      {section === 'activity' && t.activity}
      {section === 'ai-assistant' && t.aiAssistant}
      {section === 'admin' && t.admin}
    </h1>

    <p>
      {section === 'overview' && t.subtitle}
      {section === 'queue' && t.reviewTip}
      {section === 'analytics' && t.chartNote}
      {section === 'activity' && t.activityText}
      {section === 'ai-assistant' && t.aiAssistantText}
      {section === 'admin' && t.inviteText}
    </p>
  </div>

  <div className="mw-heading-status">
    <span className="mw-live-dot" />
    {lang === 'ru'
      ? 'Система активна'
      : lang === 'kk'
        ? 'Жүйе белсенді'
        : 'Workspace active'}
  </div>
</div>

      {error&&<div className="mw-alert error" role="alert">{error}</div>}{message&&<div className="mw-alert success" role="status">{message}</div>}
      {section==='overview'&&<><div className="mw-kpi-grid"><button className="mw-kpi" onClick={()=>setSection('queue')}><span>{t.pending}</span><strong>{reports.length}</strong><small>{t.totalPending} ↗</small></button><button className="mw-kpi" onClick={()=>setSection('activity')}><span>{t.decisions}</span><strong>{decisions}</strong><small>{t.recent} ↗</small></button><div className="mw-kpi"><span>{t.approved}</span><strong>{approved}</strong><small>{lang==='ru'?'По журналу решений':lang==='kk'?'Шешімдер журналы бойынша':'From decision log'}</small></div><div className="mw-kpi"><span>{t.rejected}</span><strong>{rejected}</strong><small>{lang==='ru'?'По журналу решений':lang==='kk'?'Шешімдер журналы бойынша':'From decision log'}</small></div></div><div className="mw-overview-grid"><BarChart title={t.categoryChart} items={categories} empty={t.noChart}/><BarChart title={t.timeChart} items={times} empty={t.noChart}/></div><div className="mw-bottom-grid"><section className="mw-panel mw-guidance"><h2>{lang==='ru'?'Контрольный список проверки':lang==='kk'?'Тексеру тізімі':'Review checklist'}</h2><div className="mw-check-row"><span>✓</span><p>{t.reviewTip}</p></div><div className="mw-check-row"><span>✓</span><p>{t.privacyTip}</p></div><button className="mw-text-link" onClick={()=>setSection('queue')}>{t.queue} →</button></section><section className="mw-panel"><div className="mw-panel-heading"><h2>{t.latestActivity}</h2><button className="mw-text-link" onClick={()=>setSection('activity')}>{t.activity} →</button></div>{history.slice(0,4).length?history.slice(0,4).map(item=><div className="mw-activity-row" key={item.id}><span className={item.action==='approved'?'approved':'rejected'}>{item.action==='approved'?'✓':'×'}</span><div><strong>{human(item.action,lang)}</strong><small>{t.reportId}: {item.report_id}</small></div><time>{date(item.created_at,lang,true)}</time></div>):<p className="mw-muted">{t.noHistory}</p>}</section></div></>}
      {section==='queue'&&<section className="mw-panel mw-queue-panel"><div className="mw-panel-heading"><div><h2>{t.queueTitle}</h2><p>{t.reviewTip}</p></div><span className="mw-count-pill">{filtered.length} / {reports.length}</span></div><div className="mw-toolbar"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={t.search} aria-label={t.search}/><select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)} aria-label={t.filter}><option value="all">{t.allCategories}</option>{[...new Set(reports.map(r=>r.category).filter(Boolean))].map(c=><option key={c} value={c}>{category(c,lang)}</option>)}</select><select value={sort} onChange={e=>setSort(e.target.value)} aria-label={t.sort}><option value="oldest">{t.oldest}</option><option value="newest">{t.newest}</option></select></div>{filtered.length?<div className="mw-review-workbench"><div className="mw-queue-list" aria-label={t.queueTitle}>{filtered.map(report=><QueueItem key={report.id} report={report} selected={selectedReport?.id===report.id} onSelect={()=>setSelectedReportId(report.id)} lang={lang} t={t}/>)}</div><ReportDetail key={selectedReport?.id||'empty'} report={selectedReport} onDecision={handleDecision} onEdited={handleEdited} lang={lang} t={t}/></div>:<div className="mw-empty-state"><span>✓</span><h3>{search||categoryFilter!=='all'?t.noMatches:t.empty}</h3><p>{t.emptyText}</p></div>}</section>}
      
      {section === 'analytics' && (
        <>
          <div className="mw-kpi-grid compact">
            <div className="mw-kpi">
              <span>{t.pending}</span>
              <strong>{reports.length}</strong>
            </div>
            <div className="mw-kpi">
              <span>{t.approved}</span>
              <strong>{approved}</strong>
            </div>
            <div className="mw-kpi">
              <span>{t.rejected}</span>
              <strong>{rejected}</strong>
            </div>
            <div className="mw-kpi">
              <span>{t.decisions}</span>
              <strong>{decisions}</strong>
            </div>
          </div>

          <div className="mw-overview-grid">
            <BarChart title={t.categoryChart} items={categories} empty={t.noChart} />
            <BarChart title={t.timeChart} items={times} empty={t.noChart} />
            <BarChart title={t.contextChart} items={contexts} empty={t.noChart} />

            <section className="mw-chart-card">
              <h3>{t.decisionChart}</h3>

              {decisions ? (
                <>
                  <div className="mw-decision-meter">
                    <div
                      style={{
                        width: `${approved / decisions * 100}%`
                      }}
                    />
                    <div
                      style={{
                        width: `${rejected / decisions * 100}%`
                      }}
                    />
                  </div>

                  <div className="mw-legend">
                    <span>
                      <i className="good" /> {t.approved}: {approved}
                    </span>
                    <span>
                      <i className="bad" /> {t.rejected}: {rejected}
                    </span>
                  </div>
                </>
              ) : (
                <p className="mw-empty-chart">{t.noChart}</p>
              )}
            </section>
          </div>
        </>
      )}

      {section==='activity'&&<section className="mw-panel"><div className="mw-panel-heading"><div><h2>{t.latestActivity}</h2><p>{t.activityText}</p></div><span className="mw-count-pill">{history.length}</span></div>{history.length?<div className="mw-table-wrap"><table className="mw-table"><thead><tr><th>{t.action}</th><th>{t.reportId}</th><th>{t.reason}</th><th>{t.when}</th></tr></thead><tbody>{history.map(item=><tr key={item.id}><td><span className={`mw-action-tag ${item.action}`}>{human(item.action,lang)}</span></td><td className="mono">{item.report_id}</td><td>{item.reason||'—'}</td><td>{date(item.created_at,lang,true)}</td></tr>)}</tbody></table></div>:<div className="mw-empty-state"><h3>{t.noHistory}</h3></div>}</section>}
      {section === 'ai-assistant' && (
  <section className="mw-panel">
    <ModeratorAssistant language={lang} />
  </section>
)}
      {section==='admin'&&role==='admin'&&<section className="mw-panel mw-admin-panel"><div className="mw-panel-heading"><div><h2>{t.inviteTitle}</h2><p>{t.inviteText}</p></div><span className="mw-admin-icon">＋</span></div><button className="mw-btn mw-btn-primary" onClick={createInvite} disabled={inviteLoading}>{inviteLoading?t.generating:t.generate}</button>{createdInvite&&<div className="mw-invite-result"><label>{t.inviteCode}<input readOnly value={createdInvite.code} onFocus={e=>e.target.select()}/></label><button className="mw-btn mw-btn-secondary" onClick={copyInvite}>{t.copy}</button><p>{t.expires}: {date(createdInvite.expiresAt,lang,true)}</p><small>{t.secure}</small></div>}</section>}
      </main><footer className="mw-footer"><span>BeSafe · Moderator workspace</span><span>{lang==='ru'?'Конфиденциальные данные — только для авторизованных модераторов':lang==='kk'?'Құпия деректер тек рұқсаты бар модераторларға арналған':'Confidential information · Authorized moderators only'}</span></footer>
    </div></div>
}
