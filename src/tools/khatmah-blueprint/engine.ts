import type { IcsEvent } from '@/lib/ics'

/**
 * Exact 604-page Madani Mushaf (King Fahd Complex) Juz starting pages.
 * Juz 1 = 21 pages (1..21), Juz 2..29 = 20 pages each, Juz 30 = 23 pages (582..604).
 */
export const MADANI_JUZ_STARTS: readonly number[] = [
  1, 22, 42, 62, 82, 102, 122, 142, 162, 182,
  202, 222, 242, 262, 282, 302, 322, 342, 362, 382,
  402, 422, 442, 462, 482, 502, 522, 542, 562, 582,
] as const

export const TOTAL_MADANI_PAGES = 604

export type WeekendPattern = 'fri-sat' | 'sat-sun'
export type RebalanceMode = 'gentle-spread' | 'weekend-boost' | 'extend-date'

export type KhatmahBlueprintInput = {
  startDateIso: string
  targetDays: number
  weekendPattern: WeekendPattern
  /** Relative reading weight on weekend days (e.g. 1.0 = equal, 1.5 = 50% more, 2.0 = double) */
  weekendWeight: number
  /** Current completed page (0..604) for zero-guilt rebalancing */
  completedPages: number
  /** Days already elapsed since start */
  elapsedDays: number
  rebalanceMode: RebalanceMode
  /** Split daily pages across 5 prayer slots */
  splitAcrossPrayers: boolean
}

export type KhatmahDaySlot = {
  dayNumber: number
  dateIso: string
  weekday: number
  isWeekend: boolean
  startPage: number
  endPage: number
  pagesCount: number
  juzSpan: string
  perPrayerPages: number
}

export type KhatmahBlueprintResult = {
  days: KhatmahDaySlot[]
  remainingPages: number
  effectiveDays: number
  avgPagesPerDay: number
  finishDateIso: string
}

export function pageToJuz(page: number): number {
  const clamped = Math.max(1, Math.min(TOTAL_MADANI_PAGES, Math.floor(page)))
  for (let i = MADANI_JUZ_STARTS.length - 1; i >= 0; i -= 1) {
    if (clamped >= MADANI_JUZ_STARTS[i]!) return i + 1
  }
  return 1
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

function isWeekendDay(weekday: number, pattern: WeekendPattern): boolean {
  return pattern === 'fri-sat'
    ? weekday === 5 || weekday === 6
    : weekday === 6 || weekday === 0
}

export function buildKhatmahBlueprint(input: KhatmahBlueprintInput): KhatmahBlueprintResult {
  const completed = Math.max(0, Math.min(TOTAL_MADANI_PAGES, Math.floor(input.completedPages)))
  const remainingPages = TOTAL_MADANI_PAGES - completed
  const baseTargetDays = Math.max(1, Math.min(365, Math.floor(input.targetDays)))
  const elapsed = Math.max(0, Math.min(baseTargetDays - 1, Math.floor(input.elapsedDays)))

  let effectiveDays = Math.max(1, baseTargetDays - elapsed)
  let weekendMult = Math.max(0.5, Math.min(3, input.weekendWeight))

  if (completed > 0 || elapsed > 0) {
    if (input.rebalanceMode === 'weekend-boost') {
      weekendMult = Math.max(weekendMult, 2.0)
    } else if (input.rebalanceMode === 'extend-date') {
      const originalPace = TOTAL_MADANI_PAGES / baseTargetDays
      effectiveDays = Math.max(1, Math.ceil(remainingPages / originalPace))
    }
  }

  if (remainingPages === 0) {
    return {
      days: [],
      remainingPages: 0,
      effectiveDays: 0,
      avgPagesPerDay: 0,
      finishDateIso: input.startDateIso,
    }
  }

  const meta = Array.from({ length: effectiveDays }, (_, i) => {
    const info = addDaysIso(input.startDateIso, elapsed + i)
    const wknd = isWeekendDay(info.weekday, input.weekendPattern)
    return { ...info, isWeekend: wknd, weight: wknd ? weekendMult : 1 }
  })

  const totalWeight = meta.reduce((s, d) => s + d.weight, 0)
  let cursor = completed + 1
  let accWeight = 0

  const days: KhatmahDaySlot[] = meta.map((d, idx) => {
    accWeight += d.weight
    const targetEnd =
      idx === meta.length - 1
        ? TOTAL_MADANI_PAGES
        : Math.min(
            TOTAL_MADANI_PAGES,
            Math.max(cursor, completed + Math.round((accWeight / totalWeight) * remainingPages)),
          )
    const startPage = Math.min(cursor, TOTAL_MADANI_PAGES)
    const endPage = Math.max(startPage, targetEnd)
    const pagesCount = cursor > TOTAL_MADANI_PAGES ? 0 : endPage - startPage + 1
    cursor = endPage + 1

    const jStart = pageToJuz(startPage)
    const jEnd = pageToJuz(endPage)
    return {
      dayNumber: elapsed + idx + 1,
      dateIso: d.dateIso,
      weekday: d.weekday,
      isWeekend: d.isWeekend,
      startPage,
      endPage,
      pagesCount,
      juzSpan: jStart === jEnd ? `${jStart}` : `${jStart}–${jEnd}`,
      perPrayerPages: Math.round((pagesCount / 5) * 10) / 10,
    }
  })

  return {
    days,
    remainingPages,
    effectiveDays,
    avgPagesPerDay: Math.round((remainingPages / effectiveDays) * 10) / 10,
    finishDateIso: days[days.length - 1]?.dateIso ?? input.startDateIso,
  }
}

export function khatmahToIcsEvents(
  plan: KhatmahBlueprintResult,
  locale: 'ar' | 'en',
): IcsEvent[] {
  return plan.days
    .filter((d) => d.pagesCount > 0)
    .map((d) => ({
      uid: `khatmah-day-${d.dayNumber}-${d.dateIso}`,
      date: d.dateIso,
      startTime: '05:30',
      durationMinutes: Math.max(15, Math.round(d.pagesCount * 1.5)),
      summary:
        locale === 'ar'
          ? `ورد الختمة (يوم ${d.dayNumber}): ص ${d.startPage}–${d.endPage}`
          : `Khatmah Reading (Day ${d.dayNumber}): pp. ${d.startPage}–${d.endPage}`,
      description:
        locale === 'ar'
          ? `${d.pagesCount} صفحة (الجزء ${d.juzSpan}) · بمعدل ${d.perPrayerPages} صفحة لكل صلاة`
          : `${d.pagesCount} pages (Juz ${d.juzSpan}) · ~${d.perPrayerPages} pages per prayer`,
      alarmMinutesBefore: 10,
    }))
}
