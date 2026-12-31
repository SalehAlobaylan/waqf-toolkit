import { describe, expect, it } from 'vitest'
import {
  computePurificationLedger,
  createDefaultHoldings,
  evaluateAaoifiScreen,
  parseHoldingsCsv,
} from './engine'

describe('purification-ledger engine', () => {
  it('computes dividend-ratio and per-share purification accurately', () => {
    const holdings = createDefaultHoldings()
    const divRes = computePurificationLedger(holdings, 'dividend-ratio')
    // 460 * 1.8% = 8.28; 920 * 2.4% = 22.08 -> total 30.36
    expect(divRes.totalDue).toBe(30.36)
    expect(divRes.totalPaid).toBe(22.08)
    expect(divRes.remainingDue).toBe(8.28)

    const saudiRes = computePurificationLedger(holdings, 'saudi-per-share')
    // 200 * 0.04 * (365/365) = 8.00; 500 * 0.06 * (180/365) = 14.79
    expect(saudiRes.rows[0]?.purificationDue).toBe(8)
    expect(saudiRes.rows[1]?.purificationDue).toBe(14.79)
  })

  it('evaluates AAOIFI 30/30/5 thresholds and parses CSV', () => {
    const screen = evaluateAaoifiScreen({
      marketCap: 1000,
      interestBearingDebt: 250,
      interestBearingDeposits: 100,
      totalRevenue: 500,
      nonCompliantIncome: 20,
    })
    expect(screen.overallPass).toBe(true)

    const parsed = parseHoldingsCsv('Ticker,Shares,Div,Pct,Factor,Days\nAAPL,10,50,2,0.05,365')
    expect(parsed).toHaveLength(1)
    expect(parsed[0]?.ticker).toBe('AAPL')
  })
})
