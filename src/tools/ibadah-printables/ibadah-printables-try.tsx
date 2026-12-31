import { useState } from 'react'
import { useI18n } from '@/i18n'
import { Workspace } from '@/components/ui'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import {
  getStepsForTopic,
  RAKAT_MATRIX,
  type IbadahStep,
  type PrintableTopic,
  type PrintLayoutMode,
} from './engine'

/** Strictly aniconic minimalist geometric SVG icons (zero faces / zero human figures) */
function AniconicIcon({ kind, mono }: { kind: IbadahStep['iconKey']; mono: boolean }) {
  const stroke = mono ? '#111111' : '#145341'
  const accent = mono ? '#444444' : '#C98A4B'
  return (
    <svg viewBox="0 0 48 48" className="h-11 w-11 shrink-0" aria-hidden="true">
      <rect
        x="3"
        y="3"
        width="42"
        height="42"
        rx="10"
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        opacity="0.25"
      />
      {kind.startsWith('water') ? (
        <>
          <path
            d="M24 11 C24 11 15 22 15 28 a9 9 0 0 0 18 0 C33 22 24 11 24 11 Z"
            fill="none"
            stroke={stroke}
            strokeWidth="2.2"
          />
          <circle cx="24" cy="29" r="3" fill={accent} />
        </>
      ) : kind === 'niyyah' ? (
        <polygon
          points="24,10 28,20 38,24 28,28 24,38 20,28 10,24 20,20"
          fill="none"
          stroke={stroke}
          strokeWidth="2.2"
        />
      ) : kind === 'qibla' || kind === 'takbir' ? (
        <>
          <path d="M14 35 V20 L24 12 L34 20 V35 Z" fill="none" stroke={stroke} strokeWidth="2.2" />
          <circle cx="24" cy="24" r="3" fill={accent} />
        </>
      ) : kind === 'ruku' ? (
        <path d="M14 34 H28 V18 H34" fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
      ) : kind === 'sujud' ? (
        <>
          <line x1="11" y1="34" x2="37" y2="34" stroke={stroke} strokeWidth="2.2" />
          <path d="M15 34 Q24 16 33 34" fill="none" stroke={accent} strokeWidth="2.4" />
        </>
      ) : (
        <>
          <rect x="13" y="15" width="22" height="18" rx="4" fill="none" stroke={stroke} strokeWidth="2.2" />
          <line x1="18" y1="24" x2="30" y2="24" stroke={accent} strokeWidth="2.2" />
        </>
      )}
    </svg>
  )
}

export default function IbadahPrintablesTry() {
  const { locale } = useI18n()
  const isAr = locale === 'ar'

  const [topic, setTopic] = useState<PrintableTopic>('wudu')
  const [layoutMode, setLayoutMode] = useState<PrintLayoutMode>('a3-poster')
  const [showArabic, setShowArabic] = useState(true)
  const [showEnglish, setShowEnglish] = useState(true)
  const [showTranslit, setShowTranslit] = useState(true)
  const [inkSaver, setInkSaver] = useState(false)

  const steps = getStepsForTopic(topic)

  const gridClass =
    layoutMode === 'a3-poster'
      ? 'grid-cols-1 @md:grid-cols-2 @lg:grid-cols-3'
      : layoutMode === 'a5-flashcards'
        ? 'grid-cols-1 @md:grid-cols-2'
        : 'grid-cols-2'

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ToolAppBar>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-paper hover:bg-accent-strong"
          >
            {isAr ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}
          </button>
          <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
            {isAr
              ? 'رموز هندسية غير تصويرية (بلا وجوه)'
              : 'Aniconic geometric icons (zero faces)'}
          </span>
        </div>
      </ToolAppBar>

      <Workspace layout={TOOL_LAYOUTS['ibadah-printables']}>
        <Workspace.Pane id="stage">
          <div
            className={`space-y-4 rounded-2xl border p-5 ${
              inkSaver
                ? 'border-ink bg-white text-black grayscale'
                : 'border-line bg-paper text-ink'
            }`}
          >
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <h2 className="font-display text-lg font-bold">
                  {topic === 'wudu'
                    ? isAr
                      ? 'دليل الوضوء المصوّر (الفرض والسنة)'
                      : 'Step-by-Step Wudu Guide (Fard & Sunnah)'
                    : isAr
                      ? 'دليل الصلاة وعدد الركعات'
                      : 'Step-by-Step Salah & Rakat Guide'}
                </h2>
                <p className="text-xs text-muted">
                  {layoutMode === 'a3-poster'
                    ? isAr
                      ? 'قالب ملصق حائط A3'
                      : 'A3 Wall Poster Layout'
                    : layoutMode === 'a5-flashcards'
                      ? isAr
                        ? 'قالب بطاقات تعليمية A5'
                        : 'A5 Flashcards Layout'
                      : isAr
                        ? 'قالب لعبة الترتيب للقص A4 (4 بطاقات/صفحة)'
                        : 'A4 4-Up Cut-Out Sequence Game'}
                </p>
              </div>
            </header>

            <section className={`grid gap-3 ${gridClass}`}>
              {steps.map((s) => (
                <article
                  key={s.stepNumber}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                    layoutMode === 'a4-cutout'
                      ? 'border-dashed border-ink/50'
                      : 'border-line bg-surface'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <AniconicIcon kind={s.iconKey} mono={inkSaver} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-mono-ui text-xs font-bold text-accent">
                          #{s.stepNumber}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            s.ruling === 'fard' || s.ruling === 'rukn'
                              ? 'bg-accent text-paper'
                              : 'border border-line bg-paper text-muted'
                          }`}
                        >
                          {s.ruling === 'fard'
                            ? isAr
                              ? 'فرض'
                              : 'Fard'
                            : s.ruling === 'rukn'
                              ? isAr
                                ? 'ركن'
                                : 'Pillar'
                              : isAr
                                ? 'سنة'
                                : 'Sunnah'}
                        </span>
                      </div>
                      <h3 className="mt-1 text-xs font-bold text-ink">
                        {isAr ? s.titleAr : s.titleEn}
                      </h3>
                      <p className="text-[11px] text-muted">
                        {isAr ? s.rulingNoteAr : s.rulingNoteEn}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1 border-t border-line/60 pt-2.5">
                    {showArabic && (
                      <p dir="rtl" className="font-quran text-sm leading-relaxed text-ink">
                        {s.arabicPhrase}
                      </p>
                    )}
                    {showTranslit && (
                      <p className="font-mono-ui text-[11px] text-accent">{s.transliteration}</p>
                    )}
                    {showEnglish && (
                      <p className="text-[11px] text-muted">{s.englishMeaning}</p>
                    )}
                  </div>
                </article>
              ))}
            </section>

            {/* Salah 5-Prayer Rakat Matrix */}
            {topic === 'salah' ? (
              <section className="overflow-x-auto rounded-xl border border-line bg-surface">
                <table className="w-full text-center text-xs">
                  <thead className="border-b border-line bg-paper/70 text-muted">
                    <tr>
                      <th className="px-3 py-2 text-start">{isAr ? 'الصلاة' : 'Prayer'}</th>
                      <th className="px-3 py-2">{isAr ? 'السنة القبلية' : 'Sunnah Before'}</th>
                      <th className="px-3 py-2">{isAr ? 'الفرض' : 'Fard'}</th>
                      <th className="px-3 py-2">{isAr ? 'السنة البعدية' : 'Sunnah After'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {RAKAT_MATRIX.map((r) => (
                      <tr key={r.prayerEn}>
                        <td className="px-3 py-2 text-start font-semibold text-ink">
                          {isAr ? r.prayerAr : r.prayerEn}
                        </td>
                        <td className="font-mono-ui px-3 py-2 text-muted">{r.sunnahBefore || '—'}</td>
                        <td className="font-mono-ui px-3 py-2 font-bold text-accent">{r.fard}</td>
                        <td className="font-mono-ui px-3 py-2 text-muted">{r.sunnahAfter || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            ) : (
              <p className="text-[11px] text-muted">
                {isAr
                  ? 'ملاحظة فقهية مختصرة: فروض الوضوء الأربعة ثابتة بنص آية المائدة (٦)، وفي بعض نواقض الوضوء (كأكل لحم الإبل أو مسّ المرأة أو خروج الدم) خلاف معتبر بين المذاهب الأربعة يُراعى فيه تعليم الطفل حسب مذهب الأسرة.'
                  : 'Compact Fiqh footnote: The 4 Fard limbs are established in Quran 5:6; minor differences on secondary Wudu nullifiers exist across the four schools.'}
              </p>
            )}
          </div>
        </Workspace.Pane>

        <Workspace.Pane id="panel">
          <div className="space-y-4">
            <div className="space-y-2 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'الموضوع' : 'Topic'}</p>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['wudu', isAr ? 'الوضوء' : 'Wudu'],
                    ['salah', isAr ? 'الصلاة والركعات' : 'Salah & Rakat'],
                  ] as Array<[PrintableTopic, string]>
                ).map(([t, label]) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTopic(t)}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold ${
                      topic === t
                        ? 'border-accent bg-accent text-paper'
                        : 'border-line bg-paper text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'قالب الطباعة' : 'Print Layout'}</p>
              {(
                [
                  ['a3-poster', isAr ? 'ملصق حائط A3' : 'A3 Wall Poster'],
                  ['a5-flashcards', isAr ? 'بطاقات تعليمية A5' : 'A5 Flashcards'],
                  ['a4-cutout', isAr ? 'لعبة قص وترتيب A4' : 'A4 Cut-Out Game'],
                ] as Array<[PrintLayoutMode, string]>
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLayoutMode(m)}
                  className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-start text-xs font-semibold ${
                    layoutMode === m
                      ? 'border-accent bg-accent text-paper'
                      : 'border-line bg-paper text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="space-y-2 rounded-2xl border border-line/80 bg-surface p-4 text-xs">
              <p className="eyebrow text-muted">{isAr ? 'خيارات النصوص والحبر' : 'Language & Ink Options'}</p>
              <label className="flex items-center gap-2 text-ink">
                <input
                  type="checkbox"
                  checked={showArabic}
                  onChange={(e) => setShowArabic(e.target.checked)}
                />
                {isAr ? 'النص العربي بالتشكيل' : 'Arabic with Tashkeel'}
              </label>
              <label className="flex items-center gap-2 text-ink">
                <input
                  type="checkbox"
                  checked={showTranslit}
                  onChange={(e) => setShowTranslit(e.target.checked)}
                />
                {isAr ? 'النطق الصوتي (Transliteration)' : 'Phonetic Transliteration'}
              </label>
              <label className="flex items-center gap-2 text-ink">
                <input
                  type="checkbox"
                  checked={showEnglish}
                  onChange={(e) => setShowEnglish(e.target.checked)}
                />
                {isAr ? 'الترجمة الإنجليزية' : 'English Meaning'}
              </label>
              <label className="flex items-center gap-2 text-ink">
                <input
                  type="checkbox"
                  checked={inkSaver}
                  onChange={(e) => setInkSaver(e.target.checked)}
                />
                {isAr ? 'وضع توفير الحبر (أبيض وأسود)' : 'Ink-Saver Black & White'}
              </label>
            </div>
          </div>
        </Workspace.Pane>
      </Workspace>
    </div>
  )
}
