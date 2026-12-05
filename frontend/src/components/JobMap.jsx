import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import { t } from '../i18n'

// Fix Leaflet marker icons broken by Vite's asset bundling
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
})

// Helper component to dynamically pan/zoom Leaflet map when location changes
function MapController({ center, zoom }) {
  const map = useMap()
  useEffect(() => {
    if (center && typeof center[0] === 'number' && typeof center[1] === 'number') {
      map.setView(center, zoom, { animate: true })
    }
  }, [center, zoom, map])
  return null
}

const DEFAULT_INDIA_CENTER = [20.5937, 78.9629]

function JobMap({ offers = [], onSelectOffer, countryCenter, zoom = 5, selectedCity = '' }) {
  const geoOffers = offers.filter(
    (o) => o.lieuTravail?.latitude && o.lieuTravail?.longitude
  )
  const remoteOffersCount = offers.filter(
    (o) => o.workplace_type === 'remote' || o.is_remote
  ).length

  // Determine optimal map center
  let center = countryCenter || DEFAULT_INDIA_CENTER
  let activeZoom = zoom

  if (geoOffers.length > 0 && selectedCity) {
    center = [geoOffers[0].lieuTravail.latitude, geoOffers[0].lieuTravail.longitude]
    activeZoom = 11
  } else if (geoOffers.length > 0 && !countryCenter) {
    center = [geoOffers[0].lieuTravail.latitude, geoOffers[0].lieuTravail.longitude]
    activeZoom = 7
  }

  return (
    <div className="relative h-full w-full">
      {/* Remote Jobs & Coordinates Info Floating Banner */}
      <div className="absolute top-3 right-3 z-[1000] bg-white/95 backdrop-blur shadow-md px-3 py-1.5 rounded-xl border border-gray-100 text-xs flex items-center gap-2">
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span className="font-medium text-gray-700">
          {geoOffers.length} {geoOffers.length === 1 ? 'mapped job' : 'mapped jobs'}
        </span>
        {remoteOffersCount > 0 && (
          <span className="text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full font-semibold">
            {remoteOffersCount} Remote
          </span>
        )}
      </div>

      <MapContainer
        center={center}
        zoom={activeZoom}
        className="h-full w-full rounded-2xl z-0"
      >
        <MapController center={center} zoom={activeZoom} />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {geoOffers.map((offer) => {
          const isRemote = offer.workplace_type === 'remote' || offer.is_remote
          const isHybrid = offer.workplace_type === 'hybrid'

          return (
            <Marker
              key={offer.id}
              position={[offer.lieuTravail.latitude, offer.lieuTravail.longitude]}
            >
              <Popup>
                <div className="text-sm space-y-1.5 max-w-[240px]">
                  <div className="flex items-start justify-between gap-1">
                    <p className="font-semibold text-gray-900 leading-tight">
                      {offer.title || offer.intitule}
                    </p>
                  </div>
                  <p className="text-gray-600 text-xs font-medium">
                    {offer.company || offer.entreprise?.nom || t('jobMap.unspecifiedCompany')}
                  </p>
                  <p className="text-gray-500 text-xs flex items-center gap-1">
                    📍 {offer.lieuTravail?.libelle || offer.city || offer.country}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {isRemote && (
                      <span className="bg-purple-100 text-purple-700 text-[10px] px-1.5 py-0.5 rounded font-medium">
                        Remote
                      </span>
                    )}
                    {isHybrid && (
                      <span className="bg-blue-100 text-blue-700 text-[10px] px-1.5 py-0.5 rounded font-medium">
                        Hybrid
                      </span>
                    )}
                    {offer.employment_type && (
                      <span className="bg-gray-100 text-gray-700 text-[10px] px-1.5 py-0.5 rounded">
                        {offer.employment_type}
                      </span>
                    )}
                  </div>
                  {offer.salary && (
                    <p className="text-xs text-emerald-600 font-semibold">{offer.salary}</p>
                  )}
                  <button
                    onClick={() => onSelectOffer?.(offer.id)}
                    className="w-full mt-2 bg-blue-500 hover:bg-blue-600 text-white font-medium px-3 py-1.5 rounded-lg text-xs transition-colors shadow-sm"
                  >
                    {t('jobMap.viewDetail')}
                  </button>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>
    </div>
  )
}

export default JobMap
