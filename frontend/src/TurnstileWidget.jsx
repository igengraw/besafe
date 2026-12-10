import { useEffect, useRef } from 'react'

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let scriptPromise = null

function loadScript() {
  if (window.turnstile) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = SCRIPT_SRC
      s.async = true
      s.onload = resolve
      s.onerror = reject
      document.head.appendChild(s)
    })
  }
  return scriptPromise
}

// Cloudflare Turnstile captcha.
// onToken(token) is called when the check passes, onToken(null) when it expires or fails.
// onToken must be a stable function (e.g. a setState).
export default function TurnstileWidget({ onToken }) {
  const ref = useRef(null)

  useEffect(() => {
    let widgetId = null
    let cancelled = false

    loadScript().then(() => {
      if (cancelled || !ref.current) return
      widgetId = window.turnstile.render(ref.current, {
        sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
        theme: 'auto',
        callback: (token) => onToken(token),
        'expired-callback': () => onToken(null),
        'error-callback': () => onToken(null),
      })
    })

    return () => {
      cancelled = true
      if (widgetId !== null && window.turnstile) window.turnstile.remove(widgetId)
    }
  }, [onToken])

  return <div ref={ref} />
}
