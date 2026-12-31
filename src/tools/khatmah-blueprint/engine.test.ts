import { describe, expect, it } from 'vitest'
import {
  buildKhatmahBlueprint,
  pageToJuz,
  TOTAL_MADANI_PAGES,
} from './engine'

describe('khatmah-blueprint engine', () => {
  it('maps Madani 604-page boundaries accurately (Juz 1 = 21p, Juz 30 = 23p)', () => {
    expect(pageToJuz(1)).toBe(1)
    expect(pageToJuz(21)).toBe(1)
    expect(pageToJuz(22)).toBe(2)
    expect(pageToJuz(582)).toBe(30)
    expect(pageToJuz(604)).toBe(30)
  })

  it('covers all 604 pages seamlessly for 29-day Ramadan and rebalances without guilt', () => {
    const ramadan = buildKhatmahBlueprint({
      startDateIso: '2026-02-18',
      targetDays: 29,
      weekendPattern: 'fri-sat',
      weekendWeight: 1.5,
      completedPages: 0,
      elapsedDays: 0,
      rebalanceMode: 'gentle-spread',
      splitAcrossPrayers: true,
    })
    expect(ramadan.days).toHaveLength(29)
    expect(ramadan.days[0]?.startPage).toBe(1)
    expect(ramadan.days[28]?.endPage).toBe(TOTAL_MADANI_PAGES)

    const extended = buildKhatmahBlueprint({
      startDateIso: '2026-02-18',
      targetDays: 30,
      weekendPattern: 'fri-sat',
      weekendWeight: 1,
      completedPages: 60,
      elapsedDays: 10,
      rebalanceMode: 'extend-date',
      splitAcrossPrayers: true,
    })
    expect(extended.remainingPages).toBe(544)
    expect(extended.effectiveDays).toBeGreaterThan(20)
  })
})
