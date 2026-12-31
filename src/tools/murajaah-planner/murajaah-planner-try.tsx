import { useMemo, useState } from 'react'
import { useI18n } from '@/i18n'
import { Workspace } from '@/components/ui'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import { buildIcsCalendar, downloadTextFile } from '@/lib/ics'
import {
  buildMurajaahPlan,
  murajaahToIcsEvents,
  type MurajaahInput,
  type MurajaahMethod,
} from './engine'

const WEEKDAYS_AR = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function MurajaahPlannerTry() {
  const { locale } = useI18n()
  const isAr = locale === 'ar'
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), [])

  const [input, setInput] = useState<MurajaahInput>({
    method: 'husun-khamsah',
    startDateIso: todayIso,
    memorizedPages: 60,
    newPagesPerDay: 1,
    farReviewPerDay: 10,
    restDays: [5], // Friday rest day
    horizonDays: 14,
    dailyBudgetMinutes: 90,
  })
  const [msg, setMsg] = useState<string | null>(null)

  const plan = useMemo(() => buildMurajaahPlan(input), [input])

  const toggleRestDay = (day: number) => {
    setInput((prev) => ({
      ...prev,
      restDays: prev.restDays.includes(day)
        ? prev.restDays.filter((d) => d !== day)
        : [...prev.restDays, day],
    }))
  }

  const handleExportIcs = () => {
    const events = murajaahToIcsEvents(plan, locale)
    const ics = buildIcsCalendar(
      isAr ? 'خطة الحفظ والمراجعة' : 'Quran Hifz & Murajaah Plan',
      events,
    )
    downloadTextFile('murajaah-plan.ics', ics, 'text/calendar;charset=utf-8')
    setMsg(isAr ? 'تم تنزيل ملف التقويم (.ics)' : 'Calendar file (.ics) downloaded')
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
            className="cursor-pointer rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink"
          >
            {isAr ? 'طباعة الجدول' : 'Print Schedule'}
          </button>
          {msg && (
            <span className="text-xs font-semibold text-accent" role="status">
              {msg}
            </span>
          )}
        </div>
      </ToolAppBar>

      <Workspace layout={TOOL_LAYOUTS['murajaah-planner']}>
        <Workspace.Pane id="stage">
          <div className="space-y-4">
            {/* Metrics & Burnout Banner */}
            <section
              className={`rounded-2xl border p-4 ${
                plan.burnoutWarning
                  ? 'border-clay bg-clay-soft/65'
                  : 'border-line/80 bg-surface'
              }`}
            >
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl border border-line/70 bg-paper p-3">
                  <p className="text-[11px] text-muted">
                    {isAr ? 'متوسط الوقت اليومي' : 'Avg active time'}
                  </p>
                  <p className="font-mono-ui mt-1 text-lg font-bold text-ink">
                    {plan.avgActiveMinutes} {isAr ? 'د' : 'min'}
                  </p>
                </div>
                <div className="rounded-xl border border-line/70 bg-paper p-3">
                  <p className="text-[11px] text-muted">
                    {isAr ? 'الحد اليومي' : 'Daily cap'}
                  </p>
                  <p className="font-mono-ui mt-1 text-lg font-bold text-accent">
                    {input.dailyBudgetMinutes} {isAr ? 'د' : 'min'}
                  </p>
                </div>
                <div className="rounded-xl border border-line/70 bg-paper p-3">
                  <p className="text-[11px] text-muted">
                    {isAr ? 'المحفوظ نهاية الفترة' : 'Projected total'}
                  </p>
                  <p className="font-mono-ui mt-1 text-lg font-bold text-ink">
                    {plan.projectedMemorizedPages} / 604
                  </p>
                </div>
              </div>
              {plan.burnoutWarning && (
                <p className="mt-3 text-xs font-semibold text-clay-deep">
                  {isAr
                    ? 'تنبيه إرهاق: الورد اليومي يتجاوز وقتك المتاح — خفّض الجديد أو انتقل مؤقتاً لمراجعة التثبيت فقط.'
                    : 'Burnout warning: Daily load exceeds your time budget — lower new pages or switch temporarily to pure review.'}
                </p>
              )}
            </section>

            {/* Day-by-day schedule */}
            <section className="overflow-x-auto rounded-2xl border border-line/80 bg-surface">
              <table className="w-full text-start text-xs">
                <thead className="border-b border-line bg-paper/70 text-muted">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">{isAr ? 'اليوم' : 'Day'}</th>
                    <th className="px-3 py-2.5 font-semibold">{isAr ? 'الحفظ الجديد' : 'New'}</th>
                    <th className="px-3 py-2.5 font-semibold">{isAr ? 'الماضي القريب' : 'Near past'}</th>
                    <th className="px-3 py-2.5 font-semibold">{isAr ? 'الماضي البعيد' : 'Far review'}</th>
                    <th className="px-3 py-2.5 font-semibold">{isAr ? 'الوقت' : 'Est.'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {plan.days.map((d) => (
                    <tr key={d.dateIso} className={d.isRest ? 'bg-accent-soft/30 text-muted' : ''}>
                      <td className="px-3 py-2.5 font-medium text-ink">
                        <span className="font-mono-ui">{d.dateIso}</span>{' '}
                        <span className="text-muted">
                          ({isAr ? WEEKDAYS_AR[d.weekday] : WEEKDAYS_EN[d.weekday]})
                        </span>
                      </td>
                      {d.isRest ? (
                        <td colSpan={3} className="px-3 py-2.5 text-center font-medium text-accent">
                          {isAr
                            ? d.recitationPages > 0
                              ? `يوم راحة وتثبيت (قراءة حدر ${d.recitationPages} صفحة)`
                              : 'يوم راحة وتدارك'
                            : d.recitationPages > 0
                              ? `Rest & catch-up (recite ${d.recitationPages}p)`
                              : 'Rest & catch-up day'}
                        </td>
                      ) : (
                        <>
                          <td className="px-3 py-2.5 font-semibold text-accent">
                            {d.newRange ?? '—'}
                          </td>
                          <td className="px-3 py-2.5 text-ink">{d.nearPastRange ?? '—'}</td>
                          <td className="px-3 py-2.5 text-ink">{d.farReviewRange ?? '—'}</td>
                        </>
                      )}
                      <td className="font-mono-ui px-3 py-2.5 text-muted">
                        {d.estimatedMinutes} {isAr ? 'د' : 'm'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        </Workspace.Pane>

        <Workspace.Pane id="panel">
          <div className="space-y-4">
            {/* Methodology */}
            <div className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'المنهجية' : 'Methodology'}</p>
              <div className="space-y-1.5">
                {(
                  [
                    ['husun-khamsah', isAr ? 'الحصون الخمسة (قراءة + قريب 20ص + بعيد)' : 'Al-Husun al-Khamsah (20p near + far)'],
                    ['classic-near-far', isAr ? 'الطريقة الكلاسيكية (جديد + قريب 7ص + بعيد)' : 'Classic Near (7p) + Far'],
                    ['pure-review', isAr ? 'تثبيت ومراجعة فقط (بلا جديد)' : 'Pure Review (Zero new pages)'],
                  ] as Array<[MurajaahMethod, string]>
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setInput((prev) => ({ ...prev, method: m }))}
                    className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-start text-xs font-semibold ${
                      input.method === m
                        ? 'border-accent bg-accent text-paper'
                        : 'border-line bg-paper text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Numbers */}
            <div className="space-y-3 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'رصيد الحفظ والورد' : 'Hifz & daily load'}</p>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'المحفوظ حالياً (صفحة)' : 'Memorized (pages)'}</span>
                  <input
                    type="number"
                    min={0}
                    max={604}
                    value={input.memorizedPages}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, memorizedPages: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'تاريخ البداية' : 'Start date'}</span>
                  <input
                    type="date"
                    value={input.startDateIso}
                    onChange={(e) => setInput((prev) => ({ ...prev, startDateIso: e.target.value }))}
                    className="w-full rounded-xl border border-line bg-paper px-2 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'الجديد يومياً (صفحة)' : 'New pages/day'}</span>
                  <select
                    value={input.newPagesPerDay}
                    disabled={input.method === 'pure-review'}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, newPagesPerDay: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink disabled:opacity-50"
                  >
                    <option value={0.5}>0.5</option>
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'البعيد يومياً (صفحة)' : 'Far review/day'}</span>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={input.farReviewPerDay}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, farReviewPerDay: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'الأفق (أيام)' : 'Horizon (days)'}</span>
                  <input
                    type="number"
                    min={7}
                    max={60}
                    value={input.horizonDays}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, horizonDays: Number(e.target.value) || 14 }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'سقف الوقت (د)' : 'Time cap (min)'}</span>
                  <input
                    type="number"
                    min={20}
                    max={240}
                    value={input.dailyBudgetMinutes}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        dailyBudgetMinutes: Number(e.target.value) || 60,
                      }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
              </div>

              <div className="space-y-1.5 pt-1">
                <span className="text-xs text-muted">{isAr ? 'أيام الراحة والتدارك' : 'Rest / catch-up days'}</span>
                <div className="flex flex-wrap gap-1.5">
                  {(isAr ? WEEKDAYS_AR : WEEKDAYS_EN).map((lbl, idx) => {
                    const active = input.restDays.includes(idx)
                    return (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => toggleRestDay(idx)}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                          active
                            ? 'border-accent bg-accent text-paper'
                            : 'border-line bg-paper text-muted'
                        }`}
                      >
                        {lbl}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </Workspace.Pane>
      </Workspace>
    </div>
  )
}
