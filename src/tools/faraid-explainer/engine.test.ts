import { describe, expect, it } from 'vitest'
import { calculateFaraid, createDefaultFaraid, formatFraction } from './engine'

describe('faraid-explainer engine', () => {
  it('handles Al-Minbariyyah Awl (24 -> 27): Wife + 2 Daughters + Father + Mother', () => {
    const input = createDefaultFaraid()
    input.sons = 0
    input.daughters = 2
    input.spouseCount = 1
    input.father = true
    input.mother = true
    input.netEstate = 270000

    const res = calculateFaraid(input)
    expect(res.adjustment).toBe('awl')
    expect(res.baseDenominator).toBe(24n)
    expect(res.finalDenominator).toBe(27n)
    const wife = res.rows.find((r) => r.id === 'wife')!
    expect(formatFraction(wife.share)).toBe('1/9') // 3/27
    expect(wife.amount).toBe(30000)
  })

  it('handles Al-Umariyyatan (Wife + Mother + Father)', () => {
    const input = createDefaultFaraid()
    input.sons = 0
    input.daughters = 0
    input.spouseCount = 1
    input.father = true
    input.mother = true
    input.netEstate = 120000

    const res = calculateFaraid(input)
    expect(res.adjustment).toBe('umariyyatan')
    const mother = res.rows.find((r) => r.id === 'mother')!
    // Wife 1/4, remainder 3/4, Mother 1/3 of 3/4 = 1/4
    expect(formatFraction(mother.share)).toBe('1/4')
    expect(mother.amount).toBe(30000)
  })

  it('applies Hajb al-Nuqsan: 2 blocked brothers still reduce Mother from 1/3 to 1/6', () => {
    const input = createDefaultFaraid()
    input.sons = 0
    input.daughters = 0
    input.spouseCount = 0
    input.father = true
    input.mother = true
    input.fullBrothers = 2
    input.netEstate = 60000

    const res = calculateFaraid(input)
    const mother = res.rows.find((r) => r.id === 'mother')!
    const bros = res.rows.find((r) => r.id === 'brothers')!
    expect(formatFraction(mother.share)).toBe('1/6')
    expect(bros.category).toBe('blocked')
  })
})
