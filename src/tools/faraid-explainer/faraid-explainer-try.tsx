import { useMemo, useState, type ReactNode } from 'react'
import { useI18n } from '@/i18n'
import { Workspace } from '@/components/ui'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import {
  calculateFaraid,
  createDefaultFaraid,
  formatFraction,
  type FaraidInput,
} from './engine'

const BAR_COLORS = ['#145341', '#2B7A63', '#C98A4B', '#547AA5', '#8C6BB1', '#9E5A5A']

export default function FaraidExplainerTry() {
  const { locale } = useI18n()
  const isAr = locale === 'ar'

  const [input, setInput] = useState<FaraidInput>(() => createDefaultFaraid())
  const result = useMemo(() => calculateFaraid(input), [input])

  const loadPreset = (preset: 'minbariyyah' | 'umariyyatan' | 'hajb-nuqsan') => {
    const base = createDefaultFaraid()
    if (preset === 'minbariyyah') {
      setInput({
        ...base,
        netEstate: 270000,
        spouseCount: 1,
        sons: 0,
        daughters: 2,
        father: true,
        mother: true,
      })
    } else if (preset === 'umariyyatan') {
      setInput({
        ...base,
        netEstate: 120000,
        spouseCount: 1,
        sons: 0,
        daughters: 0,
        father: true,
        mother: true,
      })
    } else {
      setInput({
        ...base,
        netEstate: 60000,
        spouseCount: 0,
        sons: 0,
        daughters: 0,
        father: true,
        mother: true,
        fullBrothers: 2,
      })
    }
  }

  const activeRows = result.rows.filter((r) => r.share.num > 0n)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ToolAppBar>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadPreset('minbariyyah')}
            className="cursor-pointer rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink hover:border-accent"
          >
            {isAr ? 'مثال العول (المنبرية 24←27)' : 'Awl Preset (24→27)'}
          </button>
          <button
            type="button"
            onClick={() => loadPreset('umariyyatan')}
            className="cursor-pointer rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink hover:border-accent"
          >
            {isAr ? 'المسألة العمرية' : 'Al-Umariyyatan'}
          </button>
          <button
            type="button"
            onClick={() => loadPreset('hajb-nuqsan')}
            className="cursor-pointer rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink hover:border-accent"
          >
            {isAr ? 'حجب النقصان' : 'Hajb al-Nuqsan'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer rounded-full bg-accent px-3.5 py-1 text-xs font-semibold text-paper"
          >
            {isAr ? 'طباعة الشرح' : 'Print Breakdown'}
          </button>
        </div>
      </ToolAppBar>

      <Workspace layout={TOOL_LAYOUTS['faraid-explainer']}>
        <Workspace.Pane id="stage">
          <div className="space-y-4">
            {/* Mandatory Disclaimer */}
            <section className="rounded-2xl border border-clay/60 bg-clay-soft/50 p-3.5 text-xs text-ink">
              <p className="font-semibold text-clay-deep">
                {isAr
                  ? 'شارح تعليمي بصري — ليس فتوى شرعية ولا يغني عن صك حصر الورثة'
                  : 'Educational Visual Explainer — Not a Fatwa or Court Probate Order'}
              </p>
              <p className="mt-1 text-muted">
                {isAr
                  ? 'الحسابات تعتمد كسوراً دقيقة (BigInt) لتوضيح الفروض والحجب والعول والرد؛ القسمة الفعلية للتركة تُراجع فيها المحكمة المختصة أو أهل العلم.'
                  : 'Computations use exact rational fractions (BigInt) to illustrate Quranic shares, blocking, Awl, and Radd; always confirm actual estate distribution with a qualified scholar or probate court.'}
              </p>
            </section>

            {/* Non-computable Red Flags */}
            {result.hasRedFlags && (
              <section className="rounded-2xl border border-clay bg-clay-soft/80 p-3.5 text-xs font-semibold text-clay-deep">
                {isAr
                  ? 'تنبيه مهم: وجود حمل (جنين) أو مفقود أو مانع إرث يتطلب وقف القسمة النهائية والرجوع للقضاء الشرعي لتقدير الموقوف.'
                  : 'Critical Case Flag: An unborn child, missing heir, or legal impediment requires formal judicial review before finalizing distribution.'}
              </section>
            )}

            {/* 4-Stage Summary & Visual SVG Waterfall */}
            <section className="space-y-3 rounded-2xl border border-line/80 bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="eyebrow text-accent">
                    {isAr ? 'شريط التوزيع البصري (المسألة الحسابية)' : 'Visual Share Waterfall'}
                  </p>
                  <p className="text-xs text-muted">
                    {isAr
                      ? `أصل المسألة: ${result.baseDenominator} → النهائي: ${result.finalDenominator}`
                      : `Base Denominator: ${result.baseDenominator} → Final: ${result.finalDenominator}`}
                  </p>
                </div>
                <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
                  {result.adjustment === 'awl'
                    ? isAr
                      ? 'عول (Awl)'
                      : 'Awl (Proportional Reduction)'
                    : result.adjustment === 'radd'
                      ? isAr
                        ? 'ردّ (Radd)'
                        : 'Radd (Surplus Return)'
                      : result.adjustment === 'umariyyatan'
                        ? isAr
                          ? 'المسألة العمرية'
                          : 'Al-Umariyyatan'
                        : isAr
                          ? 'قسمة تامة (100%)'
                          : 'Exact Division (100%)'}
                </span>
              </div>

              {/* Stacked SVG Bar */}
              <svg
                viewBox="0 0 600 38"
                className="h-10 w-full overflow-hidden rounded-xl border border-line"
                role="img"
                aria-label={isAr ? 'رسم بياني لأنصبة الورثة' : 'Inheritance share waterfall chart'}
              >
                {activeRows.reduce<{ x: number; nodes: ReactNode[] }>(
                  (acc, row, idx) => {
                    const w = Math.max(0, (row.percent / 100) * 600)
                    const color = BAR_COLORS[idx % BAR_COLORS.length]!
                    acc.nodes.push(
                      <g key={row.id}>
                        <rect x={acc.x} y={0} width={w} height={38} fill={color} />
                        {w > 52 && (
                          <text
                            x={acc.x + w / 2}
                            y={23}
                            textAnchor="middle"
                            fill="#FAF7F0"
                            fontSize="11"
                            fontWeight="600"
                          >
                            {formatFraction(row.share)}
                          </text>
                        )}
                      </g>,
                    )
                    acc.x += w
                    return acc
                  },
                  { x: 0, nodes: [] },
                ).nodes}
              </svg>

              {(isAr ? result.notesAr : result.notesEn).map((note) => (
                <p key={note} className="text-xs font-medium text-accent-strong">
                  • {note}
                </p>
              ))}
            </section>

            {/* Heir Proof Cards */}
            <section className="grid grid-cols-1 gap-3 @md:grid-cols-2">
              {result.rows.map((row) => (
                <article
                  key={row.id}
                  className={`rounded-2xl border p-4 ${
                    row.category === 'blocked'
                      ? 'border-line/60 bg-paper/60 opacity-75'
                      : 'border-line/80 bg-surface'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-semibold text-ink">
                        {isAr ? row.labelAr : row.labelEn}
                      </h3>
                      <span className="text-[11px] font-medium text-accent">{row.proofRef}</span>
                    </div>
                    <div className="text-end">
                      <p className="font-mono-ui text-base font-bold text-ink">
                        {formatFraction(row.share)}{' '}
                        <span className="text-xs font-normal text-muted">({row.percent}%)</span>
                      </p>
                      <p className="font-mono-ui text-xs font-semibold text-accent">
                        {row.amount.toLocaleString()} {input.currency}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    {isAr ? row.reasonAr : row.reasonEn}
                  </p>
                  {row.count > 1 && row.share.num > 0n && (
                    <p className="mt-1.5 text-[11px] font-medium text-ink">
                      {isAr
                        ? `نصيب الفرد الواحد: ${formatFraction(row.perPerson)} (${row.perPersonAmount.toLocaleString()} ${input.currency})`
                        : `Per person: ${formatFraction(row.perPerson)} (${row.perPersonAmount.toLocaleString()} ${input.currency})`}
                    </p>
                  )}
                </article>
              ))}
            </section>
          </div>
        </Workspace.Pane>

        <Workspace.Pane id="panel">
          <div className="space-y-4">
            <div className="space-y-3 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'التركة والمورّث' : 'Estate & Deceased'}</p>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'صافي التركة' : 'Net Estate'}</span>
                  <input
                    type="number"
                    min={0}
                    value={input.netEstate}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, netEstate: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'جنس المتوفى' : 'Deceased'}</span>
                  <select
                    value={input.deceasedGender}
                    onChange={(e) =>
                      setInput((p) => ({
                        ...p,
                        deceasedGender: e.target.value as 'male' | 'female',
                        spouseCount: Math.min(p.spouseCount, e.target.value === 'female' ? 1 : 4),
                      }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  >
                    <option value="male">{isAr ? 'رجل' : 'Male'}</option>
                    <option value="female">{isAr ? 'امرأة' : 'Female'}</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'الورثة الأحياء' : 'Surviving Heirs'}</p>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">
                    {input.deceasedGender === 'male'
                      ? isAr
                        ? 'الزوجات (0–4)'
                        : 'Wives (0–4)'
                      : isAr
                        ? 'الزوج (0–1)'
                        : 'Husband (0–1)'}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={input.deceasedGender === 'male' ? 4 : 1}
                    value={input.spouseCount}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, spouseCount: Math.max(0, Number(e.target.value) || 0) }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'الأبناء (ذكور)' : 'Sons'}</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={input.sons}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, sons: Math.max(0, Number(e.target.value) || 0) }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'البنات' : 'Daughters'}</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={input.daughters}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, daughters: Math.max(0, Number(e.target.value) || 0) }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'الإخوة الأشقاء' : 'Full Brothers'}</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={input.fullBrothers}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, fullBrothers: Math.max(0, Number(e.target.value) || 0) }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'الأخوات الشقيقات' : 'Full Sisters'}</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={input.fullSisters}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, fullSisters: Math.max(0, Number(e.target.value) || 0) }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'مسألة الجد والإخوة' : 'Grandfather Rule'}</span>
                  <select
                    value={input.grandfatherSchool}
                    onChange={(e) =>
                      setInput((p) => ({
                        ...p,
                        grandfatherSchool: e.target.value as 'hanafi' | 'majority',
                      }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2 py-1.5 text-xs text-ink"
                  >
                    <option value="majority">{isAr ? 'الجمهور (يقاسم)' : 'Majority (shares)'}</option>
                    <option value="hanafi">{isAr ? 'الحنفية (يحجبهم)' : 'Hanafi (blocks)'}</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap gap-3 pt-1 text-xs">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={input.father}
                    onChange={(e) => setInput((p) => ({ ...p, father: e.target.checked }))}
                  />
                  {isAr ? 'الأب' : 'Father'}
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={input.mother}
                    onChange={(e) => setInput((p) => ({ ...p, mother: e.target.checked }))}
                  />
                  {isAr ? 'الأم' : 'Mother'}
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={input.paternalGrandfather}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, paternalGrandfather: e.target.checked }))
                    }
                  />
                  {isAr ? 'الجد (أب الأب)' : 'Grandfather'}
                </label>
              </div>
            </div>

            {/* Special flags */}
            <div className="space-y-1.5 rounded-2xl border border-line/80 bg-surface p-4 text-xs">
              <p className="eyebrow text-muted">{isAr ? 'حالات تستدعي القضاء' : 'Judicial Edge Flags'}</p>
              <label className="flex items-center gap-2 text-muted">
                <input
                  type="checkbox"
                  checked={input.hasUnbornChild}
                  onChange={(e) => setInput((p) => ({ ...p, hasUnbornChild: e.target.checked }))}
                />
                {isAr ? 'يوجد حمل (جنين)' : 'Unborn child present'}
              </label>
              <label className="flex items-center gap-2 text-muted">
                <input
                  type="checkbox"
                  checked={input.hasMissingHeir}
                  onChange={(e) => setInput((p) => ({ ...p, hasMissingHeir: e.target.checked }))}
                />
                {isAr ? 'يوجد وارث مفقود' : 'Missing heir'}
              </label>
              <label className="flex items-center gap-2 text-muted">
                <input
                  type="checkbox"
                  checked={input.hasImpediment}
                  onChange={(e) => setInput((p) => ({ ...p, hasImpediment: e.target.checked }))}
                />
                {isAr ? 'وجود مانع إرث' : 'Inheritance impediment'}
              </label>
            </div>
          </div>
        </Workspace.Pane>
      </Workspace>
    </div>
  )
}
