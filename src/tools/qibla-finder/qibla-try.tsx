import { useEffect, useId, useMemo, useState, useRef } from 'react'
import { useI18n } from '@/i18n'
import { Button, Workspace, useWorkspaceDeferred } from '@/components/ui'
import { TOOL_LAYOUTS } from '@/lib/panes'
import {
  ToolHero,
  ToolHeroActions,
  ToolHeroBody,
  ToolHeroHeader,
  ToolHeroMeta,
  ToolHeroVisual,
} from '@/components/tool-hero'
import { qiblaBearing } from './bearing'
import { KAABA } from './constants'
import { CITIES, getCity } from '@/lib/cities'
import { dialRotationForHeading, headingFromEvent, isCompassSupported, requestCompassPermission } from './compass'
import { AlertTriangleIcon, InfoIcon } from '@/components/icons'

const inputClasses =
  'w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-accent focus:ring-4 focus:ring-accent/10'

function bearingToCardinal(b: number, locale: 'en' | 'ar'): string {
  const dirsEn = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
  const dirsAr = ['ش', 'ش ش ق', 'ش ق', 'ق ش ق', 'ق', 'ق ج ق', 'ج ق', 'ج ج ق', 'ج', 'ج ج غ', 'ج غ', 'غ ج غ', 'غ', 'غ ش غ', 'ش غ', 'ش ش غ']
  const idx = Math.round(b / 22.5) % 16
  return locale === 'ar' ? dirsAr[idx] : dirsEn[idx]
}

const FEATURED_CITY_IDS = ['riyadh', 'makkah', 'madinah', 'jeddah', 'dubai', 'cairo', 'istanbul', 'karachi', 'jakarta', 'london']
const RECENT_KEY = 'waqf-qibla-recent'

function CustomCoordsPill({
  active,
  label,
  onSelect,
}: {
  active: boolean
  label: string
  onSelect: () => void
}) {
  const { openDeferred } = useWorkspaceDeferred()
  return (
    <button
      type="button"
      onClick={() => {
        onSelect()
        openDeferred()
      }}
      aria-pressed={active}
      className={`shrink-0 cursor-pointer rounded-full border px-3 py-2 text-xs font-medium ${active ? 'bg-line/60 border-line text-ink' : 'border-line bg-surface text-muted hover:text-ink'}`}
      data-testid="button-qibla-custom"
    >
      {label}
    </button>
  )
}

export default function QiblaTry() {
  const { t, locale } = useI18n()
  const latId = useId()
  const lonId = useId()
  const citySearchId = useId()
  const [cityId, setCityId] = useState('riyadh')
  const [citySearch, setCitySearch] = useState('')
  const [recentCities, setRecentCities] = useState<string[]>([])
  const [showAllCities, setShowAllCities] = useState(false)
  const [lat, setLat] = useState('24.7136')
  const [lon, setLon] = useState('46.6753')
  const [copied, setCopied] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)

  // Compass (phone-only, experimental)
  const [hasCompass, setHasCompass] = useState(false)
  const [liveEnabled, setLiveEnabled] = useState(false)
  const [heading, setHeading] = useState<number | null>(null)
  const [accuracy, setAccuracy] = useState<number | null>(null)
  const [compassError, setCompassError] = useState<string | null>(null)
  const [permission, setPermission] = useState<string | null>(null)
  const compassCleanupRef = useRef<(() => void) | null>(null)
  const stageTopRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional mount-time sync from external system (magnetometer detection)
    setHasCompass(isCompassSupported())
    return () => {
      compassCleanupRef.current?.()
      compassCleanupRef.current = null
    }
  }, [])

  // Recent from storage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY)
      if (raw) {
        const arr = JSON.parse(raw) as string[]
        // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load
        if (Array.isArray(arr)) setRecentCities(arr.slice(0, 3))
      }
    } catch {
      // ignore
    }
  }, [])

  function pushRecent(id: string) {
    if (id === 'custom') return
    setRecentCities((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 3)
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  // Shareable URL — read
  /* eslint-disable react-hooks/set-state-in-effect -- URL → state sync on mount */
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search)
      const city = sp.get('city')
      const clat = sp.get('lat')
      const clon = sp.get('lon')
      if (city && getCity(city)) {
        handleCitySelect(city)
      } else if (clat && clon) {
        setLat(clat)
        setLon(clon)
        setCityId('custom')
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on mount
  }, [])
  /* eslint-enable react-hooks/set-state-in-effect */

  // Shareable URL — write non-coordinate state on change (coords only on explicit Copy link)
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search)
      sp.set('city', cityId)
      sp.delete('lat')
      sp.delete('lon')
      const url = `${window.location.pathname}?${sp.toString()}`
      window.history.replaceState(null, '', url)
    } catch {
      // ignore
    }
  }, [cityId])

  const result = useMemo(() => {
    const latNum = parseFloat(lat)
    const lonNum = parseFloat(lon)
    if (lat.trim() === '' || lon.trim() === '') return { status: 'empty' as const }
    if (!Number.isFinite(latNum) || !Number.isFinite(lonNum)) return { status: 'invalid' as const }
    const r = qiblaBearing({ latitude: latNum, longitude: lonNum })
    if (!r.ok) return { status: r.reason as 'at-kaaba' | 'antipodal-ambiguous' | 'invalid-coordinates', reason: r.reason }
    return { status: 'ok' as const, bearing: r.bearing, distanceKm: r.distanceKm, method: r.method, lat: latNum, lon: lonNum }
  }, [lat, lon])

  const isInvalid = result.status === 'invalid' || result.status === 'invalid-coordinates'
  const bearingText = result.status === 'ok' ? `${result.bearing.toFixed(1)}°` : null
  const cardinal = result.status === 'ok' ? bearingToCardinal(result.bearing, locale) : null
  const dialRotation = result.status === 'ok' ? dialRotationForHeading(result.bearing, liveEnabled ? heading : null) : 0
  const isLiveActive = liveEnabled && heading !== null

  function handleCitySelect(id: string) {
    if (id === 'custom') {
      setCityId('custom')
      return
    }
    const city = getCity(id)
    if (!city) return
    setCityId(id)
    setLat(String(city.lat))
    setLon(String(city.lon))
    pushRecent(id)
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches) {
      stageTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  async function handleUseLocation() {
    setGeoError(null)
    if (!navigator.geolocation) {
      setGeoError(t.qibla.unavailable)
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(5))
        setLon(pos.coords.longitude.toFixed(5))
        setCityId('custom')
        setLocating(false)
      },
      (err) => {
        setLocating(false)
        if (err.code === err.PERMISSION_DENIED) setGeoError(t.qibla.permissionDenied)
        else setGeoError(t.qibla.unavailable)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  async function handleEnableCompass() {
    setCompassError(null)
    compassCleanupRef.current?.()
    compassCleanupRef.current = null
    const perm = await requestCompassPermission()
    setPermission(perm)
    if (perm === 'denied') {
      setCompassError(t.qibla.permissionDenied)
      return
    }
    const handler = (event: DeviceOrientationEvent) => {
      const state = headingFromEvent(event as unknown as { alpha: number | null; absolute?: boolean; webkitCompassHeading?: number; webkitCompassAccuracy?: number })
      if (state.heading !== null) {
        setHeading(state.heading)
        setAccuracy(state.accuracy)
      }
    }
    const handlerAbsolute = handler as unknown as EventListener
    window.addEventListener('deviceorientationabsolute', handlerAbsolute, true)
    window.addEventListener('deviceorientation', handlerAbsolute, true)
    setLiveEnabled(true)
    setHeading(null)
    compassCleanupRef.current = () => {
      window.removeEventListener('deviceorientationabsolute', handlerAbsolute, true)
      window.removeEventListener('deviceorientation', handlerAbsolute, true)
    }
  }

  function handleDisableCompass() {
    compassCleanupRef.current?.()
    compassCleanupRef.current = null
    setLiveEnabled(false)
    setHeading(null)
    setAccuracy(null)
  }

  async function copy() {
    if (result.status !== 'ok') return
    const lines = [
      `${t.qibla.bearingLabel}: ${bearingText} • ${cardinal} — ${t.qibla.trueNorthNote}`,
      `${t.qibla.distanceLabel}: ${result.distanceKm.toFixed(1)} ${t.qibla.distanceUnit}`,
      `${t.qibla.kaabaLabel}: ${KAABA.latitude}, ${KAABA.longitude} (${KAABA.datum} v${KAABA.version})`,
      `${t.qibla.methodLabel}: ${result.method}`,
      `${t.qibla.coordsLabel}: ${result.lat}, ${result.lon} • ${new Date().toISOString()}`,
      liveEnabled && heading !== null ? `${t.qibla.liveTitle} ${t.qibla.liveHeading.replace('{heading}', heading.toFixed(1))}${accuracy !== null ? ` ±${accuracy.toFixed(1)}°` : ''}` : null,
    ].filter(Boolean).join('\n')
    try {
      if (!navigator.clipboard) throw new Error('clipboard unavailable')
      await navigator.clipboard.writeText(lines)
      setCopyFailed(false)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
      setCopyFailed(true)
    }
  }

  async function handleCopyLink() {
    try {
      const sp = new URLSearchParams()
      sp.set('city', cityId)
      if (cityId === 'custom') {
        sp.set('lat', lat)
        sp.set('lon', lon)
      }
      const shareUrl = `${window.location.origin}${window.location.pathname}?${sp.toString()}`
      await navigator.clipboard.writeText(shareUrl)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 1500)
    } catch {
      setCopyFailed(true)
    }
  }

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase()
    if (!q) return showAllCities ? CITIES : CITIES.filter((c) => FEATURED_CITY_IDS.includes(c.id))
    return CITIES.filter((c) => {
      const hay = `${c.name} ${c.nameAr} ${c.country} ${c.timeZone}`.toLowerCase()
      return hay.includes(q)
    }).slice(0, 12)
  }, [citySearch, showAllCities])

  const recentVisible = recentCities.map((id) => getCity(id)).filter(Boolean) as typeof CITIES

  const layout = TOOL_LAYOUTS['qibla-finder']

  return (
    <Workspace layout={layout}>
      {/* Stage: the dial and the bearing it resolves to. Conclusion first. */}
      <Workspace.Pane id="stage" fill className="flex flex-col">
      {/* Mobile-only quick bar: locate + live compass right above the dial */}
      <div ref={stageTopRef} className="mb-3 flex scroll-mt-20 flex-wrap items-center gap-2 lg:hidden">
        <button
          type="button"
          onClick={handleUseLocation}
          disabled={locating}
          className="shrink-0 cursor-pointer rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent/40 hover:text-accent disabled:opacity-50"
        >
          {locating ? t.qibla.locating : `📍 ${t.prayerTimes.useMyLocationShort}`}
        </button>
        {hasCompass && (
          <button
            type="button"
            onClick={() => (liveEnabled ? handleDisableCompass() : void handleEnableCompass())}
            className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
              liveEnabled
                ? 'border-accent bg-accent text-paper'
                : 'border-accent/40 bg-accent-soft/50 text-accent hover:bg-accent hover:text-paper'
            }`}
          >
            {liveEnabled ? t.qibla.disable : t.qibla.enableLive}
          </button>
        )}
      </div>
      {result.status === 'ok' ? (
        <ToolHero testId="result-qibla" live>
          <ToolHeroHeader
            eyebrow={t.qibla.bearingLabel}
            meta={bearingText ? `${bearingText} • ${cardinal}` : undefined}
          />
          <ToolHeroBody layout="split">
            <ToolHeroVisual>
              <div className="relative h-52 w-52 select-none sm:h-56 sm:w-56" dir="ltr">
                <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true" role="img">
                  <title>Qibla dial — N at top, arrow to Kaaba</title>
                  <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" className="text-line" strokeWidth="1.5" />
                  <circle cx="100" cy="100" r="3" fill="currentColor" className="text-accent" />
                  <g className="text-muted" stroke="currentColor" strokeWidth="1.2">
                    <line x1="100" y1="8" x2="100" y2="14" />
                    <line x1="100" y1="186" x2="100" y2="192" />
                    <line x1="8" y1="100" x2="14" y2="100" />
                    <line x1="186" y1="100" x2="192" y2="100" />
                  </g>
                  <text x="100" y="25" textAnchor="middle" fontSize="10" fontWeight="700" className="fill-accent font-mono-ui">
                    N
                  </text>
                  <text x="100" y="181" textAnchor="middle" fontSize="9" fontWeight="700" className="fill-muted font-mono-ui">
                    S
                  </text>
                  <text x="176" y="103" textAnchor="middle" fontSize="9" fontWeight="700" className="fill-muted font-mono-ui">
                    E
                  </text>
                  <text x="24" y="103" textAnchor="middle" fontSize="9" fontWeight="700" className="fill-muted font-mono-ui">
                    W
                  </text>
                  <g transform={`rotate(${dialRotation} 100 100)`}>
                    <line x1="100" y1="100" x2="100" y2="34" stroke="currentColor" className="text-accent" strokeWidth="3" strokeLinecap="round" />
                    <g transform="translate(100 20)">
                      <circle r="10" fill="currentColor" className="text-accent" />
                      <text textAnchor="middle" dy="3.5" fontSize="8" fontWeight="700" className="fill-paper">
                        🕋
                      </text>
                    </g>
                  </g>
                  {isLiveActive && (
                    <g transform={`rotate(${-heading! % 360} 100 100)`} opacity="0.5">
                      <line x1="100" y1="100" x2="100" y2="24" stroke="currentColor" className="text-muted" strokeWidth="1.5" strokeDasharray="3 3" />
                    </g>
                  )}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold shadow-card" dir="ltr">
                    {bearingText} • {cardinal}
                    {isLiveActive ? ` • live ${dialRotation.toFixed(1)}°` : ''}
                  </span>
                </div>
              </div>
              <div className="text-center">
                <p className="font-display text-4xl font-semibold tracking-tight" dir="ltr" data-testid="value-bearing">
                  {bearingText} <span className="text-xl font-medium text-muted">{cardinal}</span>
                </p>
                <p className="mt-1.5 text-xs font-medium text-muted">
                  {t.qibla.distanceLabel}:{' '}
                  <span className="font-mono-ui font-semibold text-ink" dir="ltr">
                    {result.distanceKm.toFixed(1)} {t.qibla.distanceUnit}
                  </span>
                </p>
                <p className="mt-2 max-w-sm text-xs leading-5 text-muted">{isLiveActive ? t.qibla.alignLive : t.qibla.alignStatic}</p>
                <a
                  href={`https://www.openstreetmap.org/directions?from=${result.lat},${result.lon}&to=${KAABA.latitude},${KAABA.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex rounded-full bg-accent px-4 py-2 text-xs font-semibold text-paper hover:bg-accent-strong"
                >
                  {t.qibla.viewOnMap}
                </a>
              </div>
            </ToolHeroVisual>

            <div className="space-y-3">
              {!hasCompass && (
                <div className="hidden gap-3 rounded-2xl border border-amber-300 bg-amber-50/80 p-3 backdrop-blur-xl lg:flex" data-testid="banner-no-compass" role="alert">
                  <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="text-xs font-bold text-amber-900">{t.qibla.laptopTitle}</p>
                    <p className="mt-1 text-xs leading-4 text-amber-800">{t.qibla.laptopBody}</p>
                  </div>
                </div>
              )}
              <details className="group rounded-2xl border border-line/60 bg-surface/60">
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-xs font-semibold text-muted">
                  <span>{t.qibla.detailsTitle}</span>
                  <span className="ms-2 transition-transform group-open:rotate-180">⌄</span>
                </summary>
                <div className="space-y-2 border-t border-line/60 px-4 py-3 text-xs text-muted">
                  <p className="leading-5">{t.qibla.trueNorthNote}</p>
                  <p className="font-mono-ui text-[11px] leading-5" dir="ltr">
                    {t.qibla.kaabaLabel}: {KAABA.latitude}, {KAABA.longitude} ({KAABA.datum} v{KAABA.version})
                  </p>
                  <p className="font-mono-ui text-[11px] leading-5 break-all" dir="ltr">
                    {result.lat.toFixed(4)}, {result.lon.toFixed(4)} • {result.method}
                  </p>
                  <p className="text-[11px] leading-4">{t.qibla.checkedNote}</p>
                </div>
              </details>
            </div>
          </ToolHeroBody>
          <ToolHeroActions>
            <Button variant="outline" onClick={copy} className="px-4! py-2! text-xs" data-testid="button-copy-qibla">
              {copied ? `✓ ${t.qibla.copied}` : t.qibla.copy}
            </Button>
            <Button variant="outline" onClick={handleCopyLink} className="px-4! py-2! text-xs" data-testid="button-copy-qibla-link">
              {copiedLink ? `✓ ${t.qibla.copiedLink}` : t.qibla.copyLink}
            </Button>
            {copyFailed ? <span className="self-center text-xs font-medium text-danger">{t.qibla.copyFailed}</span> : null}
            {copied ? <span className="self-center text-xs font-medium text-accent">{t.qibla.bearingCopied}</span> : null}
          </ToolHeroActions>
        </ToolHero>
      ) : (
        <ToolHero testId="result-qibla">
          <ToolHeroHeader
            eyebrow={t.qibla.bearingLabel}
            meta={isInvalid ? t.qibla.invalidCoords : geoError ? geoError : t.qibla.coordsLabel}
          />
          <ToolHeroBody>
            {result.status === 'empty' && (
              <div className="flex gap-3" role="status">
                <InfoIcon className="h-5 w-5 shrink-0 text-muted" />
                <p className="text-xs leading-5 text-muted">{t.qibla.customCoords} — {t.qibla.citySearchPlaceholder}</p>
              </div>
            )}
            {isInvalid && (
              <div className="flex gap-3" role="alert" data-testid="status-invalid">
                <AlertTriangleIcon className="h-5 w-5 shrink-0 text-danger" />
                <p className="text-xs font-bold leading-5 text-danger">{t.qibla.invalidCoords}</p>
              </div>
            )}
            {geoError && (
              <div className="flex gap-3" role="alert">
                <AlertTriangleIcon className="h-5 w-5 shrink-0 text-danger" />
                <p className="text-xs font-bold leading-5 text-danger">{geoError}</p>
              </div>
            )}
            {result.status === 'at-kaaba' && (
              <div className="flex gap-3" role="alert" data-testid="status-at-kaaba">
                <InfoIcon className="h-5 w-5 shrink-0 text-accent" />
                <p className="text-sm font-medium leading-6">{t.qibla.atKaaba}</p>
              </div>
            )}
            {result.status === 'antipodal-ambiguous' && (
              <div className="flex gap-3" role="alert" data-testid="status-antipodal">
                <AlertTriangleIcon className="h-5 w-5 shrink-0 text-amber-600" />
                <p className="text-sm font-medium leading-6 text-amber-900">{t.qibla.antipodal}</p>
              </div>
            )}
          </ToolHeroBody>
          <ToolHeroMeta>{t.qibla.disclaimer}</ToolHeroMeta>
        </ToolHero>
      )}
      </Workspace.Pane>

      {/* Panel: where you are. City presets, then the live-compass banner. */}
      <Workspace.Pane id="panel" className="space-y-5">
      {/* City presets — same 1-tap as Prayer */}
      <div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold">{t.qibla.cityLabel}</span>
          <span className="text-[11px] text-muted">{t.qibla.checkedNote}</span>
        </div>
        <div className="mt-2">
          <label htmlFor={citySearchId} className="sr-only">{t.qibla.citySearchPlaceholder}</label>
          <input
            id={citySearchId}
            type="search"
            value={citySearch}
            onChange={(e) => setCitySearch(e.target.value)}
            placeholder={t.qibla.citySearchPlaceholder}
            className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted/60 focus:border-accent focus:ring-4 focus:ring-accent/10"
            data-testid="input-qibla-city-search"
          />
        </div>
        {recentVisible.length > 0 && !citySearch && (
          <div className="mt-2">
            <span className="text-[11px] font-semibold text-muted">{t.qibla.recentCities}</span>
            <div className="mt-1 flex gap-2 overflow-x-auto pb-1">
              {recentVisible.map((city) => {
                const label = locale === 'ar' ? city.nameAr : city.name
                return (
                  <button
                    key={`recent-${city.id}`}
                    type="button"
                    onClick={() => handleCitySelect(city.id)}
                    data-testid={`button-qibla-recent-${city.id}`}
                    className="shrink-0 cursor-pointer rounded-full border border-accent/20 bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent hover:bg-accent hover:text-paper"
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        )}
        <div className="mt-2 flex flex-wrap gap-2 pb-1">
          <button
            type="button"
            onClick={handleUseLocation}
            disabled={locating}
            className="shrink-0 cursor-pointer rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold hover:border-accent/40 hover:text-accent disabled:opacity-50"
            data-testid="button-qibla-locate"
          >
            {locating ? t.qibla.locating : `📍 ${t.prayerTimes.useMyLocationShort}`}
          </button>
          {filteredCities.map((city) => {
            const label = locale === 'ar' ? city.nameAr : city.name
            const active = cityId === city.id
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => handleCitySelect(city.id)}
                aria-pressed={active}
                data-testid={`button-city-${city.id}`}
                className={`shrink-0 cursor-pointer rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${active ? 'bg-accent text-paper border-accent' : 'border-line bg-surface text-muted hover:border-accent/30 hover:text-ink'}`}
              >
                {label}
              </button>
            )
          })}
          {!citySearch && (
            <button
              type="button"
              onClick={() => setShowAllCities((v) => !v)}
              className="shrink-0 cursor-pointer rounded-full border border-dashed border-line bg-surface px-3 py-2 text-xs font-medium text-muted hover:border-accent/30 hover:text-accent"
              data-testid="button-qibla-more"
            >
              {showAllCities ? '−' : `+ ${CITIES.length - filteredCities.length}`} {t.qibla.moreCities}
            </button>
          )}
          <CustomCoordsPill
            active={cityId === 'custom'}
            label={t.qibla.customCoords}
            onSelect={() => handleCitySelect('custom')}
          />
        </div>
      </div>

      {hasCompass && !liveEnabled && (
        <div className="rounded-2xl border border-line/70 bg-surface/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">{t.qibla.liveTitle}</span>
            <Button
              variant="outline"
              onClick={() => void handleEnableCompass()}
              className="px-3.5! py-1.5! text-xs"
              data-testid="button-enable-compass"
            >
              {t.qibla.enableLive}
            </Button>
          </div>
          <p className="mt-1.5 text-[11px] leading-4 text-muted">{t.qibla.alignLive}</p>
        </div>
      )}

      {hasCompass && compassError && <p className="text-xs font-medium text-danger" role="alert">{compassError}</p>}

      {hasCompass && liveEnabled && (
        <div className="rounded-2xl border border-accent/30 bg-accent-soft/40 p-3 backdrop-blur-xl" data-testid="banner-live" role="status">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-xs font-bold text-accent">
              <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
              {t.qibla.liveTitle} {heading !== null ? t.qibla.liveHeading.replace('{heading}', heading.toFixed(1)) : t.qibla.liveWaiting}
              {accuracy !== null ? ` (±${accuracy.toFixed(0)}°)` : ''}
              {permission ? ` • ${permission}` : ''}
            </p>
            <button type="button" onClick={handleDisableCompass} className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted hover:border-accent/40 hover:text-accent">
              {t.qibla.disable}
            </button>
          </div>
          {accuracy !== null && accuracy > 20 && (
            <div className="mt-2 flex gap-2 rounded-xl border border-clay/30 bg-clay-soft/50 p-3 backdrop-blur-sm">
              <AlertTriangleIcon className="h-4 w-4 shrink-0 text-clay" />
              <p className="text-[11px] font-medium leading-4 text-clay-deep">
                {t.qibla.lowAccuracy.replace('{accuracy}', accuracy.toFixed(0))}
              </p>
            </div>
          )}
          {heading === null && <p className="mt-2 flex gap-2 text-[11px] font-medium leading-4 text-muted"><InfoIcon className="h-4 w-4 shrink-0" />{t.qibla.noSensor}</p>}
        </div>
      )}

      </Workspace.Pane>

      {/* Inspector: raw coordinate entry, for anywhere without a preset. */}
      <Workspace.Pane id="inspector" label={t.qibla.customCoords}>
      <details className="group rounded-xl border border-line/60 bg-surface/50" open={cityId === 'custom'}>
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-xs font-semibold">
          {t.qibla.customCoords} <span className="font-normal text-muted">— {lat}, {lon}</span>
          <span className="ms-2 text-muted transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <div className="border-t border-line/60 p-4">
          <div className="grid gap-3 @lg:grid-cols-2">
            <label htmlFor={latId} className="block text-sm">
              <span className="mb-1.5 block font-medium">{t.qibla.latLabel}</span>
              <input
                id={latId}
                type="number"
                inputMode="decimal"
                value={lat}
                onChange={(e) => {
                  setLat(e.target.value)
                  setCityId('custom')
                }}
                placeholder={t.qibla.latPlaceholder}
                className={inputClasses}
                dir="ltr"
                step="any"
                autoComplete="off"
                aria-invalid={isInvalid}
                data-testid="input-qibla-lat"
              />
            </label>
            <label htmlFor={lonId} className="block text-sm">
              <span className="mb-1.5 block font-medium">{t.qibla.lonLabel}</span>
              <input
                id={lonId}
                type="number"
                inputMode="decimal"
                value={lon}
                onChange={(e) => {
                  setLon(e.target.value)
                  setCityId('custom')
                }}
                placeholder={t.qibla.lonPlaceholder}
                className={inputClasses}
                dir="ltr"
                step="any"
                autoComplete="off"
                aria-invalid={isInvalid}
                data-testid="input-qibla-lon"
              />
            </label>
          </div>
          {isInvalid && <p className="mt-2 text-xs font-medium text-danger" role="alert">{t.qibla.invalidCoords}</p>}
          {geoError && <p className="mt-2 text-xs font-medium text-danger" role="alert">{geoError}</p>}
        </div>
      </details>
      </Workspace.Pane>
    </Workspace>
  )
}
