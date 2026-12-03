import { createClient } from 'npm:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const CATEGORIES = ['harassment', 'stalking', 'threat', 'physical', 'emotional', 'drink_spiking', 'sexual_violence', 'unsafe', 'other']
const WHO = ['known', 'unknown']
const CONTEXTS = ['home', 'public_space', 'transport', 'workplace', 'school_university', 'leisure_nightlife', 'relationship', 'online', 'medical', 'other']
const MOTIVATIONS = ['misogyny', 'queerphobia', 'transphobia', 'racism', 'ableism', 'ageism', 'abuse_of_power', 'personal_conflict', 'none', 'other']
const TIMES = ['morning', 'afternoon', 'evening', 'night']
const LANGS = ['en', 'ru', 'kk']

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

function optional(list: string[], value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === '') return null
  return typeof value === 'string' && list.includes(value) ? value : undefined
}

function validate(r: Record<string, unknown>): { report?: Record<string, unknown>; error?: string } {
  if (typeof r.lat !== 'number' || r.lat < -90 || r.lat > 90) return { error: 'Invalid latitude' }
  if (typeof r.lng !== 'number' || r.lng < -180 || r.lng > 180) return { error: 'Invalid longitude' }
  if (typeof r.category !== 'string' || !CATEGORIES.includes(r.category)) return { error: 'Invalid category' }

  const who = optional(WHO, r.who)
  const context = optional(CONTEXTS, r.context)
  const motivation = optional(MOTIVATIONS, r.motivation)
  const time_of_day = optional(TIMES, r.time_of_day)
  const lang = optional(LANGS, r.lang)
  if ([who, context, motivation, time_of_day, lang].includes(undefined)) return { error: 'Invalid optional field' }

  let incident_date: string | undefined
  if (r.incident_date) {
    if (typeof r.incident_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(r.incident_date)) return { error: 'Invalid date' }
    incident_date = r.incident_date
  }

  let description: string | null = null
  if (typeof r.description === 'string' && r.description.trim()) {
    description = r.description.trim()
    if (description.length > 1000) return { error: 'Description is too long' }
  }

  return {
    report: { lat: r.lat, lng: r.lng, category: r.category, who, context, motivation, time_of_day, lang, description, ...(incident_date ? { incident_date } : {}) },
  }
}

async function captchaIsValid(token: string): Promise<boolean> {
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY')
  if (!secret) throw new Error('TURNSTILE_SECRET_KEY is not set')
  const form = new FormData()
  form.append('secret', secret)
  form.append('response', token)

  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form })
  const data = await res.json()
  return data.success === true
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  let body: { report?: Record<string, unknown>; captchaToken?: unknown }
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid request' }, 400)
  }

  if (typeof body.captchaToken !== 'string' || !body.captchaToken) {
    return json({ error: 'Captcha is required' }, 400)
  }

  try {
    if (!(await captchaIsValid(body.captchaToken))) {
      return json({ error: 'Captcha verification failed' }, 403)
    }

    const { report, error } = validate(body.report ?? {})
    if (error || !report) return json({ error }, 400)

    const secretKeys = Deno.env.get('SUPABASE_SECRET_KEYS')
    const adminKey = (secretKeys && JSON.parse(secretKeys).default) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, adminKey, { auth: { persistSession: false } })

    const { error: dbError } = await admin.from('reports').insert(report)
    if (dbError) {
      console.error('Insert failed:', dbError.message) // never log the report itself
      return json({ error: 'Could not save the report' }, 500)
    }
    return json({ ok: true })
  } catch (e) {
    console.error('submit-report error:', (e as Error).message)
    return json({ error: 'Server error' }, 500)
  }
})
