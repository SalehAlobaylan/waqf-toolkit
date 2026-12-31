import { describe, expect, it } from 'vitest'
import { analyzeTravelFiqh, haversineDistanceKm } from './engine'

describe('traveler-companion engine', () => {
  it('computes Riyadh to Jeddah distance and multi-madhhab stay thresholds accurately', () => {
    const dist = haversineDistanceKm(24.7136, 46.6753, 21.4858, 39.1925)
    expect(dist).toBeGreaterThan(800)

    // 7-day stay: Jumhur (>4d) = no Qasr, Hanafi (<15d) = Qasr applies
    const res = analyzeTravelFiqh({
      originLat: 24.7136,
      originLon: 46.6753,
      destLat: 21.4858,
      destLon: 39.1925,
      manualRoadKm: null,
      stayDays: 7,
      isIndefiniteStay: false,
    })
    const jumhur = res.rulings.find((r) => r.schoolId === 'jumhur')!
    const hanafi = res.rulings.find((r) => r.schoolId === 'hanafi')!
    expect(jumhur.qasrApplies).toBe(false)
    expect(hanafi.qasrApplies).toBe(true)
    expect(res.destinationQiblaDeg).not.toBeNull()
  })
})
