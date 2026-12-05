import { useState, useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import JobMap from './JobMap'
import CVPreview from './CVPreview'
import { apiFetch } from '../api'
import { t } from '../i18n'

// ── Brand colors ──────────────────────────────────────────────
const C = {
  sarcelle:    '#0F766E',
  sarcelleDark:'#0D655E',
  terreCuite:  '#D9633A',
  creme:       '#FBF8F3',
  ardoise:     '#2A2521',
  pointFort:   '#3B7A57',
  aTravailler: '#C88A2E',
  ecartFort:   '#B4443C',
}

const DEFAULT_COUNTRY = 'IN'

// ── Providers Modal ───────────────────────────────────────────
function ProvidersModal({ onClose }) {
  const [statuses, setStatuses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('http://localhost:8000/jobs/providers/status')
      .then((r) => r.json())
      .then((data) => setStatuses(data.providers || []))
      .catch(() => setStatuses([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
        <div className="flex justify-between items-center border-b pb-3">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            🌐 {t('international.providersModalTitle')}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg">✕</button>
        </div>

        {loading ? (
          <p className="text-xs text-gray-500 py-4 text-center">Checking provider statuses...</p>
        ) : (
          <div className="space-y-3">
            {statuses.map((p) => {
              const isWorking = p.status === 'WORKING'
              const isPending = p.status === 'NOT CONFIGURED'
              return (
                <div key={p.name} className="p-3 rounded-xl border border-gray-100 bg-gray-50/70 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-800">{p.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isWorking ? 'bg-emerald-100 text-emerald-700' :
                      isPending ? 'bg-amber-100 text-amber-700' : 'bg-gray-200 text-gray-700'
                    }`}>
                      {p.status}
                    </span>
                  </div>
                  <p className="text-gray-500 text-[11px] leading-relaxed">{p.message}</p>
                </div>
              )
            })}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Top banner with International Location System ─────────────
function TopBar({
  keywords, setKeywords,
  country, setCountry,
  city, setCity,
  workplaceType, setWorkplaceType,
  countries, cities,
  contractType, setContractType,
  experience, setExperience,
  isSearching, onSearch, onSearchImmediate,
  onShowCV, onOpenProviders,
}) {
  const fileRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState(null)
  const [showAdvanced, setShowAdvanced] = useState(false)

  async function handleUpload(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    setUploadMsg(null)
    const form = new FormData()
    form.append('file', file)
    try {
      const res = await fetch('http://localhost:8000/cv/import', { method: 'POST', body: form })
      if (!res.ok) throw new Error()
      setUploadMsg(t('jobSearch.cvImported'))
      setTimeout(() => setUploadMsg(null), 3000)
    } catch {
      setUploadMsg(t('jobSearch.cvImportError'))
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const activeFiltersCount = (contractType ? 1 : 0) + (experience ? 1 : 0) + (workplaceType !== 'ANY' ? 1 : 0)

  return (
    <div className="shrink-0 bg-white border-b border-gray-200 px-4 py-2.5 shadow-sm space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Search Inputs */}
        <form onSubmit={onSearch} className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          {/* Keywords */}
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <span className="absolute left-2.5 top-2 text-gray-400 text-xs">🔍</span>
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="Job title, skills (e.g. AI Engineer, Python)..."
              className="w-full border border-gray-200 rounded-lg pl-7 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2"
              style={{ '--tw-ring-color': C.sarcelle }}
            />
          </div>

          {/* Country Selector */}
          <div className="flex items-center gap-1">
            <span className="text-xs text-gray-400">🌍</span>
            <select
              value={country}
              onChange={(e) => {
                const newC = e.target.value
                setCountry(newC)
                setCity('')
                onSearchImmediate?.(keywords, newC, '', workplaceType)
              }}
              className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-medium focus:outline-none bg-white"
            >
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {t(`countries.${c.code}`) || c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Dynamic City Selector */}
          <div className="flex items-center gap-1">
            <span className="text-xs text-gray-400">📍</span>
            <select
              value={city}
              onChange={(e) => {
                const newCity = e.target.value
                setCity(newCity)
                onSearchImmediate?.(keywords, country, newCity, workplaceType)
              }}
              className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none bg-white max-w-[140px]"
            >
              <option value="">{t('international.allCities')}</option>
              {cities.map((ct) => (
                <option key={ct.name} value={ct.name}>
                  {ct.name}
                </option>
              ))}
            </select>
          </div>

          {/* Workplace quick toggle */}
          <select
            value={workplaceType}
            onChange={(e) => {
              const newWp = e.target.value
              setWorkplaceType(newWp)
              onSearchImmediate?.(keywords, country, city, newWp)
            }}
            className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none bg-white"
          >
            <option value="ANY">{t('workplace.ANY')}</option>
            <option value="remote">💻 {t('workplace.remote')}</option>
            <option value="hybrid">🏢 {t('workplace.hybrid')}</option>
            <option value="on-site">📍 {t('workplace.on-site')}</option>
          </select>

          {/* Filters Toggle Button */}
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className={`border px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1 ${
              activeFiltersCount > 0
                ? 'border-teal-600 bg-teal-50 text-teal-800 font-semibold'
                : 'border-gray-200 hover:bg-gray-50 text-gray-600'
            }`}
          >
            <span>⚙️ Filters</span>
            {activeFiltersCount > 0 && (
              <span className="w-4 h-4 bg-teal-600 text-white rounded-full text-[10px] flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </button>

          {/* Submit Search */}
          <button
            type="submit"
            disabled={isSearching}
            className="text-white px-4 py-1.5 rounded-lg text-xs font-medium disabled:opacity-50 transition-opacity flex items-center gap-1"
            style={{ background: C.sarcelle }}
          >
            {isSearching ? t('jobSearch.searchingBtn') : t('jobSearch.searchBtn')}
          </button>
        </form>

        {/* CV & Provider Actions */}
        <div className="flex items-center gap-2 shrink-0">

          <button
            onClick={onOpenProviders}
            className="border border-gray-200 hover:bg-gray-50 text-gray-600 px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1"
            title="View connected job providers and APIs"
          >
            <span>🌐</span>
            <span>Providers</span>
          </button>

          {uploadMsg && <span className="text-xs" style={{ color: C.pointFort }}>{uploadMsg}</span>}
          <input ref={fileRef} type="file" accept=".pdf" className="hidden" onChange={handleUpload} />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="border border-gray-200 hover:bg-gray-50 text-gray-600 px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-50"
          >
            {uploading ? t('jobSearch.importingCvBtn') : t('jobSearch.importCvBtn')}
          </button>
          <button
            onClick={onShowCV}
            className="border border-gray-200 hover:bg-gray-50 text-gray-600 px-3 py-1.5 rounded-lg text-xs font-medium"
          >
            {t('jobSearch.viewCvBtn')}
          </button>
        </div>
      </div>

      {/* Expandable Advanced Filters Bar */}
      {showAdvanced && (
        <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center gap-4 text-xs bg-gray-50/70 p-2.5 rounded-xl">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-600">Contract:</span>
            <select
              value={contractType || ''}
              onChange={(e) => setContractType(e.target.value || null)}
              className="border border-gray-200 rounded px-2 py-1 bg-white text-xs"
            >
              <option value="">{t('contracts.ANY')}</option>
              <option value="CDI">Permanent / Full-Time</option>
              <option value="CDD">Fixed-Term / Contract</option>
              <option value="STAGE">Internship</option>
              <option value="ALTERNANCE">Apprenticeship</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-gray-600">Experience:</span>
            <select
              value={experience || ''}
              onChange={(e) => setExperience(e.target.value || null)}
              className="border border-gray-200 rounded px-2 py-1 bg-white text-xs"
            >
              <option value="">{t('experiences.ANY')}</option>
              <option value="1">{t('experiences.1')}</option>
              <option value="2">{t('experiences.2')}</option>
              <option value="3">{t('experiences.3')}</option>
            </select>
          </div>

          {(contractType || experience || workplaceType !== 'ANY') && (
            <button
              onClick={() => {
                setContractType(null)
                setExperience(null)
                setWorkplaceType('ANY')
              }}
              className="text-red-500 hover:underline font-medium text-xs ml-auto"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ── Offer card ────────────────────────────────────────────────
function OfferCard({ offer, onAnalyze, isAnalyzing, analysis, onLetterGenerated }) {
  const [showLocation, setShowLocation] = useState(false)
  const [showDetail, setShowDetail] = useState(false)
  const [detail, setDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [generatingLetter, setGeneratingLetter] = useState(false)

  async function handleGenerateLetter() {
    setGeneratingLetter(true)
    try {
      let summary = detail?.summary
      if (!summary) {
        const enrichRes = await apiFetch(`/jobs/${offer.id}/enrich`)
        const enrichData = await enrichRes.json()
        setDetail(enrichData)
        summary = enrichData.summary
      }
      const res = await fetch('http://localhost:8000/cover/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intitule: offer.title || offer.intitule, summary }),
      })
      const data = await res.json()
      onLetterGenerated?.(offer.title || offer.intitule, data.cover_letter)
    } catch {
      onLetterGenerated?.(offer.title || offer.intitule, t('jobSearch.generationError'))
    } finally {
      setGeneratingLetter(false)
    }
  }

  async function handleToggleDetail() {
    if (showDetail) { setShowDetail(false); return }
    setShowDetail(true)
    if (detail) return
    setLoadingDetail(true)
    try {
      const res = await apiFetch(`/jobs/${offer.id}/enrich`)
      const data = await res.json()
      setDetail(data)
    } catch {
      setDetail({ summary: [t('jobSearch.loadDetailError')], matched_skills: [], missing_skills: [], description: "" })
    } finally {
      setLoadingDetail(false)
    }
  }

  const pct = Math.round((offer.score ?? 0) * 100)
  const location = offer.lieuTravail?.libelle || offer.city
  const contract = offer.typeContratLibelle ?? offer.typeContrat ?? offer.employment_type
  const salary = offer.salaire?.libelle ?? offer.salary
  const xp = offer.experienceLibelle
  const lat = offer.lieuTravail?.latitude
  const lng = offer.lieuTravail?.longitude
  const isRemote = offer.workplace_type === 'remote' || offer.is_remote
  const isHybrid = offer.workplace_type === 'hybrid'

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:border-gray-200 transition-all space-y-3">
      {/* Header */}
      <div className="flex justify-between items-start gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-base leading-tight" style={{ color: C.ardoise }}>
              {offer.title || offer.intitule}
            </h3>
            {offer.is_demo ? (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                Demo
              </span>
            ) : (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                Live
              </span>
            )}
            {isRemote && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-purple-50 text-purple-700">
                Remote
              </span>
            )}
            {isHybrid && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                Hybrid
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1">
            <span className="font-medium text-gray-700">{offer.company || offer.entreprise?.nom || '—'}</span>
            {contract ? ` · ${contract}` : ''}
            {xp ? ` · ${xp}` : ''}
            {salary ? ` · ${salary}` : ''}
            {offer.source ? ` · Source: ${offer.source}` : ''}
          </p>
        </div>

        {offer.score != null && (
          <span
            className="text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap"
            style={{ background: `${C.sarcelle}18`, color: C.sarcelle }}
          >
            {t('jobSearch.matchScore')} {pct}%
          </span>
        )}
      </div>

      {/* Location toggle */}
      {location && (
        <div>
          <button
            onClick={() => setShowLocation((v) => !v)}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 transition-colors"
          >
            <span>📍</span>
            <span>{location}</span>
            <span className="ml-1 text-[10px] text-gray-400">{showLocation ? '▲' : '▼'}</span>
          </button>

          {showLocation && lat && lng && (
            <div className="mt-2 rounded-xl overflow-hidden h-40 border border-gray-100">
              <JobMap offers={[offer]} countryCenter={[lat, lng]} zoom={12} selectedCity={location} />
            </div>
          )}
          {showLocation && (!lat || !lng) && (
            <p className="mt-1 text-xs text-gray-400">
              {isRemote ? '🌐 Remote position with no physical office pin.' : t('jobSearch.locationNotAvailable')}
            </p>
          )}
        </div>
      )}

      {/* Skills */}
      {(() => {
        const matched = detail?.matched_skills ?? offer.matched_skills ?? []
        const missing = detail?.missing_skills ?? []
        const general = offer.skills ?? []
        if (matched.length === 0 && missing.length === 0 && general.length === 0) return null

        return (
          <div className="flex flex-wrap gap-1.5">
            {matched.map((skill) => (
              <span key={skill} className="text-xs px-2.5 py-0.5 rounded-full font-medium"
                style={{ background: `${C.pointFort}1A`, color: C.pointFort }}>
                ✓ {skill}
              </span>
            ))}
            {missing.map((skill) => (
              <span key={skill} className="text-xs px-2.5 py-0.5 rounded-full font-medium"
                style={{ background: `${C.ecartFort}1A`, color: C.ecartFort }}>
                ✕ {skill}
              </span>
            ))}
            {matched.length === 0 && missing.length === 0 && general.map((skill) => (
              <span key={skill} className="text-xs px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700">
                {skill}
              </span>
            ))}
          </div>
        )
      })()}

      {/* Detail toggle */}
      <button
        onClick={handleToggleDetail}
        className="text-xs text-gray-400 hover:text-gray-600 transition-colors text-left"
      >
        {showDetail ? t('jobSearch.hideDetail') : t('jobSearch.showDetail')}
      </button>

      {/* Detail panel */}
      {showDetail && (
        <div className="rounded-xl p-3 space-y-3 text-xs" style={{ background: C.creme }}>
          {loadingDetail ? (
            <p style={{ color: C.sarcelle }}>{t('jobSearch.loadingDetail')}</p>
          ) : detail ? (
            <>
              <ul className="space-y-1 list-none">
                {detail.summary.map((bullet, i) => (
                  <li key={i} className="flex gap-2" style={{ color: C.ardoise }}>
                    <span style={{ color: C.sarcelle }}>•</span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
              {detail.description && (
                <details>
                  <summary className="cursor-pointer text-gray-400 hover:text-gray-600">
                    {t('jobSearch.fullDescription')}
                  </summary>
                  <p className="mt-2 whitespace-pre-wrap leading-relaxed" style={{ color: C.ardoise }}>
                    {detail.description}
                  </p>
                </details>
              )}
              {detail.apply_url && (
                <a
                  href={detail.apply_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-xs font-semibold underline"
                  style={{ color: C.sarcelle }}
                >
                  🚀 {t('jobSearch.applyOffer')}
                </a>
              )}
            </>
          ) : null}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        <button
          onClick={handleGenerateLetter}
          disabled={generatingLetter}
          className="text-white text-xs font-medium px-4 py-2 rounded-lg transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ background: C.terreCuite }}
        >
          {generatingLetter ? t('jobSearch.generatingLetter') : t('jobSearch.generateLetter')}
        </button>
        <button
          onClick={onAnalyze}
          disabled={isAnalyzing || !!analysis}
          className="text-xs font-medium px-4 py-2 rounded-lg border transition-colors disabled:opacity-50"
          style={{ borderColor: C.sarcelle, color: C.sarcelle }}
        >
          {isAnalyzing ? t('jobSearch.analyzing') : analysis ? t('jobSearch.analyzed') : t('jobSearch.analyzeGap')}
        </button>
      </div>

      {/* Analysis result */}
      {analysis && (
        <div
          className="text-xs rounded-xl p-3 prose prose-xs"
          style={{ background: C.creme, color: C.ardoise }}
        >
          <ReactMarkdown>{analysis}</ReactMarkdown>
        </div>
      )}
    </div>
  )
}

// ── Cover letter bubble in chat ───────────────────────────────
function CoverLetterMessage({ letter }) {
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    navigator.clipboard.writeText(letter)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="w-full rounded-xl p-3 space-y-2" style={{ background: C.creme }}>
      <div className="flex justify-between items-center">
        <p className="text-xs font-semibold" style={{ color: C.ardoise }}>
          {t('jobSearch.coverLetterProposal')}
        </p>
        <button
          onClick={handleCopy}
          className="text-xs px-2.5 py-1 rounded-lg font-medium text-white transition-colors"
          style={{ background: copied ? C.pointFort : C.sarcelle }}
        >
          {copied ? t('jobSearch.copied') : t('jobSearch.copy')}
        </button>
      </div>
      <p className="text-xs whitespace-pre-wrap leading-relaxed" style={{ color: C.ardoise }}>
        {letter}
      </p>
    </div>
  )
}

// ── Chat column ───────────────────────────────────────────────
function ChatColumn({ onNavigate, onSearch, generatedLetter }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showSearchConfirm, setShowSearchConfirm] = useState(false)
  const [suggestedRole, setSuggestedRole] = useState('')
  const [selectedRole, setSelectedRole] = useState('')
  const [showRolePicker, setShowRolePicker] = useState(false)
  const [alternativeRoles, setAlternativeRoles] = useState([])
  const [loadingRoles, setLoadingRoles] = useState(false)
  const [awaitingCustomRole, setAwaitingCustomRole] = useState(false)
  const [showContratPicker, setShowContratPicker] = useState(false)
  const [selectedContrat, setSelectedContrat] = useState(null)
  const [showExperiencePicker, setShowExperiencePicker] = useState(false)
  const [suggestedExperience, setSuggestedExperience] = useState('3')
  const [showCvActions, setShowCvActions] = useState(false)
  const [uploadingCv, setUploadingCv] = useState(false)
  const bottomRef = useRef(null)
  const fileRef = useRef(null)

  const CONTRAT_OPTIONS = [
    { label: t('contracts.CDI'), value: 'CDI' },
    { label: t('contracts.CDD'), value: 'CDD' },
    { label: t('contracts.STAGE'), value: 'STAGE' },
    { label: t('contracts.ANY'), value: null },
  ]

  const EXPERIENCE_OPTIONS = [
    { label: t('experiences.1'), value: '1' },
    { label: t('experiences.2'), value: '2' },
    { label: t('experiences.3'), value: '3' },
    { label: t('experiences.ANY'), value: null },
  ]

  useEffect(() => {
    fetch('http://localhost:8000/cv/latest')
      .then((r) => r.json())
      .then((data) => {
        if (data.cv) {
          const prenom = data.cv.name?.split(' ')[0] ?? 'there'
          const role = data.cv.target_role ?? ''
          setSuggestedRole(role)
          setSuggestedExperience(data.cv.experience_level ?? '3')
          setMessages([{
            role: 'assistant',
            content: t('jobSearch.assistantGreetingWithCv', prenom, role),
          }])
          setShowSearchConfirm(true)
        } else {
          setMessages([{
            role: 'assistant',
            content: t('jobSearch.assistantGreetingNoCv'),
          }])
          setShowCvActions(true)
        }
      })
      .catch(() => {
        setMessages([{ role: 'assistant', content: t('jobSearch.assistantGreetingFallback') }])
      })
  }, [])

  useEffect(() => {
    if (!generatedLetter) return
    const { intitule, letter } = generatedLetter
    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        content: `**${t('jobSearch.coverLetterProposal')} — ${intitule}**\n\n${letter}`,
        type: 'cover_letter',
        letterText: letter,
      },
    ])
  }, [generatedLetter])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading, showCvActions, showSearchConfirm, showRolePicker, loadingRoles, showContratPicker, showExperiencePicker])

  function confirmSearch(role) {
    setShowSearchConfirm(false)
    setSelectedRole(role)
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: t('jobSearch.confirmSearchUserMsg', role) },
      { role: 'assistant', content: t('jobSearch.askContract') },
    ])
    setShowContratPicker(true)
  }

  function selectContrat(contrat) {
    setShowContratPicker(false)
    setSelectedContrat(contrat)
    const contratLabel = CONTRAT_OPTIONS.find(o => o.value === contrat)?.label ?? t('contracts.ANY')
    const expOption = EXPERIENCE_OPTIONS.find(o => o.value === suggestedExperience)
    const expLabel = expOption?.label ?? t('experiences.1')
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: contratLabel },
      { role: 'assistant', content: t('jobSearch.suggestExperience', expLabel) },
    ])
    setShowExperiencePicker(true)
  }

  function selectExperience(experience) {
    setShowExperiencePicker(false)
    const expLabel = EXPERIENCE_OPTIONS.find(o => o.value === experience)?.label ?? t('experiences.ANY')
    const contratLabel = CONTRAT_OPTIONS.find(o => o.value === selectedContrat)?.label ?? t('contracts.ANY')
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: expLabel },
      { role: 'assistant', content: t('jobSearch.launchSearchMsg', selectedRole, contratLabel, expLabel) },
    ])
    onSearch?.(selectedRole, selectedContrat, experience)
  }

  async function requestCustomRole() {
    setShowSearchConfirm(false)
    setLoadingRoles(true)
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: t('jobSearch.lookingForAnotherRole') },
    ])
    try {
      const res = await apiFetch(`/jobs/suggest-roles?role=${encodeURIComponent(suggestedRole)}`)
      const data = await res.json()
      setAlternativeRoles(data.roles ?? [])
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: t('jobSearch.suggestedRolesMsg') },
      ])
      setShowRolePicker(true)
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: t('jobSearch.whatRolePrompt') },
      ])
      setAwaitingCustomRole(true)
    } finally {
      setLoadingRoles(false)
    }
  }

  function pickRole(role) {
    setShowRolePicker(false)
    setSuggestedRole(role)
    setSelectedRole(role)
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: role },
      { role: 'assistant', content: t('jobSearch.askContract') },
    ])
    setShowContratPicker(true)
  }

  function openFreeInput() {
    setShowRolePicker(false)
    setAwaitingCustomRole(true)
    setMessages((prev) => [
      ...prev,
      { role: 'assistant', content: t('jobSearch.whatRolePrompt') },
    ])
  }

  async function handleCvUpload(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploadingCv(true)
    setShowCvActions(false)
    setMessages((prev) => [...prev, { role: 'user', content: t('jobSearch.cvUploadUserMsg', file.name) }])
    const form = new FormData()
    form.append('file', file)
    try {
      const res = await fetch('http://localhost:8000/cv/import', { method: 'POST', body: form })
      const data = await res.json()
      const name = data.cv?.name?.split(' ')[0] ?? 'there'
      const role = data.cv?.target_role ?? ''
      setSuggestedRole(role)
      setMessages((prev) => [...prev, {
        role: 'assistant',
        content: t('jobSearch.cvUploadSuccess', name, role),
      }])
      setShowSearchConfirm(true)
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', content: t('jobSearch.cvUploadError') }])
      setShowCvActions(true)
    } finally {
      setUploadingCv(false)
      e.target.value = ''
    }
  }

  async function sendMessage() {
    if (!input.trim() || isLoading) return
    const text = input.trim()
    setInput('')

    if (awaitingCustomRole) {
      setAwaitingCustomRole(false)
      setSuggestedRole(text)
      setSelectedRole(text)
      setMessages((prev) => [
        ...prev,
        { role: 'user', content: text },
        { role: 'assistant', content: t('jobSearch.askContract') },
      ])
      setShowContratPicker(true)
      return
    }

    const userMsg = { role: 'user', content: text }
    const updated = [...messages, userMsg]
    setMessages(updated)
    setIsLoading(true)
    try {
      const res = await fetch('http://localhost:8000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: messages.map(m => ({ role: m.role, content: m.content })) }),
      })
      const data = await res.json()
      setMessages([...updated, { role: 'assistant', content: data.response }])
    } catch {
      setMessages([...updated, { role: 'assistant', content: t('jobSearch.connectionError') }])
    } finally {
      setIsLoading(false)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  return (
    <div className="w-80 shrink-0 border-l border-gray-200 bg-white flex flex-col h-full shadow-sm">
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {m.type === 'cover_letter' ? (
              <CoverLetterMessage letter={m.letterText} />
            ) : (
              <div
                className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'text-white rounded-br-none shadow-sm'
                    : 'rounded-bl-none prose prose-xs shadow-sm'
                }`}
                style={m.role === 'user'
                  ? { background: C.sarcelle }
                  : { background: C.creme, color: C.ardoise }}
              >
                {m.role === 'assistant'
                  ? <ReactMarkdown>{m.content}</ReactMarkdown>
                  : m.content}
              </div>
            )}
          </div>
        ))}

        {showSearchConfirm && (
          <div className="flex flex-col gap-2 pl-1 pt-1">
            <button
              onClick={() => confirmSearch(suggestedRole)}
              className="text-left text-xs font-medium px-3 py-2 rounded-lg border transition-colors hover:opacity-90"
              style={{ borderColor: C.sarcelle, color: C.sarcelle }}
            >
              {t('jobSearch.yesSearchRole', suggestedRole)}
            </button>
            <button
              onClick={requestCustomRole}
              className="text-left text-xs font-medium px-3 py-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"
            >
              {t('jobSearch.noAnotherRole')}
            </button>
          </div>
        )}

        {loadingRoles && (
          <div className="flex items-center gap-2 pl-1">
            <span className="text-xs" style={{ color: C.sarcelle }}>{t('jobSearch.analyzingProfile')}</span>
          </div>
        )}

        {showRolePicker && (
          <div className="flex flex-col gap-2 pl-1 pt-1">
            {alternativeRoles.map((role) => (
              <button
                key={role}
                onClick={() => pickRole(role)}
                className="text-left text-xs font-medium px-3 py-2 rounded-lg border transition-colors hover:opacity-90"
                style={{ borderColor: C.sarcelle, color: C.sarcelle }}
              >
                {role}
              </button>
            ))}
            <button
              onClick={openFreeInput}
              className="text-left text-xs font-medium px-3 py-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"
            >
              {t('jobSearch.otherOption')}
            </button>
          </div>
        )}

        {showContratPicker && (
          <div className="flex flex-col gap-2 pl-1 pt-1">
            {CONTRAT_OPTIONS.map(({ label, value }) => (
              <button
                key={label}
                onClick={() => selectContrat(value)}
                className="text-left text-xs font-medium px-3 py-2 rounded-lg border transition-colors hover:opacity-90"
                style={{ borderColor: C.sarcelle, color: C.sarcelle }}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {showExperiencePicker && (
          <div className="flex flex-col gap-2 pl-1 pt-1">
            {EXPERIENCE_OPTIONS.map(({ label, value }) => (
              <button
                key={label}
                onClick={() => selectExperience(value)}
                className="text-left text-xs font-medium px-3 py-2 rounded-lg border transition-colors"
                style={value === suggestedExperience
                  ? { background: C.sarcelle, color: 'white', borderColor: C.sarcelle }
                  : { borderColor: C.sarcelle, color: C.sarcelle }}
              >
                {label}{value === suggestedExperience ? ' ✓' : ''}
              </button>
            ))}
          </div>
        )}

        {showCvActions && (
          <div className="flex flex-col gap-2 pl-1 pt-1">
            <input ref={fileRef} type="file" accept=".pdf" className="hidden" onChange={handleCvUpload} />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploadingCv}
              className="text-left text-xs font-medium px-3 py-2 rounded-lg border transition-colors"
              style={{ borderColor: C.sarcelle, color: C.sarcelle }}
            >
              📎 {uploadingCv ? t('cvImport.compactAnalyzing') : t('cvImport.compactImportBtn')}
            </button>
            <button
              onClick={() => onNavigate?.('cv_builder')}
              className="text-left text-xs font-medium px-3 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
            >
              ✏️ {t('welcome.createNewCvTitle')}
            </button>
          </div>
        )}

        {isLoading && (
          <div className="flex justify-start">
            <div className="px-3 py-2 rounded-xl text-xs" style={{ background: C.creme, color: C.ardoise }}>
              ...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="p-3 border-t border-gray-100 flex gap-2">
        <input
          className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={awaitingCustomRole ? t('jobSearch.inputPlaceholderCustomRole') : t('jobSearch.inputPlaceholder')}
        />
        <button
          onClick={sendMessage}
          disabled={isLoading || !input.trim()}
          className="text-white px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-50"
          style={{ background: C.sarcelle }}
        >
          →
        </button>
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────
function JobSearch({ onNavigate }) {
  const [keywords, setKeywords] = useState('')
  const [country, setCountry] = useState(DEFAULT_COUNTRY)
  const [city, setCity] = useState('')
  const [workplaceType, setWorkplaceType] = useState('ANY')
  const [contractType, setContractType] = useState(null)
  const [experience, setExperience] = useState(null)
  const [countries, setCountries] = useState([])
  const [cities, setCities] = useState([])
  const [offers, setOffers] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [isScoring, setIsScoring] = useState(false)
  const [analyses, setAnalyses] = useState({})
  const [analyzingId, setAnalyzingId] = useState(null)
  const [showCvPreview, setShowCvPreview] = useState(false)
  const [showProvidersModal, setShowProvidersModal] = useState(false)
  const [error, setError] = useState(null)
  const [generatedLetter, setGeneratedLetter] = useState(null)

  // Load countries metadata on mount
  useEffect(() => {
    fetch('http://localhost:8000/jobs/locations/countries')
      .then((r) => r.json())
      .then((data) => {
        if (data.countries) {
          setCountries(data.countries)
          const defC = data.countries.find(c => c.code === DEFAULT_COUNTRY)
          if (defC) {
            setCities(defC.cities || [])
          }
        }
      })
      .catch(() => {})

    // Preload India tech jobs on initial visit
    runSearch('', DEFAULT_COUNTRY, '', 'ANY')
  }, [])

  // When country changes, update city list
  useEffect(() => {
    if (!country) return
    const selC = countries.find(c => c.code === country)
    if (selC) {
      setCities(selC.cities || [])
    } else {
      fetch(`http://localhost:8000/jobs/locations/cities?country=${country}`)
        .then(r => r.json())
        .then(data => setCities(data.cities || []))
        .catch(() => setCities([]))
    }
  }, [country, countries])

  async function runSearch(kw, ctry, cty, wpType = 'ANY', typeContrat = null, exp = null) {
    setIsSearching(true)
    setOffers([])
    setAnalyses({})
    setError(null)
    try {
      const res = await fetch('http://localhost:8000/jobs/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keywords: kw,
          country: ctry || DEFAULT_COUNTRY,
          city: cty || '',
          workplace_type: wpType || 'ANY',
          type_contrat: typeContrat,
          experience: exp,
          max_results: 25,
        }),
      })
      const data = await res.json()
      const raw = data.offers ?? []
      if (raw.length === 0) {
        setError(t('jobSearch.noOffersFound'))
        return
      }
      setOffers(raw)

      // Score offers semantically
      setIsScoring(true)
      const scoreRes = await fetch('http://localhost:8000/jobs/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offers: raw }),
      })
      const scored = await scoreRes.json()
      setOffers(scored.scored_offers ?? raw)
    } catch {
      setError(t('jobSearch.searchError'))
    } finally {
      setIsSearching(false)
      setIsScoring(false)
    }
  }

  function handleSearch(e) {
    e.preventDefault()
    runSearch(keywords, country, city, workplaceType, contractType, experience)
  }

  async function handleAnalyze(offerId) {
    if (analyses[offerId]) return
    setAnalyzingId(offerId)
    try {
      const res = await apiFetch('/jobs/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offer_id: offerId }),
      })
      const data = await res.json()
      setAnalyses((prev) => ({ ...prev, [offerId]: data.analysis }))
    } catch {
      setAnalyses((prev) => ({ ...prev, [offerId]: t('jobSearch.analysisError') }))
    } finally {
      setAnalyzingId(null)
    }
  }

  return (
    <div className="flex flex-col h-full" style={{ background: C.creme }}>
      {showCvPreview && <CVPreview onClose={() => setShowCvPreview(false)} />}
      {showProvidersModal && <ProvidersModal onClose={() => setShowProvidersModal(false)} />}

      <TopBar
        keywords={keywords} setKeywords={setKeywords}
        country={country} setCountry={setCountry}
        city={city} setCity={setCity}
        workplaceType={workplaceType} setWorkplaceType={setWorkplaceType}
        countries={countries} cities={cities}
        contractType={contractType} setContractType={setContractType}
        experience={experience} setExperience={setExperience}
        isSearching={isSearching}
        onSearch={handleSearch}
        onSearchImmediate={(kw, ctry, cty, wp) => runSearch(kw, ctry, cty, wp, contractType, experience)}
        onShowCV={() => setShowCvPreview(true)}
        onOpenProviders={() => setShowProvidersModal(true)}
      />

      <div className="flex flex-1 min-h-0">
        {/* Main Column: Job Cards */}
        <div className="flex-1 h-full overflow-y-auto px-6 py-5">
          {isSearching && (
            <p className="text-sm text-center text-gray-400 mt-12">{t('jobSearch.searching')}</p>
          )}
          {isScoring && !isSearching && (
            <p className="text-xs text-center mb-3" style={{ color: C.sarcelle }}>
              {t('jobSearch.scoring')}
            </p>
          )}
          {error && (
            <p className="text-sm text-center mt-12" style={{ color: C.ecartFort }}>{error}</p>
          )}
          {!isSearching && offers.length === 0 && !error && (
            <div className="flex flex-col items-center justify-center h-full text-center p-6 space-y-2 select-none">
              <span className="text-4xl mb-2">🌍</span>
              <p className="text-sm font-semibold text-gray-700">International AI Job Search</p>
              <p className="text-xs text-gray-400 max-w-xs">
                Search tech and AI positions in India, US, Europe, or Worldwide Remote. Select a country or type your desired role above.
              </p>
            </div>
          )}

          <div className="space-y-4 max-w-2xl mx-auto">
            {offers.map((offer) => (
              <div key={offer.id} id={`job-card-${offer.id}`}>
                <OfferCard
                  offer={offer}
                  onAnalyze={() => handleAnalyze(offer.id)}
                  isAnalyzing={analyzingId === offer.id}
                  analysis={analyses[offer.id]}
                  onLetterGenerated={(intitule, letter) => setGeneratedLetter({ intitule, letter })}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: AI Assistant Chat */}
        <ChatColumn
          onNavigate={onNavigate}
          onSearch={(kw, typeContrat, exp) => {
            setKeywords(kw)
            runSearch(kw, country, city, workplaceType, typeContrat, exp)
          }}
          generatedLetter={generatedLetter}
        />
      </div>
    </div>
  )
}

export default JobSearch
