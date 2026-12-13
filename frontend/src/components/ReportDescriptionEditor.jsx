import { useState } from 'react'
import { updateReportDescription } from '../api/moderation'
import { maskPersonalData } from '../ai/aiApi'

const COPY = {
  en: { edit:'Edit text', mask:'Hide personal data with AI', masking:'Checking…', save:'Save text', saving:'Saving…', cancel:'Cancel', label:'Edited description', found:'Suggested version: personal data is replaced with █████. Check every line, then save.', none:'No personal data was found. AI can miss things, so read the text yourself.', noAi:'AI is unavailable. Only phone numbers, emails and addresses were checked: look for names and other details yourself.', hint:'Remove only what could identify someone. Keep the meaning. The original text will not be kept.', pending:'Save or cancel the text changes before making a decision.', empty:'No additional description was provided.', error:'Could not complete the action.' },
  ru: { edit:'Редактировать текст', mask:'Скрыть личные данные с ИИ', masking:'Проверяем…', save:'Сохранить текст', saving:'Сохраняем…', cancel:'Отмена', label:'Исправленное описание', found:'Предложенный вариант: личные данные заменены на █████. Проверьте каждую строку и сохраните.', none:'Личные данные не найдены. ИИ может ошибаться, поэтому прочитайте текст сами.', noAi:'ИИ недоступен. Проверены только телефоны, почта и адреса: имена и другие детали найдите сами.', hint:'Убирайте только то, по чему можно узнать человека. Смысл не меняйте. Исходный текст не сохранится.', pending:'Сохраните или отмените правки текста, прежде чем принять решение.', empty:'Дополнительное описание не предоставлено.', error:'Не удалось выполнить действие.' },
  kk: { edit:'Мәтінді өңдеу', mask:'Жеке деректерді ЖИ арқылы жасыру', masking:'Тексерілуде…', save:'Мәтінді сақтау', saving:'Сақталуда…', cancel:'Бас тарту', label:'Түзетілген сипаттама', found:'Ұсынылған нұсқа: жеке деректер █████ белгісімен ауыстырылды. Әр жолды тексеріп, сақтаңыз.', none:'Жеке деректер табылмады. ЖИ қателесуі мүмкін, мәтінді өзіңіз оқып шығыңыз.', noAi:'ЖИ қолжетімсіз. Тек телефон, пошта және мекенжай тексерілді: есімдер мен басқа мәліметтерді өзіңіз іздеңіз.', hint:'Адамды тануға мүмкіндік беретін деректерді ғана алып тастаңыз. Мағынасын өзгертпеңіз. Бастапқы мәтін сақталмайды.', pending:'Шешім қабылдамас бұрын мәтін өзгерістерін сақтаңыз немесе бас тартыңыз.', empty:'Қосымша сипаттама берілмеген.', error:'Әрекетті орындау мүмкін болмады.' },
}

// Shows a report description and lets a moderator remove personal data from it.
// AI only fills the text field; nothing changes until the moderator saves.
// onEditingChange(true) tells the parent to block the decision buttons.
export default function ReportDescriptionEditor({ report, language = 'en', onSaved, onEditingChange }) {
  const [draft, setDraft] = useState(null) // null = not editing
  const [busy, setBusy] = useState('') // '' | 'mask' | 'save'
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const t = COPY[language] || COPY.en
  const editing = draft !== null

  function edit(text) {
    setDraft(text)
    onEditingChange(text !== null)
  }

  function cancel() {
    edit(null)
    setNote('')
    setError('')
  }

  async function mask() {
    setBusy('mask')
    setNote('')
    setError('')
    try {
      const result = await maskPersonalData(report.id)
      if (result.changed) edit(result.masked)
      setNote(!result.aiUsed ? t.noAi : result.changed ? t.found : t.none)
    } catch (e) {
      setError(e.message || t.error)
    } finally {
      setBusy('')
    }
  }

  async function save() {
    setBusy('save')
    setError('')
    try {
      const result = await updateReportDescription(report.id, draft)
      onSaved(report.id, result.description)
      cancel()
    } catch (e) {
      setError(e.message || t.error)
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="mw-description-editor">
      {editing ? (
        <label className="mw-reason-label">
          {t.label}
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} rows={6} disabled={Boolean(busy)} />
        </label>
      ) : (
        <div className="mw-detail-description" data-no-translate><p>{report.description || t.empty}</p></div>
      )}

      {note && <p className="mw-editor-note" role="status">{note}</p>}
      {editing && <p className="mw-editor-note">{t.hint} {t.pending}</p>}
      {error && <p className="moderator-message is-error" role="alert">{error}</p>}

      <div className="mw-editor-actions">
        {editing ? (
          <>
            <button type="button" className="mw-btn mw-btn-primary" onClick={save} disabled={Boolean(busy)}>{busy === 'save' ? t.saving : t.save}</button>
            <button type="button" className="mw-btn mw-btn-secondary" onClick={cancel} disabled={Boolean(busy)}>{t.cancel}</button>
          </>
        ) : report.description && (
          <>
            <button type="button" className="mw-btn mw-btn-secondary" onClick={mask} disabled={Boolean(busy)}>{busy === 'mask' ? t.masking : `✦ ${t.mask}`}</button>
            <button type="button" className="mw-btn mw-btn-secondary" onClick={() => { setNote(''); setError(''); edit(report.description) }} disabled={Boolean(busy)}>{t.edit}</button>
          </>
        )}
      </div>
    </div>
  )
}
