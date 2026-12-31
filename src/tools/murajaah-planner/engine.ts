import type { IcsEvent } from '@/lib/ics'

export type MurajaahMethod = 'husun-khamsah' | 'classic-near-far' | 'pure-review'

export type MurajaahInput = {
  method: MurajaahMethod
  startDateIso: string
  /** Already memorized pages (0..604) */
  memorizedPages: number
  /** New pages per active day (0.5, 1, 2) */
  newPagesPerDay: number
  /** Far review pages per active day */
  farReviewPerDay: number
  /** Rest weekdays: 0=Sun .. 6=Sat (e.g., [5] for Friday) */
  restDays: number[]
  /** Number of days to generate */
  horizonDays: number
  /** Daily time cap in minutes for burnout check */
  dailyBudgetMinutes: number
}

export type MurajaahDayPlan = {
  dayIndex: number
  dateIso: string
  weekday: number
  isRest: boolean
  newRange: string | null
  nearPastRange: string | null
  farReviewRange: string | null
  recitationPages: number
  estimatedMinutes: number
  totalMemorizedAfter: number
}

export type MurajaahPlanResult = {
  days: MurajaahDayPlan[]
  burnoutWarning: boolean
  avgActiveMinutes: number
  projectedMemorizedPages: number
}

function addDaysIso(iso: string, offset: number): { dateIso: string; weekday: number } {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + offset))
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    dateIso: `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`,
    weekday: dt.getUTCDay(),
  }
}

export function buildMurajaahPlan(input: MurajaahInput): MurajaahPlanResult {
  const days: MurajaahDayPlan[] = []
  let memorized = Math.max(0, Math.min(604, input.memorizedPages))
  let farCursor = 1
  let activeMinutesSum = 0
  let activeCount = 0

  const horizon = Math.max(7, Math.min(60, input.horizonDays))

  for (let i = 0; i < horizon; i += 1) {
    const { dateIso, weekday } = addDaysIso(input.startDateIso, i)
    const isRest = input.restDays.includes(weekday)

    if (isRest) {
      days.push({
        dayIndex: i + 1,
        dateIso,
        weekday,
        isRest: true,
        newRange: null,
        nearPastRange: null,
        farReviewRange: null,
        recitationPages: input.method === 'husun-khamsah' ? 20 : 0,
        estimatedMinutes: input.method === 'husun-khamsah' ? 25 : 0,
        totalMemorizedAfter: memorized,
      })
      continue
    }

    // 1. New memorization
    let newRange: string | null = null
    let newCostMin = 0
    if (input.method !== 'pure-review' && input.newPagesPerDay > 0 && memorized < 604) {
      const startP = memorized + 1
      const endP = Math.min(604, Math.round((memorized + input.newPagesPerDay) * 10) / 10)
      newRange = startP === Math.floor(endP) ? `ص ${startP}` : `ص ${startP}–${endP}`
      memorized = endP
      newCostMin = Math.round(input.newPagesPerDay * 22)
    }

    // 2. Near-past review (last 20 pages in Al-Husun, last 7 pages in classic)
    let nearPastRange: string | null = null
    let nearCostMin = 0
    const nearSpan = input.method === 'husun-khamsah' ? 20 : 7
    if (memorized > 0) {
      const nearEnd = Math.floor(memorized)
      const nearStart = Math.max(1, nearEnd - nearSpan + 1)
      nearPastRange = `ص ${nearStart}–${nearEnd}`
      nearCostMin = Math.round((nearEnd - nearStart + 1) * 1.4)
    }

    // 3. Far-past cumulative review
    let farReviewRange: string | null = null
    let farCostMin = 0
    const farLimit = Math.max(0, Math.floor(memorized) - nearSpan)
    if (farLimit > 0 && input.farReviewPerDay > 0) {
      if (farCursor > farLimit) farCursor = 1
      const farEnd = Math.min(farLimit, farCursor + input.farReviewPerDay - 1)
      farReviewRange = `ص ${farCursor}–${farEnd}`
      farCostMin = Math.round((farEnd - farCursor + 1) * 1.6)
      farCursor = farEnd + 1
      if (farCursor > farLimit) farCursor = 1
    } else if (input.method === 'pure-review' && memorized > 0 && input.farReviewPerDay > 0) {
      const cap = Math.floor(memorized)
      if (farCursor > cap) farCursor = 1
      const farEnd = Math.min(cap, farCursor + input.farReviewPerDay - 1)
      farReviewRange = `ص ${farCursor}–${farEnd}`
      farCostMin = Math.round((farEnd - farCursor + 1) * 1.6)
      farCursor = farEnd + 1
    }

    const recitationPages = input.method === 'husun-khamsah' ? 20 : 0
    const recitationMin = recitationPages > 0 ? 22 : 0
    const estimatedMinutes = newCostMin + nearCostMin + farCostMin + recitationMin
    activeMinutesSum += estimatedMinutes
    activeCount += 1

    days.push({
      dayIndex: i + 1,
      dateIso,
      weekday,
      isRest: false,
      newRange,
      nearPastRange,
      farReviewRange,
      recitationPages,
      estimatedMinutes,
      totalMemorizedAfter: memorized,
    })
  }

  const avgActiveMinutes = activeCount > 0 ? Math.round(activeMinutesSum / activeCount) : 0
  return {
    days,
    burnoutWarning: avgActiveMinutes > input.dailyBudgetMinutes,
    avgActiveMinutes,
    projectedMemorizedPages: memorized,
  }
}

export function murajaahToIcsEvents(plan: MurajaahPlanResult, locale: 'ar' | 'en'): IcsEvent[] {
  return plan.days
    .filter((d) => !d.isRest)
    .map((d) => {
      const parts = [
        d.newRange ? `${locale === 'ar' ? 'الحفظ الجديد' : 'New'}: ${d.newRange}` : '',
        d.nearPastRange ? `${locale === 'ar' ? 'الماضي القريب' : 'Near past'}: ${d.nearPastRange}` : '',
        d.farReviewRange ? `${locale === 'ar' ? 'الماضي البعيد' : 'Far review'}: ${d.farReviewRange}` : '',
      ].filter(Boolean)
      return {
        uid: `murajaah-${d.dateIso}`,
        date: d.dateIso,
        startTime: '06:00',
        durationMinutes: Math.max(20, d.estimatedMinutes),
        summary: locale === 'ar' ? `ورد الحفظ والمراجعة (يوم ${d.dayIndex})` : `Quran Hifz & Review (Day ${d.dayIndex})`,
        description: parts.join(' | '),
        alarmMinutesBefore: 10,
      }
    })
}
