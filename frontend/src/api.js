import { getLlmConfig } from './llmConfig'

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8000'
).replace(/\/+$/, '')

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
