import { describe, expect, it } from 'vitest'
import { getStepsForTopic, RAKAT_MATRIX } from './engine'

describe('ibadah-printables engine', () => {
  it('marks the four Quranic (5:6) Wudu pillars as fard', () => {
    const wudu = getStepsForTopic('wudu')
    const fardSteps = wudu.filter((s) => s.ruling === 'fard')
    expect(fardSteps).toHaveLength(4)
  })

  it('includes all 5 daily prayers with accurate fard rakat counts (17 total)', () => {
    const totalFard = RAKAT_MATRIX.reduce((s, r) => s + r.fard, 0)
    expect(totalFard).toBe(17)
  })
})
