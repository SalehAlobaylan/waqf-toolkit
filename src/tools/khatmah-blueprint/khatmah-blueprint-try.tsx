import { useMemo, useState } from 'react'
import { useI18n } from '@/i18n'
import { Workspace } from '@/components/ui'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import { buildIcsCalendar, downloadTextFile } from '@/lib/ics'
import {
  buildKhatmahBlueprint,
  khatmahToIcsEvents,
  TOTAL_MADANI_PAGES,
  type KhatmahBlueprintInput,
  type RebalanceMode,
  type WeekendPattern,
} from './engine'

const WEEKDAYS_AR = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function KhatmahBlueprintTry() {
  const { locale } = useI18n()
  const isAr = locale === 'ar'
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), [])

  const [input, setInput] = useState<KhatmahBlueprintInput>({
    startDateIso: todayIso,
    targetDays: 29,
    weekendPattern: 'fri-sat',
    weekendWeight: 1.5,
    completedPages: 0,
    elapsedDays: 0,
    rebalanceMode: 'gentle-spread',
    splitAcrossPrayers: true,
  })
  const [msg, setMsg] = useState<string | null>(null)

  const plan = useMemo(() => buildKhatmahBlueprint(input), [input])

  const handleExportIcs = () => {
    const events = khatmahToIcsEvents(plan, locale)
    const ics = buildIcsCalendar(
      isAr ? 'خطة الختمة الذكية (٦٠٤ صفحة)' : 'Smart Khatmah Blueprint (604p)',
      events,
    )
    downloadTextFile('khatmah-blueprint.ics', ics, 'text/calendar;charset=utf-8')
    setMsg(isAr ? 'تم تنزيل جدول الختمة للتقويم (.ics)' : 'Khatmah calendar (.ics) downloaded')
    window.setTimeout(() => setMsg(null), 2200)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ToolAppBar>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportIcs}
            className="cursor-pointer rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-paper hover:bg-accent-strong"
          >
            {isAr ? 'تصدير للتقويم (.ics)' : 'Export Calendar (.ics)'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer rounded-full border border-accent/40 bg-accent-soft/70 px-3.5 py-1.5 text-xs font-semibold text-accent"
          >
            {isAr ? 'طباعة بطاقة الجيب A5' : 'Print A5 Pocket Card'}
          </button>
          <button
            type="button"
            onClick={() =>
              setInput((p) => ({ ...p, targetDays: 29, completedPages: 0, elapsedDays: 0 }))
            }
            className="cursor-pointer rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-muted hover:text-ink"
          >
            {isAr ? 'قالب رمضان ٢٩ يوماً' : '29-Day Ramadan Preset'}
          </button>
          {msg && (
            <span className="text-xs font-semibold text-accent" role="status">
              {msg}
            </span>
          )}
        </div>
      </ToolAppBar>

      <Workspace layout={TOOL_LAYOUTS['khatmah-blueprint']}>
        <Workspace.Pane id="stage">
          <div className="space-y-4">
            {/* Summary strip */}
            <section className="grid grid-cols-2 gap-2.5 @md:grid-cols-4">
              <div className="rounded-2xl border border-line/80 bg-surface p-3.5 text-center">
                <p className="text-[11px] text-muted">{isAr ? 'المتبقي من المصحف' : 'Remaining'}</p>
                <p className="font-mono-ui mt-1 text-base font-bold text-ink">
                  {plan.remainingPages} / {TOTAL_MADANI_PAGES}
                </p>
              </div>
              <div className="rounded-2xl border border-line/80 bg-surface p-3.5 text-center">
                <p className="text-[11px] text-muted">{isAr ? 'الأيام المتبقية' : 'Active Days'}</p>
                <p className="font-mono-ui mt-1 text-base font-bold text-accent">
                  {plan.effectiveDays}
                </p>
              </div>
              <div className="rounded-2xl border border-line/80 bg-surface p-3.5 text-center">
                <p className="text-[11px] text-muted">{isAr ? 'متوسط اليوم' : 'Avg / Day'}</p>
                <p className="font-mono-ui mt-1 text-base font-bold text-ink">
                  {plan.avgPagesPerDay} {isAr ? 'ص' : 'p'}
                </p>
              </div>
              <div className="rounded-2xl border border-line/80 bg-surface p-3.5 text-center">
                <p className="text-[11px] text-muted">{isAr ? 'تاريخ الختم' : 'Finish Date'}</p>
                <p className="font-mono-ui mt-1 text-sm font-bold text-accent">
                  {plan.finishDateIso}
                </p>
              </div>
            </section>

            {/* Madani Mushaf exact boundaries table */}
            <section className="overflow-x-auto rounded-2xl border border-line/80 bg-surface">
              <table className="w-full text-start text-xs">
                <thead className="border-b border-line bg-paper/70 text-muted">
                  <tr>
                    <th className="px-3 py-2.5">{isAr ? 'اليوم' : 'Day'}</th>
                    <th className="px-3 py-2.5">{isAr ? 'الصفحات (مصحف المدينة)' : 'Madani Pages'}</th>
                    <th className="px-3 py-2.5">{isAr ? 'العدد' : 'Count'}</th>
                    <th className="px-3 py-2.5">{isAr ? 'الجزء' : 'Juz'}</th>
                    {input.splitAcrossPrayers && (
                      <th className="px-3 py-2.5">{isAr ? 'لكل صلاة' : 'Per Prayer'}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {plan.days.map((d) => (
                    <tr
                      key={`${d.dayNumber}-${d.dateIso}`}
                      className={d.isWeekend ? 'bg-accent-soft/30' : ''}
                    >
                      <td className="px-3 py-2 font-medium text-ink">
                        <span className="font-mono-ui">#{d.dayNumber}</span> · {d.dateIso}{' '}
                        <span className="text-muted">
                          ({isAr ? WEEKDAYS_AR[d.weekday] : WEEKDAYS_EN[d.weekday]})
                        </span>
                      </td>
                      <td className="font-mono-ui px-3 py-2 font-semibold text-accent">
                        {isAr ? `ص ${d.startPage}–${d.endPage}` : `pp. ${d.startPage}–${d.endPage}`}
                      </td>
                      <td className="font-mono-ui px-3 py-2 text-ink">{d.pagesCount}</td>
                      <td className="font-mono-ui px-3 py-2 text-muted">{d.juzSpan}</td>
                      {input.splitAcrossPrayers && (
                        <td className="font-mono-ui px-3 py-2 text-muted">
                          ~{d.perPrayerPages} {isAr ? 'ص' : 'p'}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        </Workspace.Pane>

        <Workspace.Pane id="panel">
          <div className="space-y-4">
            <div className="space-y-3 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'إعدادات الخطة' : 'Blueprint Settings'}</p>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'تاريخ البداية' : 'Start Date'}</span>
                  <input
                    type="date"
                    value={input.startDateIso}
                    onChange={(e) => setInput((p) => ({ ...p, startDateIso: e.target.value }))}
                    className="w-full rounded-xl border border-line bg-paper px-2 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'عدد الأيام المستهدف' : 'Target Days'}</span>
                  <input
                    type="number"
                    min={3}
                    max={365}
                    value={input.targetDays}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, targetDays: Math.max(1, Number(e.target.value) || 30) }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'نهاية الأسبوع' : 'Weekend'}</span>
                  <select
                    value={input.weekendPattern}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, weekendPattern: e.target.value as WeekendPattern }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2 py-1.5 text-xs text-ink"
                  >
                    <option value="fri-sat">{isAr ? 'الجمعة والسبت' : 'Fri–Sat'}</option>
                    <option value="sat-sun">{isAr ? 'السبت والأحد' : 'Sat–Sun'}</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'وزن عطلة الأسبوع' : 'Weekend Weight'}</span>
                  <select
                    value={input.weekendWeight}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, weekendWeight: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2 py-1.5 text-xs text-ink"
                  >
                    <option value={1}>{isAr ? '1× (متساوٍ)' : '1× (Equal)'}</option>
                    <option value={1.5}>{isAr ? '1.5× (أكثر في العطلة)' : '1.5× (Weekend boost)'}</option>
                    <option value={2}>{isAr ? '2× (مضاعف في العطلة)' : '2× (Double weekend)'}</option>
                  </select>
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={input.splitAcrossPrayers}
                  onChange={(e) =>
                    setInput((p) => ({ ...p, splitAcrossPrayers: e.target.checked }))
                  }
                />
                {isAr ? 'إظهار تقسيم الورد على الصلوات الخمس' : 'Show per-prayer (÷5) breakdown'}
              </label>
            </div>

            {/* Zero-Guilt Rebalancer */}
            <div className="space-y-3 rounded-2xl border border-accent/35 bg-surface p-4">
              <p className="eyebrow text-accent">
                {isAr ? 'إعادة التوازن بلا تأنيب (عند التأخر)' : 'Zero-Guilt Rebalancer'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'آخر صفحة قرأتها' : 'Completed Page'}</span>
                  <input
                    type="number"
                    min={0}
                    max={604}
                    value={input.completedPages}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, completedPages: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'الأيام التي مضت' : 'Days Elapsed'}</span>
                  <input
                    type="number"
                    min={0}
                    max={364}
                    value={input.elapsedDays}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, elapsedDays: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
              </div>
              <div className="space-y-1.5">
                {(
                  [
                    ['gentle-spread', isAr ? '١) توزيع لطيف على الأيام المتبقية' : '1) Spread gently over remaining days'],
                    ['weekend-boost', isAr ? '٢) تعويض التأخر في عطل الأسبوع' : '2) Shift catch-up to weekends'],
                    ['extend-date', isAr ? '٣) تمديد تاريخ الختم مع بقاء الورد خفيفاً' : '3) Extend finish date at same pace'],
                  ] as Array<[RebalanceMode, string]>
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, rebalanceMode: mode }))}
                    className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-start text-xs font-semibold ${
                      input.rebalanceMode === mode
                        ? 'border-accent bg-accent text-paper'
                        : 'border-line bg-paper text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Workspace.Pane>
      </Workspace>
    </div>
  )
}
