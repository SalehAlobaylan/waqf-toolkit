import { useMemo, useState } from 'react'
import { useI18n } from '@/i18n'
import { Workspace } from '@/components/ui'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import { copyTextSafe } from '@/lib/url-hash'
import {
  analyzeTravelFiqh,
  TRAVEL_CITIES,
  TRAVEL_DUAS,
} from './engine'

export default function TravelerCompanionTry() {
  const { locale } = useI18n()
  const isAr = locale === 'ar'

  const [originId, setOriginId] = useState('riyadh')
  const [destId, setDestId] = useState('jeddah')
  const [manualRoadKm, setManualRoadKm] = useState<string>('')
  const [stayDays, setStayDays] = useState(3)
  const [isIndefiniteStay, setIsIndefiniteStay] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  const origin = TRAVEL_CITIES.find((c) => c.id === originId) ?? TRAVEL_CITIES[0]!
  const dest = TRAVEL_CITIES.find((c) => c.id === destId) ?? TRAVEL_CITIES[1]!

  const analysis = useMemo(() => {
    const manualNum = manualRoadKm.trim() ? Number(manualRoadKm) : null
    return analyzeTravelFiqh({
      originLat: origin.lat,
      originLon: origin.lon,
      destLat: dest.lat,
      destLon: dest.lon,
      manualRoadKm: manualNum && manualNum > 0 ? manualNum : null,
      stayDays,
      isIndefiniteStay,
    })
  }, [origin, dest, manualRoadKm, stayDays, isIndefiniteStay])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ToolAppBar>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-paper hover:bg-accent-strong"
          >
            {isAr ? 'طباعة بطاقة السفر' : 'Print Travel Card'}
          </button>
          <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
            {isAr
              ? `المسافة: ${analysis.effectiveDistanceKm} كم`
              : `Distance: ${analysis.effectiveDistanceKm} km`}
          </span>
          {analysis.destinationQiblaDeg !== null && (
            <span className="rounded-full border border-accent/40 bg-accent-soft/60 px-3 py-1 text-xs font-semibold text-accent">
              {isAr
                ? `قبلة ${dest.nameAr}: ${analysis.destinationQiblaDeg}°`
                : `${dest.nameEn} Qibla: ${analysis.destinationQiblaDeg}°`}
            </span>
          )}
          {msg && (
            <span className="text-xs font-semibold text-accent" role="status">
              {msg}
            </span>
          )}
        </div>
      </ToolAppBar>

      <Workspace layout={TOOL_LAYOUTS['traveler-companion']}>
        <Workspace.Pane id="stage">
          <div className="space-y-4">
            {/* City boundary & Fiqh note */}
            <section className="rounded-2xl border border-clay/60 bg-clay-soft/50 p-3.5 text-xs text-ink">
              <p className="font-semibold text-clay-deep">
                {isAr
                  ? 'قاعدة مهمة: يبدأ الترخص بالقصر بعد مجاوزة عمران البلد، والقصر لا يلازم الجمع دائماً'
                  : 'Key Rule: Travel concessions start once past city boundaries, and shortening (Qasr) does not automatically require combining (Jam‘)'}
              </p>
              <p className="mt-1 text-muted">
                {isAr
                  ? 'يعرض هذا المرجع آراء المذاهب المعتبرة بوضوح لتسهيل الفهم، ولا يُغني عن استفتاء أهل العلم في الحالات الخاصة.'
                  : 'This guide displays recognized scholarly positions side by side for clarity — consult a qualified scholar for personal edge cases.'}
              </p>
            </section>

            {/* Multi-madhhab ruling cards */}
            <section className="space-y-3">
              {analysis.rulings.map((r) => (
                <article
                  key={r.schoolId}
                  className={`rounded-2xl border p-4 ${
                    r.qasrApplies
                      ? 'border-accent/45 bg-surface'
                      : 'border-line/80 bg-paper/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-ink">
                      {isAr ? r.nameAr : r.nameEn}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        r.qasrApplies
                          ? 'bg-accent text-paper'
                          : 'bg-line/70 text-muted'
                      }`}
                    >
                      {r.qasrApplies
                        ? isAr
                          ? 'يثبت القصر'
                          : 'Qasr Applies'
                        : isAr
                          ? 'إتمام الصلاة'
                          : 'Full Prayer'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-ink">{isAr ? r.summaryAr : r.summaryEn}</p>
                  <p className="mt-1.5 text-xs text-muted">{isAr ? r.jamNoteAr : r.jamNoteEn}</p>
                </article>
              ))}
            </section>

            {/* Authentic Travel Duas */}
            <section className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-accent">
                {isAr ? 'أدعية السفر المأثورة' : 'Authentic Travel Supplications'}
              </p>
              <div className="grid grid-cols-1 gap-2.5 @md:grid-cols-2">
                {TRAVEL_DUAS.map((d) => (
                  <div key={d.id} className="rounded-xl border border-line bg-paper p-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-ink">
                        {isAr ? d.titleAr : d.titleEn}
                      </h4>
                      <button
                        type="button"
                        onClick={async () => {
                          await copyTextSafe(`${d.arabic}\n(${d.source})`)
                          setMsg(isAr ? 'تم نسخ الدعاء' : 'Dua copied')
                          window.setTimeout(() => setMsg(null), 1800)
                        }}
                        className="cursor-pointer rounded-lg border border-line px-2 py-0.5 text-[11px] text-muted hover:text-ink"
                      >
                        {isAr ? 'نسخ' : 'Copy'}
                      </button>
                    </div>
                    <p
                      dir="rtl"
                      className="font-quran mt-2 text-sm leading-relaxed text-ink"
                    >
                      {d.arabic}
                    </p>
                    <p className="mt-1.5 text-[11px] text-muted">{d.source}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </Workspace.Pane>

        <Workspace.Pane id="panel">
          <div className="space-y-4">
            <div className="space-y-3 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'مسار الرحلة' : 'Journey Route'}</p>
              <label className="block space-y-1 text-xs">
                <span className="text-muted">{isAr ? 'مدينة الانطلاق' : 'Origin City'}</span>
                <select
                  value={originId}
                  onChange={(e) => setOriginId(e.target.value)}
                  className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
                >
                  {TRAVEL_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isAr ? c.nameAr : c.nameEn}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-muted">{isAr ? 'الوجهة' : 'Destination City'}</span>
                <select
                  value={destId}
                  onChange={(e) => setDestId(e.target.value)}
                  className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
                >
                  {TRAVEL_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isAr ? c.nameAr : c.nameEn}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-muted">
                  {isAr
                    ? `مسافة الطريق يدوياً (اختياري — الجوي ${analysis.straightLineKm} كم)`
                    : `Manual road km (optional — air ${analysis.straightLineKm} km)`}
                </span>
                <input
                  type="number"
                  min={0}
                  value={manualRoadKm}
                  onChange={(e) => setManualRoadKm(e.target.value)}
                  placeholder={String(analysis.straightLineKm)}
                  className="w-full rounded-xl border border-line bg-paper px-3 py-1.5 text-xs text-ink"
                />
              </label>
            </div>

            <div className="space-y-3 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'مدة الإقامة المنوية' : 'Intended Stay'}</p>
              <label className="block space-y-1 text-xs">
                <span className="text-muted">
                  {isAr ? 'عدد أيام الإقامة الكاملة' : 'Full stay days'}
                </span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  disabled={isIndefiniteStay}
                  value={stayDays}
                  onChange={(e) => setStayDays(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-xl border border-line bg-paper px-3 py-1.5 text-xs text-ink disabled:opacity-50"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={isIndefiniteStay}
                  onChange={(e) => setIsIndefiniteStay(e.target.checked)}
                />
                {isAr
                  ? 'إقامة غير محددة المدة (بانتظار قضاء حاجة دون موعد عودة ثابت)'
                  : 'Indefinite stay (no fixed return date)'}
              </label>
            </div>
          </div>
        </Workspace.Pane>
      </Workspace>
    </div>
  )
}
