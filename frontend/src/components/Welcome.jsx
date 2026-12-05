import { useEffect, useState } from 'react'
import { t } from '../i18n'

function Welcome({ onStart, onImport, onBuild }) {
  const [existingCv, setExistingCv] = useState(undefined)

  useEffect(() => {
    fetch('http://localhost:8000/cv/latest')
      .then((r) => r.json())
      .then((data) => setExistingCv(data.cv ?? null))
      .catch(() => setExistingCv(null))
  }, [])

  if (existingCv === undefined) {
    return <p className="text-sm text-gray-400 text-center">{t('welcome.loading')}</p>
  }

  return (
    <div className="w-full max-w-md space-y-4">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('welcome.title')}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('welcome.subtitle')}</p>
      </div>

      {existingCv && (
        <button
          onClick={onStart}
          className="w-full bg-blue-500 hover:bg-blue-600 text-white p-4 rounded-2xl text-left transition-colors"
        >
          <p className="font-semibold text-sm">{t('welcome.continueWithCv')}</p>
          <p className="text-xs text-blue-100 mt-0.5">
            {existingCv.name} · {existingCv.target_role}
          </p>
        </button>
      )}

      <button
        onClick={onImport}
        className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 p-4 rounded-2xl text-left transition-colors"
      >
        <p className="font-semibold text-sm">{t('welcome.importPdfTitle')}</p>
        <p className="text-xs text-gray-500 mt-0.5">
          {t('welcome.importPdfSubtitle')}
        </p>
      </button>

      <button
        onClick={onBuild}
        className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 p-4 rounded-2xl text-left transition-colors"
      >
        <p className="font-semibold text-sm">{t('welcome.createNewCvTitle')}</p>
        <p className="text-xs text-gray-500 mt-0.5">
          {t('welcome.createNewCvSubtitle')}
        </p>
      </button>
    </div>
  )
}

export default Welcome
