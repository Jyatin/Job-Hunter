import { getLlmConfig } from './llmConfig'

// Use same-origin relative URLs so Vite proxy (dev) and Vercel rewrites (prod)
// route API calls without cross-origin or browser-shield issues.
export const API_BASE_URL = ''

export function apiFetch(path, options = {}) {
  const { model, apiKey } = getLlmConfig()

  const headers = {
    ...options.headers,
    'X-Llm-Model': model,
  }
  if (apiKey) {
    headers['X-Llm-Api-Key'] = apiKey
  }

  return fetch(`${API_BASE_URL}${path}`, { ...options, headers })
}
