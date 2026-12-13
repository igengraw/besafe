
import { supabase } from './supabaseClient'

// Get reports waiting for moderation.
export async function getPendingReports() {
  const { data, error } = await supabase
    .from('reports')
    .select(`
      id,
      category,
      who,
      context,
      motivation,
      lat,
      lng,
      incident_date,
      time_of_day,
      description,
      created_day,
      status
    `)
    .eq('status', 'pending')
    .order('created_day', { ascending: true })

  if (error) throw new Error(error.message)

  return data ?? []
}

// Approve or reject a report through the secure database function.
export async function moderateReport(reportId, action, reason = null) {
  if (!['approved', 'rejected'].includes(action)) {
    throw new Error('Invalid moderation action')
  }

  if (action === 'rejected' && !reason?.trim()) {
    throw new Error('A rejection reason is required')
  }

  const { data, error } = await supabase.rpc('moderate_report', {
    p_report_id: reportId,
    p_action: action,
    p_reason: reason?.trim() || null,
  })

  if (error) throw new Error(error.message)

  return data
}

// Replace the description of a pending report, to remove personal data.
// The previous text is not kept.
export async function updateReportDescription(reportId, description) {
  const { data, error } = await supabase.rpc('edit_report_description', {
    p_report_id: reportId,
    p_description: description,
  })

  if (error) throw new Error(error.message)

  return data
}

// Get the team's latest decisions and edits.
export async function getModerationHistory() {
  const { data, error } = await supabase
    .from('moderation_log')
    .select(`
      id,
      report_id,
      action,
      reason,
      created_at
    `)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) throw new Error(error.message)

  return data ?? []
}
