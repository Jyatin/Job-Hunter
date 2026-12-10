import { getLlmConfig } from './llmConfig'

// Use same-origin relative URLs so Vite proxy (dev) and Vercel rewrites (prod)
// route API calls without cross-origin or browser-shield issues.
export const API_BASE_URL = ''

export function getSessionId() {
  try {
    let sid = localStorage.getItem('jobhunter_session_id')
    if (!sid) {
      sid = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
      localStorage.setItem('jobhunter_session_id', sid)
    }
    return sid
  } catch {
    return 'default'
  }
}

export function apiFetch(path, options = {}) {
  const { model, apiKey } = getLlmConfig()

  const headers = {
    ...options.headers,
    'X-Llm-Model': model,
    'X-Session-Id': getSessionId(),
  }
  if (apiKey) {
    headers['X-Llm-Api-Key'] = apiKey
  }

  return fetch(`${API_BASE_URL}${path}`, { ...options, headers })
}
