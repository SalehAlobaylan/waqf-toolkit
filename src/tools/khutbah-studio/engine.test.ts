import { describe, expect, it } from 'vitest'
import {
  buildCongregationSummary,
  createDefaultKhutbah,
  estimateKhutbahDuration,
  formatMmSs,
} from './engine'

describe('khutbah-studio engine', () => {
  it('computes dual-cadence duration and detects over-budget talks', () => {
    const k = createDefaultKhutbah('ar')
    const est = estimateKhutbahDuration(k)
    expect(est.totalWords).toBeGreaterThan(40)
    expect(est.totalSeconds).toBeGreaterThan(20)
    expect(est.overBudget).toBe(false)
    expect(formatMmSs(125)).toBe('2:05')
  })

  it('generates a clean WhatsApp congregation summary with takeaways and verses', () => {
    const k = createDefaultKhutbah('ar')
    const summary = buildCongregationSummary(k, 'ar')
    expect(summary).toContain('أبرز الفوائد العملية')
    expect(summary).toContain('سورة الشرح')
  })
})
