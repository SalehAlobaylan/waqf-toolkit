import { useMemo, useRef, useState } from 'react'
import { useI18n } from '@/i18n'
import { Workspace } from '@/components/ui'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import { buildShareHashUrl, copyTextSafe, readShareHashState } from '@/lib/url-hash'
import { formatDigits } from '@/lib/arabic-normalize'
import {
  createInitialKhatmah,
  formatWhatsAppList,
  isSlotStale,
  JUZ_NAMES_AR,
  renderKhatmahStatusCanvas,
  summarizeKhatmah,
  type FamilyKhatmahState,
  type JuzStatus,
} from './engine'

export default function FamilyKhatmahTry() {
  const { locale } = useI18n()
  const isAr = locale === 'ar'
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), [])

  const [state, setState] = useState<FamilyKhatmahState>(() => {
    const fromHash = readShareHashState<FamilyKhatmahState>('khatmah')
    if (fromHash && Array.isArray(fromHash.slots) && fromHash.slots.length === 30) {
      return fromHash
    }
    return createInitialKhatmah(
      isAr ? 'ختمة العائلة' : 'Family Khatmah',
      isAr ? 'نسأل الله القبول والبركة' : 'May Allah accept from everyone',
    )
  })
  const [selectedJuz, setSelectedJuz] = useState<number>(1)
  const [digits, setDigits] = useState<'latn' | 'arab'>(isAr ? 'arab' : 'latn')
  const [msg, setMsg] = useState<string | null>(null)

  const stats = useMemo(() => summarizeKhatmah(state, todayIso), [state, todayIso])
  const activeSlot = state.slots[selectedJuz - 1]!

  const flash = (text: string) => {
    setMsg(text)
    window.setTimeout(() => setMsg(null), 2200)
  }

  const updateSlot = (juz: number, patch: Partial<(typeof state.slots)[number]>) => {
    setState((prev) => ({
      ...prev,
      slots: prev.slots.map((s) => {
        if (s.juz !== juz) return s
        const nextStatus = patch.status ?? s.status
        return {
          ...s,
          ...patch,
          claimedAt:
            nextStatus === 'reading'
              ? s.claimedAt ?? todayIso
              : nextStatus === 'available'
                ? undefined
                : s.claimedAt,
        }
      }),
    }))
  }

  const handleDownloadPng = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    renderKhatmahStatusCanvas(canvas, state, locale, digits)
    const link = document.createElement('a')
    link.download = 'family-khatmah-status.png'
    link.href = canvas.toDataURL('image/png')
    link.click()
    flash(isAr ? 'تم تنزيل بطاقة الحالة PNG' : 'Status PNG downloaded')
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
      <ToolAppBar>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              const ok = await copyTextSafe(formatWhatsAppList(state, locale, digits, false))
              flash(ok ? (isAr ? 'تم نسخ قائمة الواتساب' : 'WhatsApp list copied') : 'Error')
            }}
            className="cursor-pointer rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-paper hover:bg-accent-strong"
          >
            {isAr ? 'نسخ للواتساب' : 'Copy WhatsApp'}
          </button>
          <button
            type="button"
            onClick={async () => {
              const ok = await copyTextSafe(formatWhatsAppList(state, locale, digits, true))
              flash(ok ? (isAr ? 'تم نسخ الأجزاء المتبقية فقط' : 'Remaining Juz copied') : 'Error')
            }}
            className="cursor-pointer rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink"
          >
            {isAr ? 'المتبقي فقط' : 'Remaining only'}
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="cursor-pointer rounded-full border border-accent/40 bg-accent-soft/70 px-3.5 py-1.5 text-xs font-semibold text-accent"
          >
            {isAr ? 'بطاقة حالة PNG' : 'Status PNG'}
          </button>
          <button
            type="button"
            onClick={async () => {
              const url = buildShareHashUrl(state, 'khatmah')
              const ok = await copyTextSafe(url)
              flash(ok ? (isAr ? 'تم نسخ رابط الحالة (بلا خادم)' : 'Zero-server state link copied') : 'Error')
            }}
            className="cursor-pointer rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-muted hover:text-ink"
          >
            {isAr ? 'رابط المشاركة' : 'Share link'}
          </button>
          {msg && (
            <span className="text-xs font-semibold text-accent" role="status">
              {msg}
            </span>
          )}
        </div>
      </ToolAppBar>

      <Workspace layout={TOOL_LAYOUTS['family-khatmah']}>
        <Workspace.Pane id="stage">
          <div className="space-y-4">
            {/* Summary strip */}
            <section className="rounded-2xl border border-line/80 bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-ink">
                    {state.title || (isAr ? 'ختمة العائلة' : 'Family Khatmah')}
                  </h2>
                  {state.dedication && (
                    <p className="text-xs text-muted">{state.dedication}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-accent/15 px-2.5 py-1 text-accent">
                    {isAr ? `اكتمل ${formatDigits(stats.done, digits)}` : `Done ${stats.done}`}
                  </span>
                  <span className="rounded-full bg-clay-soft px-2.5 py-1 text-clay-deep">
                    {isAr ? `قراءة ${formatDigits(stats.reading, digits)}` : `Reading ${stats.reading}`}
                  </span>
                  <span className="rounded-full bg-line/60 px-2.5 py-1 text-muted">
                    {isAr ? `متاح ${formatDigits(stats.available, digits)}` : `Open ${stats.available}`}
                  </span>
                  {stats.stale > 0 && (
                    <span className="rounded-full border border-clay bg-clay-soft/80 px-2.5 py-1 text-clay-deep">
                      {isAr ? `متأخر ${formatDigits(stats.stale, digits)}` : `Stale ${stats.stale}`}
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-line/60">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${stats.percent}%` }}
                />
              </div>
            </section>

            {/* 30-Juz interactive grid */}
            <section className="grid grid-cols-3 gap-2 @sm:grid-cols-5 @lg:grid-cols-6">
              {state.slots.map((slot) => {
                const stale = isSlotStale(slot, state.staleDays, todayIso)
                const selected = slot.juz === selectedJuz
                const tileTone =
                  slot.status === 'done'
                    ? 'border-accent bg-accent text-paper'
                    : slot.status === 'reading'
                      ? stale
                        ? 'border-clay bg-clay-soft/80 text-ink'
                        : 'border-clay/50 bg-clay-soft/45 text-ink'
                      : 'border-line bg-surface text-ink hover:border-accent/40'
                return (
                  <button
                    key={slot.juz}
                    type="button"
                    onClick={() => setSelectedJuz(slot.juz)}
                    className={`flex cursor-pointer flex-col items-center justify-between rounded-xl border p-2.5 text-center transition-all ${tileTone} ${
                      selected ? 'ring-2 ring-accent/50 ring-offset-1' : ''
                    }`}
                  >
                    <span className="font-mono-ui text-sm font-bold">
                      {formatDigits(slot.juz, digits)}
                    </span>
                    <span
                      className={`mt-0.5 text-[11px] ${
                        slot.status === 'done' ? 'text-paper/80' : 'text-muted'
                      }`}
                    >
                      {JUZ_NAMES_AR[slot.juz - 1]}
                    </span>
                    <span
                      className={`mt-1.5 max-w-full truncate text-[11px] font-semibold ${
                        slot.status === 'done' ? 'text-paper' : 'text-ink'
                      }`}
                    >
                      {slot.reader.trim() || (isAr ? 'متاح' : 'Open')}
                    </span>
                  </button>
                )
              })}
            </section>
          </div>
        </Workspace.Pane>

        <Workspace.Pane id="panel">
          <div className="space-y-4">
            {/* Selected Juz editor */}
            <div className="rounded-2xl border border-accent/35 bg-surface p-4">
              <p className="eyebrow text-accent">
                {isAr
                  ? `الجزء ${formatDigits(activeSlot.juz, digits)} — ${JUZ_NAMES_AR[activeSlot.juz - 1]}`
                  : `Juz ${activeSlot.juz} — ${JUZ_NAMES_AR[activeSlot.juz - 1]}`}
              </p>

              <label className="mt-3 block space-y-1 text-xs">
                <span className="font-semibold text-ink">
                  {isAr ? 'اسم القارئ' : 'Reader name'}
                </span>
                <input
                  type="text"
                  value={activeSlot.reader}
                  onChange={(e) => {
                    const val = e.target.value
                    updateSlot(activeSlot.juz, {
                      reader: val,
                      status:
                        val.trim() && activeSlot.status === 'available'
                          ? 'reading'
                          : activeSlot.status,
                    })
                  }}
                  placeholder={isAr ? 'مثلاً: أم عبدالله' : 'e.g. Ahmad'}
                  className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
                />
              </label>

              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['available', isAr ? 'متاح' : 'Open'],
                    ['reading', isAr ? 'قيد القراءة' : 'Reading'],
                    ['done', isAr ? 'اكتمل ✅' : 'Done ✅'],
                  ] as Array<[JuzStatus, string]>
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateSlot(activeSlot.juz, { status: st })}
                    className={`cursor-pointer rounded-xl border px-2 py-2 text-xs font-semibold ${
                      activeSlot.status === st
                        ? 'border-accent bg-accent text-paper'
                        : 'border-line bg-paper text-muted'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Khatmah metadata */}
            <div className="space-y-3 rounded-2xl border border-line/80 bg-surface p-4">
              <div className="flex items-center justify-between">
                <p className="eyebrow text-muted">{isAr ? 'إعدادات الختمة' : 'Khatmah settings'}</p>
                <div className="flex gap-1">
                  {(['arab', 'latn'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDigits(d)}
                      className={`cursor-pointer rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${
                        digits === d ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted'
                      }`}
                    >
                      {d === 'arab' ? '١٢٣' : '123'}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-muted">{isAr ? 'عنوان الختمة' : 'Title'}</span>
                <input
                  type="text"
                  value={state.title}
                  onChange={(e) => setState((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-2.5 py-2 text-xs text-ink"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-muted">{isAr ? 'الدعاء أو الإهداء' : 'Dedication / note'}</span>
                <input
                  type="text"
                  value={state.dedication}
                  onChange={(e) => setState((prev) => ({ ...prev, dedication: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-2.5 py-2 text-xs text-ink"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'تاريخ مستهدف' : 'Target date'}</span>
                  <input
                    type="date"
                    value={state.deadline}
                    onChange={(e) => setState((prev) => ({ ...prev, deadline: e.target.value }))}
                    className="w-full rounded-xl border border-line bg-paper px-2 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'تنبيه التأخر (أيام)' : 'Stale after (days)'}</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={state.staleDays}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, staleDays: Math.max(1, Number(e.target.value) || 3) }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2 py-1.5 text-xs text-ink"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => setState(createInitialKhatmah(state.title, state.dedication))}
                className="w-full cursor-pointer rounded-xl border border-line py-2 text-xs font-medium text-muted hover:text-ink"
              >
                {isAr ? 'تصفير جميع الأجزاء' : 'Reset all 30 Juz'}
              </button>
            </div>
          </div>
        </Workspace.Pane>
      </Workspace>
    </div>
  )
}
