import { supabase } from './supabaseClient'

// The ONLY place where the frontend talks to the backend.
// Components import these functions and never call Supabase directly.
// See docs/api-contract.md.

// Returns all approved reports for the map.
export async function getApprovedReports() {
  const { data, error } = await supabase
    .from('reports')
    .select('id, lat, lng, category, who, context, time_of_day, incident_date')
    .eq('status', 'approved')
    .order('incident_date', { ascending: false })

  if (error) throw new Error(error.message)
  return data
}

// Sends a new anonymous report through the Edge Function `submit-report`,
// which checks the captcha first. The report stays "pending" until a moderator approves it.
// report: { lat, lng, category, who, context, motivation, time_of_day,
//           incident_date, description, lang }
export async function createReport(report, captchaToken) {
  const { error } = await supabase.functions.invoke('submit-report', {
    body: { report, captchaToken },
  })

  if (error) {
    // The function answers with { error: "message" }; show that message if present
    let message = error.message
    try {
      const body = await error.context.json()
      if (body?.error) message = body.error
    } catch {
      // keep the default message
    }
    throw new Error(message)
  }
}
