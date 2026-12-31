import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '@/i18n'
import { Workspace } from '@/components/ui'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import {
  checkSignageReadability,
  createDefaultNotice,
  renderMosqueSlideCanvas,
  type MosqueNoticeState,
  type NoticeTemplate,
  type NoticeTheme,
} from './engine'

export default function MosquePublisherTry() {
  const { locale } = useI18n()
  const isAr = locale === 'ar'
  const previewCanvasRef = useRef<HTMLCanvasElement>(null)
  const exportCanvasRef = useRef<HTMLCanvasElement>(null)

  const [state, setState] = useState<MosqueNoticeState>(() => createDefaultNotice(locale))
  const [previewMode, setPreviewMode] = useState<'tv16x9' | 'whatsapp1x1'>('tv16x9')
  const [digits, setDigits] = useState<'latn' | 'arab'>(isAr ? 'arab' : 'latn')
  const [msg, setMsg] = useState<string | null>(null)

  const audit = useMemo(() => {
    const bodyPx = state.template === 'iqamah' ? 44 : 40
    return checkSignageReadability(bodyPx, state.tvInches, state.viewDistanceM)
  }, [state.template, state.tvInches, state.viewDistanceM])

  useEffect(() => {
    const canvas = previewCanvasRef.current
    if (!canvas) return
    renderMosqueSlideCanvas(canvas, state, previewMode, locale, digits)
  }, [state, previewMode, locale, digits])

  const flash = (text: string) => {
    setMsg(text)
    window.setTimeout(() => setMsg(null), 2200)
  }

  const downloadSlide = (mode: 'tv16x9' | 'whatsapp1x1') => {
    const canvas = exportCanvasRef.current
    if (!canvas) return
    renderMosqueSlideCanvas(canvas, state, mode, locale, digits)
    const link = document.createElement('a')
    link.download = mode === 'tv16x9' ? 'mosque-tv-16x9.png' : 'mosque-whatsapp-1x1.png'
    link.href = canvas.toDataURL('image/png')
    link.click()
    flash(
      mode === 'tv16x9'
        ? isAr
          ? 'تم تنزيل شريحة الشاشة 16:9 (1920×1080)'
          : 'Downloaded 16:9 TV slide (1920×1080)'
        : isAr
          ? 'تم تنزيل نسخة الواتساب 1:1 (1080×1080)'
          : 'Downloaded 1:1 WhatsApp square (1080×1080)',
    )
  }

  const updateRow = (idx: number, field: 'adhan' | 'iqamah', value: string) => {
    setState((prev) => ({
      ...prev,
      iqamahRows: prev.iqamahRows.map((row, i) => (i === idx ? { ...row, [field]: value } : row)),
    }))
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <canvas ref={exportCanvasRef} className="hidden" aria-hidden="true" />
      <ToolAppBar>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadSlide('tv16x9')}
            className="cursor-pointer rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-paper hover:bg-accent-strong"
          >
            {isAr ? 'تنزيل شريحة الشاشة 16:9' : 'Download 16:9 TV PNG'}
          </button>
          <button
            type="button"
            onClick={() => downloadSlide('whatsapp1x1')}
            className="cursor-pointer rounded-full border border-accent/40 bg-accent-soft/70 px-3.5 py-1.5 text-xs font-semibold text-accent"
          >
            {isAr ? 'تنزيل للواتساب 1:1' : 'Download 1:1 WhatsApp'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink"
          >
            {isAr ? 'طباعة A4' : 'Print A4'}
          </button>
          {msg && (
            <span className="text-xs font-semibold text-accent" role="status">
              {msg}
            </span>
          )}
        </div>
      </ToolAppBar>

      <Workspace layout={TOOL_LAYOUTS['mosque-publisher']}>
        <Workspace.Pane id="stage">
          <div className="space-y-4">
            {/* Readability linter banner */}
            <section
              className={`rounded-2xl border p-3.5 text-xs ${
                audit.ok
                  ? 'border-accent/35 bg-accent-soft/50 text-ink'
                  : 'border-clay bg-clay-soft/65 text-ink'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">
                  {audit.ok
                    ? isAr
                      ? 'فحص القراءة من مسافة المصلى: ممتاز'
                      : 'Hallway Readability Audit: Pass'
                    : isAr
                      ? 'تنبيه القراءة من مسافة بعيدة'
                      : 'Distance Readability Warning'}
                </span>
                <span className="font-mono-ui rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] text-muted">
                  {audit.contrastLabel} · {audit.currentBodyPx}px / {audit.minRecommendedPx}px
                </span>
              </div>
              <p className="mt-1 text-muted">{isAr ? audit.tipAr : audit.tipEn}</p>
            </section>

            {/* Preview mode toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(
                  [
                    ['tv16x9', isAr ? 'معاينة شاشة المسجد (16:9)' : 'TV Signage (16:9)'],
                    ['whatsapp1x1', isAr ? 'معاينة قروب الواتساب (1:1)' : 'WhatsApp Square (1:1)'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPreviewMode(mode)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold ${
                      previewMode === mode
                        ? 'border-accent bg-accent text-paper'
                        : 'border-line bg-surface text-muted'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-muted">
                {isAr ? 'هامش أمان 5% ضد قص الشاشات (Overscan)' : '5% TV overscan safe zone'}
              </span>
            </div>

            {/* Live Canvas Preview */}
            <div className="flex items-center justify-center rounded-2xl border border-line/80 bg-surface p-4">
              <canvas
                ref={previewCanvasRef}
                className={`h-auto rounded-xl border border-line shadow-sm ${
                  previewMode === 'tv16x9' ? 'w-full max-w-3xl' : 'w-full max-w-md'
                }`}
              />
            </div>
          </div>
        </Workspace.Pane>

        <Workspace.Pane id="panel">
          <div className="space-y-4">
            {/* Template & Theme */}
            <div className="space-y-3 rounded-2xl border border-line/80 bg-surface p-4">
              <div className="flex items-center justify-between">
                <p className="eyebrow text-muted">{isAr ? 'نوع اللوحة والمظهر' : 'Template & Theme'}</p>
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

              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['iqamah', isAr ? 'جدول الإقامة' : 'Iqamah Board'],
                    ['lecture', isAr ? 'درس / محاضرة' : 'Lecture'],
                    ['jumuah', isAr ? 'تنبيه الجمعة' : 'Jumuah'],
                    ['general', isAr ? 'إعلان عام' : 'General'],
                  ] as Array<[NoticeTemplate, string]>
                ).map(([tpl, label]) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, template: tpl }))}
                    className={`cursor-pointer rounded-xl border px-2.5 py-2 text-xs font-semibold ${
                      state.template === tpl
                        ? 'border-accent bg-accent text-paper'
                        : 'border-line bg-paper text-muted'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['eco-paper', isAr ? 'ورقي اقتصادي' : 'Eco Paper'],
                    ['emerald-tv', isAr ? 'زمردي للشاشة' : 'Emerald TV'],
                    ['obsidian-gold', isAr ? 'ليلي ذهبي' : 'Obsidian Gold'],
                  ] as Array<[NoticeTheme, string]>
                ).map(([th, label]) => (
                  <button
                    key={th}
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, theme: th }))}
                    className={`cursor-pointer rounded-xl border px-2 py-1.5 text-[11px] font-semibold ${
                      state.theme === th
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line bg-paper text-muted'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Header fields */}
            <div className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'بيانات المسجد' : 'Mosque details'}</p>
              <label className="block space-y-1 text-xs">
                <span className="text-muted">{isAr ? 'اسم المسجد / الجامع' : 'Mosque name'}</span>
                <input
                  type="text"
                  value={state.mosqueName}
                  onChange={(e) => setState((prev) => ({ ...prev, mosqueName: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'العنوان الفرعي' : 'Subtitle'}</span>
                  <input
                    type="text"
                    value={state.subtitle}
                    onChange={(e) => setState((prev) => ({ ...prev, subtitle: e.target.value }))}
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'سطر التاريخ' : 'Date line'}</span>
                  <input
                    type="text"
                    value={state.dateLine}
                    onChange={(e) => setState((prev) => ({ ...prev, dateLine: e.target.value }))}
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
              </div>
            </div>

            {/* Content fields */}
            {state.template === 'iqamah' ? (
              <div className="space-y-2 rounded-2xl border border-line/80 bg-surface p-4">
                <p className="eyebrow text-muted">{isAr ? 'أوقات الأذان والإقامة' : 'Adhan & Iqamah times'}</p>
                {state.iqamahRows.map((row, idx) => (
                  <div key={row.prayerEn} className="grid grid-cols-3 items-center gap-2 text-xs">
                    <span className="font-semibold text-ink">
                      {isAr ? row.prayerAr : row.prayerEn}
                    </span>
                    <input
                      type="text"
                      value={row.adhan}
                      onChange={(e) => updateRow(idx, 'adhan', e.target.value)}
                      aria-label={`${row.prayerEn} adhan`}
                      className="font-mono-ui rounded-lg border border-line bg-paper px-2 py-1 text-center text-xs text-ink"
                    />
                    <input
                      type="text"
                      value={row.iqamah}
                      onChange={(e) => updateRow(idx, 'iqamah', e.target.value)}
                      aria-label={`${row.prayerEn} iqamah`}
                      className="font-mono-ui rounded-lg border border-accent/40 bg-paper px-2 py-1 text-center text-xs font-semibold text-accent"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4">
                <p className="eyebrow text-muted">{isAr ? 'محتوى الإعلان' : 'Notice content'}</p>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'العنوان الرئيسي' : 'Headline'}</span>
                  <input
                    type="text"
                    value={state.headline}
                    onChange={(e) => setState((prev) => ({ ...prev, headline: e.target.value }))}
                    className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'التفاصيل' : 'Body'}</span>
                  <textarea
                    rows={3}
                    value={state.body}
                    onChange={(e) => setState((prev) => ({ ...prev, body: e.target.value }))}
                    className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
                  />
                </label>
              </div>
            )}

            {/* Footer & Display Calibration */}
            <div className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4">
              <label className="block space-y-1 text-xs">
                <span className="text-muted">{isAr ? 'تنبيه أسفل اللوحة' : 'Footer note'}</span>
                <input
                  type="text"
                  value={state.speakerOrNote}
                  onChange={(e) => setState((prev) => ({ ...prev, speakerOrNote: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3 py-1.5 text-xs text-ink"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'مقاس الشاشة' : 'TV size'}</span>
                  <select
                    value={state.tvInches}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, tvInches: Number(e.target.value) as 43 | 55 | 65 }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  >
                    <option value={43}>43&quot;</option>
                    <option value={55}>55&quot;</option>
                    <option value={65}>65&quot;</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'مسافة القراءة' : 'Viewing distance'}</span>
                  <select
                    value={state.viewDistanceM}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, viewDistanceM: Number(e.target.value) as 3 | 5 | 8 }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  >
                    <option value={3}>3m</option>
                    <option value={5}>5m</option>
                    <option value={8}>8m</option>
                  </select>
                </label>
              </div>
            </div>
          </div>
        </Workspace.Pane>
      </Workspace>
    </div>
  )
}
