import { useMemo, useState } from 'react'
import { useI18n } from '@/i18n'
import { Workspace } from '@/components/ui'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import { copyTextSafe } from '@/lib/url-hash'
import {
  buildCongregationSummary,
  createDefaultKhutbah,
  estimateKhutbahDuration,
  formatMmSs,
  KHUTBAH_TEMPLATES,
  type KhutbahBlockKind,
  type KhutbahSection,
  type KhutbahState,
} from './engine'

export default function KhutbahStudioTry() {
  const { locale } = useI18n()
  const isAr = locale === 'ar'

  const [state, setState] = useState<KhutbahState>(() => createDefaultKhutbah(locale))
  const [pulpitMode, setPulpitMode] = useState(false)
  const [pulpitFontPx, setPulpitFontPx] = useState(24)
  const [msg, setMsg] = useState<string | null>(null)

  const timing = useMemo(() => estimateKhutbahDuration(state), [state])
  const timingMap = useMemo(
    () => new Map(timing.sectionTimings.map((t) => [t.id, t])),
    [timing.sectionTimings],
  )

  const flash = (text: string) => {
    setMsg(text)
    window.setTimeout(() => setMsg(null), 2200)
  }

  const updateSection = (id: string, patch: Partial<KhutbahSection>) => {
    setState((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }))
  }

  const addSection = (part: 'first' | 'second', kind: KhutbahBlockKind) => {
    const id = `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const defaults: Record<KhutbahBlockKind, { title: string; body: string }> = {
      prose: {
        title: isAr ? 'فقرة جديدة' : 'New section',
        body: '',
      },
      quran: {
        title: isAr ? 'شاهد قرآني' : 'Quranic verse',
        body: '﴿...﴾',
      },
      dua: {
        title: isAr ? 'دعاء جامع' : 'Closing supplication',
        body: KHUTBAH_TEMPLATES.closingDua,
      },
      pause: {
        title: isAr ? 'وقفة / تنفس' : 'Breath / Pause',
        body: '',
      },
    }
    setState((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        {
          id,
          part,
          kind,
          title: defaults[kind].title,
          body: defaults[kind].body,
        },
      ],
    }))
  }

  const removeSection = (id: string) => {
    setState((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== id),
    }))
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ToolAppBar>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPulpitMode((v) => !v)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold ${
              pulpitMode
                ? 'bg-accent text-paper'
                : 'border border-accent/40 bg-accent-soft/70 text-accent'
            }`}
          >
            {pulpitMode
              ? isAr
                ? 'العودة لوضع التحرير'
                : 'Exit Pulpit Mode'
              : isAr
                ? 'وضع المنبر (خط كبير)'
                : 'Pulpit Read Mode'}
          </button>
          <button
            type="button"
            onClick={async () => {
              const ok = await copyTextSafe(buildCongregationSummary(state, locale))
              flash(ok ? (isAr ? 'تم نسخ ملخص المصلين للواتساب' : 'Congregation summary copied') : 'Error')
            }}
            className="cursor-pointer rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink"
          >
            {isAr ? 'ملخص المصلين للواتساب' : 'Copy WhatsApp Summary'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink"
          >
            {isAr ? 'طباعة نسخة المنبر' : 'Print Pulpit Sheet'}
          </button>
          {msg && (
            <span className="text-xs font-semibold text-accent" role="status">
              {msg}
            </span>
          )}
        </div>
      </ToolAppBar>

      <Workspace layout={TOOL_LAYOUTS['khutbah-studio']}>
        <Workspace.Pane id="stage">
          <div className="space-y-4">
            {/* Live pacing header */}
            <section
              className={`rounded-2xl border p-4 ${
                timing.overBudget
                  ? 'border-clay bg-clay-soft/65'
                  : 'border-line/80 bg-surface'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-ink">{state.title}</h2>
                  <p className="text-xs text-muted">
                    {isAr
                      ? 'حساب مزدوج الإيقاع: خطابة فصحى + ترتيل قرآني + جلسة الاستراحة'
                      : 'Dual-cadence pacing: MSA oratory + Quran tartil + sitting pause'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span
                    className={`font-mono-ui rounded-full px-3 py-1 ${
                      timing.overBudget
                        ? 'bg-clay text-paper'
                        : 'bg-accent text-paper'
                    }`}
                  >
                    {formatMmSs(timing.totalSeconds)} / {state.targetMinutes}:00
                  </span>
                  <span className="rounded-full border border-line bg-paper px-2.5 py-1 text-muted">
                    {timing.totalWords} {isAr ? 'كلمة' : 'words'}
                  </span>
                </div>
              </div>
              {timing.overBudget && (
                <p className="mt-2 text-xs font-semibold text-clay-deep">
                  {isAr
                    ? 'الخطبة أطول من الزمن المستهدف — يُنصح باختصار بعض الفقرات مراعاةً للسنة في قصر الخطبة.'
                    : 'Draft exceeds your target duration — consider trimming a section to keep the khutbah concise.'}
                </p>
              )}
            </section>

            {/* Pulpit Read View vs. Structured Editor */}
            {pulpitMode ? (
              <article className="space-y-6 rounded-2xl border border-line bg-paper p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <span className="eyebrow text-accent">
                    {isAr ? 'وضع القراءة على المنبر' : 'Pulpit Reading View'}
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setPulpitFontPx((p) => Math.max(18, p - 2))}
                      className="cursor-pointer rounded-lg border border-line px-2 py-0.5"
                    >
                      A-
                    </button>
                    <span className="font-mono-ui text-muted">{pulpitFontPx}px</span>
                    <button
                      type="button"
                      onClick={() => setPulpitFontPx((p) => Math.min(36, p + 2))}
                      className="cursor-pointer rounded-lg border border-line px-2 py-0.5"
                    >
                      A+
                    </button>
                  </div>
                </div>
                {state.sections.map((sec, idx) => {
                  const prev = state.sections[idx - 1]
                  const showDivider = prev && prev.part === 'first' && sec.part === 'second'
                  return (
                    <div key={sec.id} className="space-y-2">
                      {showDivider && (
                        <div className="my-4 rounded-xl border border-accent/40 bg-accent-soft/60 px-4 py-2 text-center text-sm font-semibold text-accent">
                          {isAr ? '— جلسة الاستراحة بين الخطبتين —' : '— Sitting Pause Between First & Second Khutbah —'}
                        </div>
                      )}
                      <h3 className="text-sm font-semibold text-accent">{sec.title}</h3>
                      {sec.kind === 'pause' ? (
                        <p className="rounded-xl border border-dashed border-line p-3 text-center text-xs text-muted">
                          {isAr ? 'وقفة هادئة (١٢ ثانية)' : 'Quiet pause (12s)'}
                        </p>
                      ) : (
                        <p
                          style={{ fontSize: `${pulpitFontPx}px`, lineHeight: 1.95 }}
                          className={`whitespace-pre-wrap text-ink ${
                            sec.kind === 'quran' ? 'font-quran text-accent-strong' : 'font-serif'
                          }`}
                        >
                          {sec.body}
                        </p>
                      )}
                    </div>
                  )
                })}
              </article>
            ) : (
              <div className="space-y-3">
                {state.sections.map((sec) => {
                  const secTime = timingMap.get(sec.id)
                  return (
                    <section
                      key={sec.id}
                      className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                            {sec.part === 'first'
                              ? isAr
                                ? 'الخطبة الأولى'
                                : '1st Khutbah'
                              : isAr
                                ? 'الخطبة الثانية'
                                : '2nd Khutbah'}
                          </span>
                          <span className="rounded-full border border-line bg-paper px-2 py-0.5 text-[11px] text-muted">
                            {sec.kind}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono-ui text-muted">
                            {formatMmSs(secTime?.seconds ?? 0)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeSection(sec.id)}
                            className="cursor-pointer rounded-lg border border-line px-2 py-0.5 text-[11px] text-muted hover:text-ink"
                          >
                            {isAr ? 'حذف' : 'Remove'}
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={sec.title}
                        onChange={(e) => updateSection(sec.id, { title: e.target.value })}
                        className="w-full rounded-xl border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-ink"
                      />

                      {sec.kind !== 'pause' && (
                        <>
                          <textarea
                            rows={sec.kind === 'quran' ? 2 : 4}
                            value={sec.body}
                            onChange={(e) => updateSection(sec.id, { body: e.target.value })}
                            className={`w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm leading-relaxed text-ink ${
                              sec.kind === 'quran' ? 'font-quran' : ''
                            }`}
                          />
                          <input
                            type="text"
                            value={sec.takeaway ?? ''}
                            onChange={(e) => updateSection(sec.id, { takeaway: e.target.value })}
                            placeholder={
                              isAr
                                ? 'فائدة عملية مختصرة لملخص المصلين (اختياري)...'
                                : 'Optional practical takeaway for WhatsApp summary...'
                            }
                            className="w-full rounded-xl border border-line/70 bg-paper/70 px-3 py-1.5 text-xs text-muted"
                          />
                        </>
                      )}
                    </section>
                  )
                })}
              </div>
            )}
          </div>
        </Workspace.Pane>

        <Workspace.Pane id="panel">
          <div className="space-y-4">
            {/* Title & Tempo */}
            <div className="space-y-3 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'إعدادات الخطبة والإيقاع' : 'Khutbah & Tempo'}</p>
              <label className="block space-y-1 text-xs">
                <span className="text-muted">{isAr ? 'عنوان الخطبة' : 'Khutbah title'}</span>
                <input
                  type="text"
                  value={state.title}
                  onChange={(e) => setState((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
                />
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'المدة (د)' : 'Target (m)'}</span>
                  <input
                    type="number"
                    min={5}
                    max={45}
                    value={state.targetMinutes}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        targetMinutes: Math.max(5, Number(e.target.value) || 15),
                      }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'الخطابة' : 'Prose WPM'}</span>
                  <input
                    type="number"
                    min={80}
                    max={180}
                    value={state.proseWpm}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, proseWpm: Number(e.target.value) || 118 }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'الترتيل' : 'Quran WPM'}</span>
                  <input
                    type="number"
                    min={45}
                    max={120}
                    value={state.quranWpm}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, quranWpm: Number(e.target.value) || 68 }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2 py-1.5 text-xs text-ink"
                  />
                </label>
              </div>
            </div>

            {/* Quick Insert Blocks */}
            <div className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'إضافة فقرة' : 'Insert block'}</p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => addSection('first', 'prose')}
                  className="cursor-pointer rounded-xl border border-line bg-paper px-2.5 py-2 text-xs font-medium text-ink hover:border-accent"
                >
                  {isAr ? '+ فقرة (الأولى)' : '+ Prose (1st)'}
                </button>
                <button
                  type="button"
                  onClick={() => addSection('first', 'quran')}
                  className="cursor-pointer rounded-xl border border-line bg-paper px-2.5 py-2 text-xs font-medium text-ink hover:border-accent"
                >
                  {isAr ? '+ شاهد قرآني' : '+ Quran Verse'}
                </button>
                <button
                  type="button"
                  onClick={() => addSection('second', 'prose')}
                  className="cursor-pointer rounded-xl border border-line bg-paper px-2.5 py-2 text-xs font-medium text-ink hover:border-accent"
                >
                  {isAr ? '+ فقرة (الثانية)' : '+ Prose (2nd)'}
                </button>
                <button
                  type="button"
                  onClick={() => addSection('second', 'dua')}
                  className="cursor-pointer rounded-xl border border-line bg-paper px-2.5 py-2 text-xs font-medium text-ink hover:border-accent"
                >
                  {isAr ? '+ الدعاء الجامع' : '+ Closing Dua'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setState((prev) => ({
                    ...prev,
                    sections: [
                      {
                        id: `hajah-${Date.now()}`,
                        part: 'first',
                        kind: 'prose',
                        title: isAr ? 'خطبة الحاجة' : 'Khutbat al-Hajah',
                        body: KHUTBAH_TEMPLATES.khutbatAlHajah,
                      },
                      ...prev.sections,
                    ],
                  }))
                }}
                className="w-full cursor-pointer rounded-xl border border-accent/35 bg-accent-soft/60 py-2 text-xs font-semibold text-accent"
              >
                {isAr ? 'إدراج خطبة الحاجة في البداية' : 'Insert Khutbat al-Hajah at top'}
              </button>
            </div>
          </div>
        </Workspace.Pane>
      </Workspace>
    </div>
  )
}
