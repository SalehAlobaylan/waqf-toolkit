import { describe, expect, it } from 'vitest'
import { auditWasiyyah, createDefaultWasiyyah } from './engine'

describe('wasiyyah-builder engine', () => {
  it('computes net estate after funeral and debts and flags 1/3 stress breach', () => {
    const state = createDefaultWasiyyah('ar')
    state.estimatedGrossEstate = 100000
    state.estimatedFuneralCost = 5000
    state.debts = [{ id: 'd1', creditor: 'Bank', amount: 5000, category: 'debt', note: '' }]
    // Net = 90,000 -> 1/3 = 30,000
    state.bequests = [
      {
        id: 'b1',
        beneficiary: 'Charity',
        isQuranicHeir: false,
        kind: 'fixed',
        value: 25000, // < 1/3 now (27.8%), but > 1/3 at -50% (55.6%)
        purpose: 'Waqf',
      },
    ]
    const res = auditWasiyyah(state)
    expect(res.netEstate).toBe(90000)
    expect(res.exceedsThirdNow).toBe(false)
    expect(res.exceedsThirdAtMinus50).toBe(true)
  })

  it('detects لا وصية لوارث conflicts', () => {
    const state = createDefaultWasiyyah('en')
    state.bequests.push({
      id: 'b2',
      beneficiary: 'Eldest Son',
      isQuranicHeir: true,
      kind: 'percentage',
      value: 5,
      purpose: 'Extra gift',
    })
    const res = auditWasiyyah(state)
    expect(res.heirConflicts).toHaveLength(1)
  })
})
