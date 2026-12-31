import { useEffect, useMemo, useState } from 'react'
import { useI18n } from '@/i18n'
import { Workspace } from '@/components/ui'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import { loadSurah, SURAHS, type SurahText } from '@/tools/card-studio/data/quran'
import { copyTextSafe } from '@/lib/url-hash'
import { downloadTextFile } from '@/lib/ics'
import {
  applyVerifiedReplacements,
  buildSurahIndex,
  detectVersesInDraft,
  formatVerseCitation,
  SAMPLE_DRAFT_AR,
  STARTER_SURAH_IDS,
  summarizeAudit,
  type CitationFormat,
  type DigitStyle,
} from './engine'

export default function QuranVerifierTry() {
  const { locale } = useI18n()
  const isAr = locale === 'ar'

  const [draft, setDraft] = useState(SAMPLE_DRAFT_AR)
  const [format, setFormat] = useState<CitationFormat>('whatsapp')
  const [digits, setDigits] = useState<DigitStyle>(isAr ? 'arab' : 'latn')
  const [loadedSurahs, setLoadedSurahs] = useState<SurahText[]>([])
  const [loadingAll, setLoadingAll] = useState(false)
  const [allLoaded, setAllLoaded] = useState(false)
  const [extraSurahId, setExtraSurahId] = useState<number>(2)
  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set())
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all(STARTER_SURAH_IDS.map((id) => loadSurah(id)))
      .then((list) => {
        if (active) setLoadedSurahs(list)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const loadAllSurahs = async () => {
    if (allLoaded || loadingAll) return
    setLoadingAll(true)
    try {
      const existing = new Set(loadedSurahs.map((s) => s.surah))
      const missing = SURAHS.map((s) => s.id).filter((id) => !existing.has(id))
      const batch = await Promise.all(missing.map((id) => loadSurah(id)))
      setLoadedSurahs((prev) => [...prev, ...batch])
      setAllLoaded(true)
    } finally {
      setLoadingAll(false)
    }
  }

  const loadSingleSurah = async (id: number) => {
    if (loadedSurahs.some((s) => s.surah === id)) return
    const loaded = await loadSurah(id)
    setLoadedSurahs((prev) => [...prev, loaded])
  }

  const index = useMemo(() => buildSurahIndex(loadedSurahs), [loadedSurahs])
  const matches = useMemo(() => detectVersesInDraft(draft, index), [draft, index])
  const audit = useMemo(() => summarizeAudit(matches), [matches])

  const selectedIds = useMemo(() => {
    const next = new Set<string>()
    for (const m of matches) {
      if (!excludedIds.has(m.id)) next.add(m.id)
    }
    return next
  }, [matches, excludedIds])

  const formattedOutput = useMemo(
    () => applyVerifiedReplacements(draft, matches, selectedIds, format, digits, locale),
    [draft, matches, selectedIds, format, digits, locale],
  )

  const toggleMatch = (id: string) => {
    setExcludedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const flash = (msg: string) => {
    setCopiedMsg(msg)
    window.setTimeout(() => setCopiedMsg(null), 2200)
  }

  const handleCopy = async () => {
    const ok = await copyTextSafe(formattedOutput)
    flash(ok ? (isAr ? 'تم نسخ النص المدقّق' : 'Verified text copied') : (isAr ? 'تعذّر النسخ' : 'Copy failed'))
  }

  const handleDownloadAudit = () => {
    const report = {
      ...audit,
      scannedSurahs: loadedSurahs.length,
      matches: matches.map((m) => ({
        ref: `${m.surah}:${m.ayahStart}${m.ayahEnd > m.ayahStart ? `-${m.ayahEnd}` : ''}`,
        surahNameAr: m.surahNameAr,
        confidence: m.confidence,
        originalSpan: m.originalSpan,
        canonicalUthmani: m.canonicalUthmani,
      })),
    }
    downloadTextFile(
      'quran-audit-report.json',
      JSON.stringify(report, null, 2),
      'application/json;charset=utf-8',
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ToolAppBar>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="cursor-pointer rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-paper transition-colors hover:bg-accent-strong"
          >
            {isAr ? 'نسخ النص المدقّق' : 'Copy verified text'}
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile('verified-draft.txt', formattedOutput)}
            className="cursor-pointer rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink hover:border-accent/40"
          >
            {isAr ? 'تنزيل TXT' : 'Download TXT'}
          </button>
          <button
            type="button"
            onClick={handleDownloadAudit}
            className="cursor-pointer rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-muted hover:text-ink"
          >
            {isAr ? 'تقرير التدقيق JSON' : 'Audit JSON'}
          </button>
          {copiedMsg && (
            <span className="text-xs font-semibold text-accent" role="status">
              {copiedMsg}
            </span>
          )}
        </div>
        <div className="ms-auto flex items-center gap-2 text-xs text-muted">
          <span>
            {isAr
              ? `السور المحمّلة: ${loadedSurahs.length} / 114`
              : `Loaded surahs: ${loadedSurahs.length} / 114`}
          </span>
          {!allLoaded && (
            <button
              type="button"
              disabled={loadingAll}
              onClick={() => void loadAllSurahs()}
              className="cursor-pointer rounded-full border border-accent/35 bg-accent-soft/60 px-3 py-1 text-xs font-semibold text-accent hover:bg-accent-soft disabled:opacity-60"
            >
              {loadingAll
                ? isAr
                  ? 'جارٍ تحميل المصحف…'
                  : 'Loading all 114…'
                : isAr
                  ? 'فحص كامل المصحف (114 سورة)'
                  : 'Load all 114 surahs'}
            </button>
          )}
        </div>
      </ToolAppBar>

      <Workspace layout={TOOL_LAYOUTS['quran-verifier']}>
        <Workspace.Pane id="stage">
          <div className="space-y-4">
            {/* Draft input */}
            <section className="rounded-2xl border border-line/80 bg-surface p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <label htmlFor="quran-draft-input" className="text-sm font-semibold text-ink">
                  {isAr ? 'المسودة (ألصق مقالك أو رسالتك هنا)' : 'Draft text (paste article, thread, or message)'}
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(SAMPLE_DRAFT_AR)
                      setExcludedIds(new Set())
                    }}
                    className="cursor-pointer rounded-full border border-line px-2.5 py-1 text-[11px] text-muted hover:text-ink"
                  >
                    {isAr ? 'مثال جاهز' : 'Sample'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft('')
                      setExcludedIds(new Set())
                    }}
                    className="cursor-pointer rounded-full border border-line px-2.5 py-1 text-[11px] text-muted hover:text-ink"
                  >
                    {isAr ? 'مسح' : 'Clear'}
                  </button>
                </div>
              </div>
              <textarea
                id="quran-draft-input"
                dir="rtl"
                rows={6}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  isAr
                    ? 'ألصق النص الذي يحتوي على آيات مكتوبة إملائياً أو بدون تشكيل…'
                    : 'Paste Arabic prose containing casually typed Quran verses…'
                }
                className="w-full rounded-xl border border-line bg-paper/70 p-3 text-sm leading-7 text-ink focus:border-accent/50 focus:outline-none"
              />
            </section>

            {/* Detected matches diff cards */}
            <section className="rounded-2xl border border-line/80 bg-surface p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-ink">
                  {isAr
                    ? `الآيات المكتشفة (${matches.length})`
                    : `Detected verses (${matches.length})`}
                </h2>
                <span className="font-mono-ui text-[10px] text-muted">
                  {audit.datasetLabel}
                </span>
              </div>

              {matches.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line bg-paper/50 p-4 text-center text-xs text-muted">
                  {isAr
                    ? 'لم تُكتشف آيات مطابقة بعد. إن كانت الآية من سورة غير محمّلة اضغط «فحص كامل المصحف (114 سورة)» بالأعلى.'
                    : 'No matches found yet. If the verse is in another surah, click “Load all 114 surahs” above.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {matches.map((m) => {
                    const checked = selectedIds.has(m.id)
                    const badgeTone =
                      m.confidence === 'exact'
                        ? 'bg-accent/10 text-accent'
                        : m.confidence === 'fixable'
                          ? 'bg-clay-soft text-clay-deep'
                          : 'bg-line/70 text-ink'
                    const badgeLabel =
                      m.confidence === 'exact'
                        ? isAr
                          ? 'مطابق حرفياً'
                          : 'Exact'
                        : m.confidence === 'fixable'
                          ? isAr
                            ? 'تصحيح رسم وتشكيل'
                            : 'Orthographic fix'
                          : isAr
                            ? 'آية جزئية — راجع'
                            : 'Partial — review'
                    return (
                      <div
                        key={m.id}
                        className={`rounded-xl border p-3 transition-colors ${
                          checked ? 'border-accent/40 bg-accent-soft/20' : 'border-line bg-paper/40 opacity-70'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleMatch(m.id)}
                              className="h-4 w-4 accent-accent"
                            />
                            <span>
                              {isAr
                                ? `سورة ${m.surahNameAr} (${m.ayahStart}${m.ayahEnd > m.ayahStart ? `–${m.ayahEnd}` : ''})`
                                : `${m.surahNameEn} (${m.surah}:${m.ayahStart}${m.ayahEnd > m.ayahStart ? `-${m.ayahEnd}` : ''})`}
                            </span>
                          </label>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeTone}`}>
                            {badgeLabel}
                          </span>
                        </div>
                        <div className="mt-2 grid gap-2 @sm:grid-cols-2">
                          <div className="rounded-lg border border-line/70 bg-surface/80 p-2.5">
                            <p className="mb-1 text-[10px] font-semibold text-muted">
                              {isAr ? 'النص الأصلي في المسودة' : 'Original in draft'}
                            </p>
                            <p dir="rtl" className="text-xs leading-6 text-muted line-through decoration-clay/60">
                              {m.originalSpan}
                            </p>
                          </div>
                          <div className="rounded-lg border border-accent/30 bg-surface p-2.5">
                            <p className="mb-1 text-[10px] font-semibold text-accent">
                              {isAr ? 'الرسم العثماني الموثّق (Tanzil)' : 'Canonical Uthmani (Tanzil)'}
                            </p>
                            <p dir="rtl" className="font-arabic text-sm leading-7 text-ink">
                              {formatVerseCitation(m, format, digits, locale)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Final verified output */}
            <section className="rounded-2xl border border-accent/35 bg-surface p-4">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink">
                  {isAr ? 'النص النهائي الجاهز للنشر' : 'Verified output ready to publish'}
                </h2>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="cursor-pointer text-xs font-semibold text-accent hover:underline"
                >
                  {isAr ? 'نسخ' : 'Copy'}
                </button>
              </div>
              <pre
                dir="rtl"
                className="whitespace-pre-wrap rounded-xl border border-line/70 bg-paper/75 p-3.5 font-sans text-sm leading-7 text-ink"
              >
                {formattedOutput || (isAr ? '—' : '—')}
              </pre>
            </section>
          </div>
        </Workspace.Pane>

        <Workspace.Pane id="panel">
          <div className="space-y-4">
            <div className="rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow mb-2 text-muted">
                {isAr ? 'قالب التخريج' : 'Citation format'}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['whatsapp', isAr ? 'واتساب' : 'WhatsApp'],
                    ['markdown', 'Markdown'],
                    ['academic', isAr ? 'أكاديمي' : 'Academic'],
                    ['article', isAr ? 'مقال' : 'Article'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFormat(key)}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      format === key
                        ? 'border-accent bg-accent text-paper'
                        : 'border-line bg-paper/60 text-muted hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <p className="eyebrow mb-2 mt-4 text-muted">
                {isAr ? 'أرقام الآيات' : 'Verse digits'}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['arab', '١٢٣'],
                    ['latn', '123'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDigits(key)}
                    className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      digits === key
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line bg-paper/60 text-muted'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow mb-2 text-muted">
                {isAr ? 'إضافة سورة محددة للفحص' : 'Load specific surah'}
              </p>
              <div className="flex gap-2">
                <select
                  value={extraSurahId}
                  onChange={(e) => setExtraSurahId(Number(e.target.value))}
                  className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-2.5 py-2 text-xs text-ink"
                >
                  {SURAHS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id}. {isAr ? s.nameAr : s.nameEn}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void loadSingleSurah(extraSurahId)}
                  className="cursor-pointer rounded-xl border border-accent/40 bg-accent-soft px-3 py-2 text-xs font-semibold text-accent"
                >
                  {isAr ? 'حمّل' : 'Load'}
                </button>
              </div>
              <p className="mt-3 text-[11px] leading-5 text-muted">
                {isAr
                  ? 'المطابقة تتم على فهرس مطبّع، ويُستبدل النص دائماً من مصحف تنزيل العثماني حرفياً دون أي تعديل آلي. يُرجى مراجعة الآيات الجزئية قبل النشر.'
                  : 'Fuzzy matching runs on a normalized index and maps back to immutable Tanzil Uthmani strings (CC BY 3.0). Review partial verses before publishing.'}
              </p>
            </div>
          </div>
        </Workspace.Pane>
      </Workspace>
    </div>
  )
}
