import { useMemo, useRef, useState } from 'react'
import { useI18n } from '@/i18n'
import { Workspace } from '@/components/ui'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import { buildShareHashUrl, copyTextSafe, readShareHashState } from '@/lib/url-hash'
import {
  buildProvenanceLine,
  formatAcademicCitation,
  formatWhatsAppCitation,
  gradeLabel,
  numberingLabel,
  STARTER_CITATIONS,
  validateCitation,
  type CitationKind,
  type HadithGrade,
  type NumberingSystem,
  type VerifiedCitation,
} from './engine'

export default function CitationStudioTry() {
  const { locale } = useI18n()
  const isAr = locale === 'ar'
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [citation, setCitation] = useState<VerifiedCitation>(() => {
    const fromHash = readShareHashState<VerifiedCitation>('cite')
    return fromHash ?? STARTER_CITATIONS[0]!
  })
  const [digits, setDigits] = useState<'latn' | 'arab'>(isAr ? 'arab' : 'latn')
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  const warnings = useMemo(() => validateCitation(citation), [citation])
  const waText = useMemo(
    () => formatWhatsAppCitation(citation, locale, digits),
    [citation, locale, digits],
  )
  const academicText = useMemo(
    () => formatAcademicCitation(citation, locale, digits),
    [citation, locale, digits],
  )
  const provenanceLine = useMemo(
    () => buildProvenanceLine(citation, locale, digits),
    [citation, locale, digits],
  )

  const flash = (msg: string) => {
    setStatusMsg(msg)
    window.setTimeout(() => setStatusMsg(null), 2200)
  }

  const updateManual = (patch: Partial<VerifiedCitation>) => {
    setCitation((prev) => ({ ...prev, ...patch, packVerified: false }))
  }

  const exportCardPng = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const W = 1080
    const H = 1080
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const isDaif = citation.kind === 'hadith' && citation.grade === 'daif'
    ctx.fillStyle = isDaif ? '#F5F2EE' : '#F8F5EE'
    ctx.fillRect(0, 0, W, H)

    ctx.strokeStyle = isDaif ? '#8A6B52' : '#145341'
    ctx.lineWidth = 4
    ctx.strokeRect(44, 44, W - 88, H - 88)

    // Top badge
    ctx.direction = 'rtl'
    ctx.textAlign = 'center'
    ctx.fillStyle = isDaif ? '#7C4A2D' : '#145341'
    ctx.font = '700 24px "IBM Plex Sans Arabic", system-ui, sans-serif'
    const topBadge = isDaif
      ? 'تنبيه علمي — حديث ضعيف'
      : citation.packVerified
        ? `${gradeLabel(citation.grade, 'ar')} · حزمة موثّقة`
        : 'نص مُدخل يدوياً — يُرجى التثبّت من المصدر'
    ctx.fillText(topBadge, W / 2, 118)

    // Wrap Arabic text
    ctx.fillStyle = '#1C2421'
    ctx.font = '600 42px "Amiri", "IBM Plex Sans Arabic", serif'
    const words = `«${citation.textAr.trim()}${citation.isTruncated ? ' [...]' : ''}»`.split(/\s+/)
    const lines: string[] = []
    let cur = ''
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w
      if (ctx.measureText(test).width > W - 180 && cur) {
        lines.push(cur)
        cur = w
      } else {
        cur = test
      }
    }
    if (cur) lines.push(cur)

    const lineHeight = 72
    const startY = Math.max(240, H / 2 - (lines.length * lineHeight) / 2)
    lines.slice(0, 8).forEach((line, idx) => {
      ctx.fillText(line, W / 2, startY + idx * lineHeight)
    })

    // Provenance bar at bottom
    ctx.fillStyle = isDaif ? '#EAE2D8' : '#E6EFEA'
    ctx.fillRect(64, H - 200, W - 128, 120)
    ctx.fillStyle = '#145341'
    ctx.font = '600 22px "IBM Plex Sans Arabic", system-ui, sans-serif'
    ctx.fillText(provenanceLine.slice(0, 90), W / 2, H - 144)
    ctx.fillStyle = '#5B6762'
    ctx.font = '400 18px "IBM Plex Sans Arabic", system-ui, sans-serif'
    ctx.fillText('صندوق أدوات وقف — عدسة التوثيق والاقتباس', W / 2, H - 102)

    const link = document.createElement('a')
    link.download = `citation-${citation.id || 'card'}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
    flash(isAr ? 'تم تنزيل بطاقة التوثيق PNG' : 'Citation PNG downloaded')
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
      <ToolAppBar>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              const ok = await copyTextSafe(waText)
              flash(ok ? (isAr ? 'تم نسخ النص بالتوثيق' : 'WhatsApp citation copied') : 'Error')
            }}
            className="cursor-pointer rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-paper hover:bg-accent-strong"
          >
            {isAr ? 'نسخ للواتساب (مع التوثيق)' : 'Copy WhatsApp'}
          </button>
          <button
            type="button"
            onClick={async () => {
              const ok = await copyTextSafe(academicText)
              flash(ok ? (isAr ? 'تم نسخ صيغة Markdown' : 'Academic Markdown copied') : 'Error')
            }}
            className="cursor-pointer rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink"
          >
            {isAr ? 'نسخ Markdown / هامش' : 'Copy Markdown'}
          </button>
          <button
            type="button"
            onClick={exportCardPng}
            className="cursor-pointer rounded-full border border-accent/40 bg-accent-soft/70 px-3.5 py-1.5 text-xs font-semibold text-accent"
          >
            {isAr ? 'تنزيل بطاقة PNG' : 'Download PNG'}
          </button>
          <button
            type="button"
            onClick={async () => {
              const url = buildShareHashUrl(citation, 'cite')
              const ok = await copyTextSafe(url)
              flash(ok ? (isAr ? 'تم نسخ رابط المشاركة المحلي' : 'Share link copied') : 'Error')
            }}
            className="cursor-pointer rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-muted hover:text-ink"
          >
            {isAr ? 'نسخ الرابط' : 'Copy link'}
          </button>
          {statusMsg && (
            <span className="text-xs font-semibold text-accent" role="status">
              {statusMsg}
            </span>
          )}
        </div>
      </ToolAppBar>

      <Workspace layout={TOOL_LAYOUTS['citation-studio']}>
        <Workspace.Pane id="stage">
          <div className="space-y-4">
            {/* Live envelope preview */}
            <section
              className={`rounded-2xl border p-5 ${
                citation.grade === 'daif'
                  ? 'border-clay/60 bg-clay-soft/25'
                  : 'border-accent/35 bg-surface'
              }`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    citation.packVerified
                      ? 'bg-accent/15 text-accent'
                      : 'bg-clay-soft text-clay-deep'
                  }`}
                >
                  {citation.packVerified
                    ? isAr
                      ? 'حزمة موثّقة مدمجة'
                      : 'Bundled verified entry'
                    : isAr
                      ? 'نص مدخل يدوياً — غير مدقق آلياً'
                      : 'User-entered — verify manually'}
                </span>
                {citation.kind === 'hadith' && (
                  <span className="rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                    {gradeLabel(citation.grade, locale)}
                  </span>
                )}
              </div>

              <blockquote
                dir="rtl"
                className="font-arabic text-xl leading-10 text-ink sm:text-2xl"
              >
                «{citation.textAr.trim() || (isAr ? 'اكتب النص هنا…' : 'Enter text…')}
                {citation.isTruncated ? ' [...]' : ''}»
              </blockquote>

              {citation.textEn?.trim() && (
                <p dir="ltr" className="mt-3 text-sm leading-6 text-muted">
                  “{citation.textEn.trim()}”
                </p>
              )}

              <div className="mt-4 rounded-xl border border-line/80 bg-paper/80 px-3.5 py-2.5 text-xs font-medium text-ink">
                {provenanceLine}
              </div>

              {warnings.length > 0 && (
                <div className="mt-3 space-y-1 rounded-xl border border-clay/45 bg-clay-soft/40 p-3 text-xs text-clay-deep">
                  {warnings.includes('missing-grader') && (
                    <p>
                      {isAr
                        ? 'تنبيه توثيق: يُستحسن ذكر من حكم على الحديث (مثل: صححه الألباني / حسّنه الترمذي) خارج الصحيحين.'
                        : 'Provenance tip: specify who graded this hadith outside Bukhari/Muslim.'}
                    </p>
                  )}
                  {warnings.includes('daif-warning') && (
                    <p>
                      {isAr
                        ? 'هذا الحديث موسوم بـ«ضعيف» — تُعطّل الزخرفة الاحتفالية تلقائياً ويُوسم للتنبيه العلمي فقط.'
                        : 'Marked Da’if — celebratory card styling is disabled and scholarly warning is enforced.'}
                    </p>
                  )}
                  {warnings.includes('missing-author') && (
                    <p>
                      {isAr
                        ? 'أضف اسم المؤلف لتمييز كلام العلماء عن النص الشرعي.'
                        : 'Add the scholar/author name to distinguish scholarly quotes from revealed text.'}
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Starter verified pack */}
            <section className="rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow mb-2.5 text-muted">
                {isAr ? 'مختارات موثّقة جاهزة' : 'Verified starter entries'}
              </p>
              <div className="grid gap-2 @sm:grid-cols-2">
                {STARTER_CITATIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCitation(item)}
                    className={`cursor-pointer rounded-xl border p-3 text-start transition-colors ${
                      citation.id === item.id && citation.packVerified
                        ? 'border-accent bg-accent-soft/40'
                        : 'border-line bg-paper/50 hover:border-accent/40'
                    }`}
                  >
                    <p dir="rtl" className="line-clamp-2 text-xs font-semibold leading-6 text-ink">
                      {item.textAr}
                    </p>
                    <p className="mt-1 text-[11px] text-muted">
                      {item.collection} {item.number ? `· ${item.number}` : ''}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            {/* WhatsApp preview */}
            <section className="rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow mb-2 text-muted">
                {isAr ? 'معاينة رسالة واتساب المحمية بالتوثيق' : 'Forwarding-safe WhatsApp preview'}
              </p>
              <pre
                dir={isAr ? 'rtl' : 'ltr'}
                className="whitespace-pre-wrap rounded-xl border border-line/70 bg-paper/70 p-3 font-sans text-xs leading-6 text-ink"
              >
                {waText}
              </pre>
            </section>
          </div>
        </Workspace.Pane>

        <Workspace.Pane id="panel">
          <div className="space-y-3 rounded-2xl border border-line/80 bg-surface p-4">
            <div className="flex items-center justify-between">
              <p className="eyebrow text-muted">{isAr ? 'بيانات المصدر' : 'Source metadata'}</p>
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
                  ['hadith', isAr ? 'حديث نبوي' : 'Hadith'],
                  ['scholar', isAr ? 'كلام العلماء' : 'Scholar'],
                  ['athar', isAr ? 'أثر' : 'Athar'],
                  ['quran', isAr ? 'آية قرآنية' : 'Quran'],
                ] as Array<[CitationKind, string]>
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => updateManual({ kind: k })}
                  className={`cursor-pointer rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                    citation.kind === k
                      ? 'border-accent bg-accent text-paper'
                      : 'border-line bg-paper/60 text-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-ink">{isAr ? 'النص العربي' : 'Arabic text'}</span>
              <textarea
                dir="rtl"
                rows={3}
                value={citation.textAr}
                onChange={(e) => updateManual({ textAr: e.target.value })}
                className="w-full rounded-xl border border-line bg-paper p-2.5 text-xs leading-6 text-ink"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-ink">{isAr ? 'الكتاب / المصدر' : 'Collection / Book'}</span>
              <input
                type="text"
                value={citation.collection}
                onChange={(e) => updateManual({ collection: e.target.value })}
                className="w-full rounded-xl border border-line bg-paper px-2.5 py-2 text-xs text-ink"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1 text-xs">
                <span className="text-muted">{isAr ? 'الرقم' : 'Number'}</span>
                <input
                  type="text"
                  value={citation.number ?? ''}
                  onChange={(e) => updateManual({ number: e.target.value })}
                  className="w-full rounded-xl border border-line bg-paper px-2.5 py-2 text-xs text-ink"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-muted">{isAr ? 'نظام الترقيم' : 'Numbering'}</span>
                <select
                  value={citation.numberingSystem}
                  onChange={(e) =>
                    updateManual({ numberingSystem: e.target.value as NumberingSystem })
                  }
                  className="w-full rounded-xl border border-line bg-paper px-2 py-2 text-xs text-ink"
                >
                  {(['sunnah-com', 'al-alamiyah', 'darussalam', 'al-baqi', 'custom'] as const).map(
                    (s) => (
                      <option key={s} value={s}>
                        {numberingLabel(s, locale)}
                      </option>
                    ),
                  )}
                </select>
              </label>
            </div>

            {citation.kind === 'hadith' && (
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'درجة الحديث' : 'Grade'}</span>
                  <select
                    value={citation.grade}
                    onChange={(e) => updateManual({ grade: e.target.value as HadithGrade })}
                    className="w-full rounded-xl border border-line bg-paper px-2 py-2 text-xs text-ink"
                  >
                    {(['muttafaq', 'sahih', 'hasan', 'daif'] as const).map((g) => (
                      <option key={g} value={g}>
                        {gradeLabel(g, locale)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'الحكم / المحقق' : 'Grader'}</span>
                  <input
                    type="text"
                    value={citation.grader ?? ''}
                    onChange={(e) => updateManual({ grader: e.target.value })}
                    placeholder={isAr ? 'مثلاً: صححه الألباني' : 'e.g. Al-Albani'}
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-2 text-xs text-ink"
                  />
                </label>
              </div>
            )}

            {citation.kind === 'scholar' && (
              <label className="block space-y-1 text-xs">
                <span className="text-muted">{isAr ? 'المؤلف' : 'Author'}</span>
                <input
                  type="text"
                  value={citation.author ?? ''}
                  onChange={(e) => updateManual({ author: e.target.value })}
                  className="w-full rounded-xl border border-line bg-paper px-2.5 py-2 text-xs text-ink"
                />
              </label>
            )}

            <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-muted">
              <input
                type="checkbox"
                checked={Boolean(citation.isTruncated)}
                onChange={(e) => updateManual({ isTruncated: e.target.checked })}
                className="h-4 w-4 accent-accent"
              />
              {isAr ? 'النص مقتطف جزئياً (يضيف علامة [...])' : 'Partial excerpt (adds [...] marker)'}
            </label>
          </div>
        </Workspace.Pane>
      </Workspace>
    </div>
  )
}
