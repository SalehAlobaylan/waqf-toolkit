import { describe, expect, it } from 'vitest'
import { buildMurajaahPlan, murajaahToIcsEvents } from './engine'

describe('murajaah-planner engine', () => {
  it('generates Al-Husun al-Khamsah schedule respecting Friday rest day and detects burnout', () => {
    const plan = buildMurajaahPlan({
      method: 'husun-khamsah',
      startDateIso: '2026-12-31',
      memorizedPages: 60,
      newPagesPerDay: 1,
      farReviewPerDay: 10,
      restDays: [5],
      horizonDays: 14,
      dailyBudgetMinutes: 45,
    })
    expect(plan.days).toHaveLength(14)
    expect(plan.days.some((d) => d.isRest)).toBe(true)
    expect(plan.burnoutWarning).toBe(true)
    expect(plan.projectedMemorizedPages).toBeGreaterThan(60)
    const icsEvents = murajaahToIcsEvents(plan, 'ar')
    expect(icsEvents.length).toBeGreaterThan(10)
  })
})
