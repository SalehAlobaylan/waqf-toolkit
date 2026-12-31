import { describe, expect, it } from 'vitest'
import { checkSignageReadability, createDefaultNotice } from './engine'

describe('mosque-publisher engine', () => {
  it('flags small body fonts at 5m distance on a 55-inch TV and passes large ones', () => {
    const tooSmall = checkSignageReadability(40, 55, 5)
    expect(tooSmall.ok).toBe(false)
    expect(tooSmall.minRecommendedPx).toBeGreaterThan(60)

    const good = checkSignageReadability(88, 55, 5)
    expect(good.ok).toBe(true)
  })

  it('creates a valid 5-prayer iqamah default notice', () => {
    const def = createDefaultNotice('ar')
    expect(def.iqamahRows).toHaveLength(5)
    expect(def.mosqueName).toContain('جامع')
  })
})
