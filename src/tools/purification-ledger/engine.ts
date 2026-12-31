import Decimal from 'decimal.js'

export type PurificationMethod =
  | 'dividend-ratio'
  | 'saudi-per-share'
  | 'aaoifi-per-share'

export type StockHolding = {
  id: string
  ticker: string
  shares: number
  dividendsReceived: number
  /** Non-compliant income % (e.g. 2.5 for 2.5%) used in dividend-ratio */
  haramPercent: number
  /** Fixed purification amount per share (e.g. 0.08 SAR) used in saudi-per-share or aaoifi-per-share */
  perShareFactor: number
  daysHeld: number
  paidOut: boolean
}

export type HoldingAudit = {
  id: string
  ticker: string
  purificationDue: number
  paidOut: boolean
}

export type LedgerSummary = {
  rows: HoldingAudit[]
  totalDue: number
  totalPaid: number
  remainingDue: number
}

export type AaoifiScreenInput = {
  marketCap: number
  interestBearingDebt: number
  interestBearingDeposits: number
  totalRevenue: number
  nonCompliantIncome: number
}

export type AaoifiScreenResult = {
  debtRatioPct: number
  depositRatioPct: number
  incomeRatioPct: number
  debtPass: boolean
  depositPass: boolean
  incomePass: boolean
  overallPass: boolean
}

export function createDefaultHoldings(): StockHolding[] {
  return [
    {
      id: 'h1',
      ticker: '1120.SR',
      shares: 200,
      dividendsReceived: 460,
      haramPercent: 1.8,
      perShareFactor: 0.04,
      daysHeld: 365,
      paidOut: false,
    },
    {
      id: 'h2',
      ticker: '2222.SR',
      shares: 500,
      dividendsReceived: 920,
      haramPercent: 2.4,
      perShareFactor: 0.06,
      daysHeld: 180,
      paidOut: true,
    },
  ]
}

export function computePurificationLedger(
  holdings: StockHolding[],
  method: PurificationMethod,
): LedgerSummary {
  let totalDue = new Decimal(0)
  let totalPaid = new Decimal(0)

  const rows: HoldingAudit[] = holdings.map((h) => {
    const shares = new Decimal(Math.max(0, h.shares))
    const divs = new Decimal(Math.max(0, h.dividendsReceived))
    const pct = new Decimal(Math.max(0, h.haramPercent))
    const factor = new Decimal(Math.max(0, h.perShareFactor))
    const days = new Decimal(Math.max(0, Math.min(365, h.daysHeld)))

    let due: Decimal
    if (method === 'dividend-ratio') {
      due = divs.mul(pct).div(100)
    } else {
      // Saudi Per-Share & AAOIFI No. 21 both prorate per-share factor by holding period
      due = shares.mul(factor).mul(days).div(365)
    }

    const rounded = due.toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
    totalDue = totalDue.plus(rounded)
    if (h.paidOut) totalPaid = totalPaid.plus(rounded)

    return {
      id: h.id,
      ticker: h.ticker,
      purificationDue: rounded.toNumber(),
      paidOut: h.paidOut,
    }
  })

  const remainingDue = totalDue.minus(totalPaid).toDecimalPlaces(2).toNumber()
  return {
    rows,
    totalDue: totalDue.toDecimalPlaces(2).toNumber(),
    totalPaid: totalPaid.toDecimalPlaces(2).toNumber(),
    remainingDue,
  }
}

export function evaluateAaoifiScreen(input: AaoifiScreenInput): AaoifiScreenResult {
  const mcap = Math.max(1, input.marketCap)
  const rev = Math.max(1, input.totalRevenue)
  const debtRatioPct = Math.round((Math.max(0, input.interestBearingDebt) / mcap) * 10000) / 100
  const depositRatioPct =
    Math.round((Math.max(0, input.interestBearingDeposits) / mcap) * 10000) / 100
  const incomeRatioPct =
    Math.round((Math.max(0, input.nonCompliantIncome) / rev) * 10000) / 100

  const debtPass = debtRatioPct < 30
  const depositPass = depositRatioPct < 30
  const incomePass = incomeRatioPct <= 5

  return {
    debtRatioPct,
    depositRatioPct,
    incomeRatioPct,
    debtPass,
    depositPass,
    incomePass,
    overallPass: debtPass && depositPass && incomePass,
  }
}

/** Parse simple CSV lines: Ticker,Shares,Dividends,HaramPct,PerShareFactor,DaysHeld */
export function parseHoldingsCsv(csv: string): StockHolding[] {
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  const result: StockHolding[] = []

  lines.forEach((line, idx) => {
    const cols = line.split(',').map((c) => c.trim())
    if (cols.length < 3) return
    const shares = Number(cols[1])
    if (Number.isNaN(shares)) return // skip header row
    result.push({
      id: `csv-${idx}-${Date.now()}`,
      ticker: cols[0] || `ROW-${idx + 1}`,
      shares: Math.max(0, shares),
      dividendsReceived: Math.max(0, Number(cols[2]) || 0),
      haramPercent: Math.max(0, Number(cols[3]) || 0),
      perShareFactor: Math.max(0, Number(cols[4]) || 0),
      daysHeld: Math.max(1, Math.min(365, Number(cols[5]) || 365)),
      paidOut: false,
    })
  })
  return result
}
