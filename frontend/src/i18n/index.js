import { en } from './en'
import { fr } from './fr'

const DICTIONARIES = { en, fr }
const STORAGE_KEY = 'jobhunter_lang'

let currentLang = localStorage.getItem(STORAGE_KEY) || 'en'
const listeners = new Set()

export function getLanguage() {
  return currentLang
}

export function setLanguage(lang) {
  if (DICTIONARIES[lang]) {
    currentLang = lang
    localStorage.setItem(STORAGE_KEY, lang)
    listeners.forEach((fn) => fn(lang))
  }
}

export function subscribeLanguage(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function t(path, ...args) {
  const dict = DICTIONARIES[currentLang] || en
  const parts = path.split('.')
  let current = dict

  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part]
    } else {
      // Fallback to English dictionary
      let fallback = en
      for (const p of parts) {
        if (fallback && typeof fallback === 'object' && p in fallback) {
          fallback = fallback[p]
        } else {
          return path
        }
      }
      current = fallback
      break
    }
  }

  if (typeof current === 'function') {
    return current(...args)
  }
  return current ?? path
}

export { en, fr }

