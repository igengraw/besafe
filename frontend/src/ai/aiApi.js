import { supabase } from '../api/supabaseClient'

async function invokeAI(functionName, body) {
  const { data, error } = await supabase.functions.invoke(functionName, { body })
  if (error) {
    let message = error.message || 'AI service is temporarily unavailable.'
    try {
      const payload = await error.context?.json()
      if (payload?.error) message = payload.error
    } catch {
      // Keep the safe generic message.
    }
    throw new Error(message)
  }
  if (!data?.ok) throw new Error(data?.error || 'AI service is temporarily unavailable.')
  return data
}

export function askBeSafe(message, language = 'en', history = []) {
  return invokeAI('ai-assistant', { message, language, history })
}

export function improveReportDescription(description, language = 'en') {
  return invokeAI('ai-assistant', {
    mode: 'report_assist',
    message: description,
    language,
  })
}

export function analyzeReport(reportId) {
  return invokeAI('ai-moderator-copilot', { action: 'analyze', reportId })
}

// Suggests a description with personal data masked. Nothing is saved.
export function maskPersonalData(reportId) {
  return invokeAI('ai-moderator-copilot', { action: 'mask', reportId })
}

export function askModeratorCopilot(question, language = 'en') {
  return invokeAI('ai-moderator-copilot', { action: 'insights', question, language })
}
