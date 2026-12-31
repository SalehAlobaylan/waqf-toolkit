import { useMemo, useState } from 'react'
import { useI18n } from '@/i18n'
import { Workspace } from '@/components/ui'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import { downloadTextFile } from '@/lib/ics'
import {
  computePurificationLedger,
  createDefaultHoldings,
  evaluateAaoifiScreen,
  parseHoldingsCsv,
  type AaoifiScreenInput,
  type PurificationMethod,
  type StockHolding,
} from './engine'

export default function PurificationLedgerTry() {
  const { locale } = useI18n()
  const isAr = locale === 'ar'

  const [method, setMethod] = useState<PurificationMethod>('dividend-ratio')
  const [holdings, setHoldings] = useState<StockHolding[]>(() => createDefaultHoldings())
  const [csvDraft, setCsvDraft] = useState('')
  const [screenInput, setScreenInput] = useState<AaoifiScreenInput>({
    marketCap: 1000,
    interestBearingDebt: 180,
    interestBearingDeposits: 90,
    totalRevenue: 400,
    nonCompliantIncome: 12,
  })
  const [msg, setMsg] = useState<string | null>(null)

  const summary = useMemo(
    () => computePurificationLedger(holdings, method),
    [holdings, method],
  )
  const screen = useMemo(() => evaluateAaoifiScreen(screenInput), [screenInput])

  const updateHolding = (id: string, patch: Partial<StockHolding>) => {
    setHoldings((prev) => prev.map((h) => (h.id === id ? { ...h, ...patch } : h)))
  }

  const addHolding = () => {
    setHoldings((prev) => [
      ...prev,
      {
        id: `h-${Date.now()}`,
        ticker: 'NEW.SR',
        shares: 100,
        dividendsReceived: 200,
        haramPercent: 1.5,
        perShareFactor: 0.03,
        daysHeld: 365,
        paidOut: false,
      },
    ])
  }

  const importCsv = () => {
    const parsed = parseHoldingsCsv(csvDraft)
    if (parsed.length === 0) {
      setMsg(isAr ? 'لم يتم العثور على صفوف صالحة في CSV' : 'No valid CSV rows found')
    } else {
      setHoldings((prev) => [...prev, ...parsed])
      setCsvDraft('')
      setMsg(
        isAr
          ? `تم استيراد ${parsed.length} سهم محلياً`
          : `Imported ${parsed.length} holding(s) locally`,
      )
    }
    window.setTimeout(() => setMsg(null), 2400)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ToolAppBar>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addHolding}
            className="cursor-pointer rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-paper hover:bg-accent-strong"
          >
            {isAr ? '+ إضافة سهم' : '+ Add Holding'}
          </button>
          <button
            type="button"
            onClick={() => {
              const header = 'Ticker,Shares,Dividends,HaramPct,PerShareFactor,DaysHeld,Due,Paid'
              const lines = holdings.map((h, i) =>
                [
                  h.ticker,
                  h.shares,
                  h.dividendsReceived,
                  h.haramPercent,
                  h.perShareFactor,
                  h.daysHeld,
                  (summary.rows[i]?.purificationDue ?? 0).toFixed(2),
                  h.paidOut ? 'yes' : 'no',
                ].join(','),
              )
              downloadTextFile(
                'purification-ledger.csv',
                [header, ...lines].join('\n'),
                'text/csv;charset=utf-8',
              )
              setMsg(isAr ? 'تم تصدير كشف التطهير CSV' : 'Purification ledger CSV exported')
              window.setTimeout(() => setMsg(null), 2200)
            }}
            className="cursor-pointer rounded-full border border-accent/40 bg-accent-soft/70 px-3.5 py-1.5 text-xs font-semibold text-accent"
          >
            {isAr ? 'تصدير CSV' : 'Export CSV'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink"
          >
            {isAr ? 'طباعة كشف التطهير' : 'Print Ledger'}
          </button>
          {msg && (
            <span className="text-xs font-semibold text-accent" role="status">
              {msg}
            </span>
          )}
        </div>
      </ToolAppBar>

      <Workspace layout={TOOL_LAYOUTS['purification-ledger']}>
        <Workspace.Pane id="stage">
          <div className="space-y-4">
            {/* Key Fiqh Reminder: Purification != Zakat */}
            <section className="rounded-2xl border border-clay/60 bg-clay-soft/50 p-3.5 text-xs text-ink">
              <p className="font-semibold text-clay-deep">
                {isAr
                  ? 'قاعدة مهمة: مبلغ التطهير ليس زكاة ولا يُحتسب منها'
                  : 'Important Principle: Purification is NOT Zakat and cannot replace Zakat'}
              </p>
              <p className="mt-1 text-muted">
                {isAr
                  ? 'يُخرج مبلغ التطهير في وجوه البر والمصالح العامة أو للفقراء بنية التخلص من المال المختلط، ولا يُرفع شيء من محفظتك لأي خادم.'
                  : 'Purification amounts are disbursed to charity/public benefit to cleanse mixed income, separate from your annual Zakat obligation. All portfolio numbers stay strictly in your browser.'}
              </p>
            </section>

            {/* Summary Metrics */}
            <section className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl border border-line/80 bg-surface p-3.5">
                <p className="text-[11px] text-muted">{isAr ? 'إجمالي التطهير الواجب' : 'Total Due'}</p>
                <p className="font-mono-ui mt-1 text-lg font-bold text-ink">
                  {summary.totalDue.toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl border border-line/80 bg-surface p-3.5">
                <p className="text-[11px] text-muted">{isAr ? 'تم إخراجه' : 'Disbursed'}</p>
                <p className="font-mono-ui mt-1 text-lg font-bold text-accent">
                  {summary.totalPaid.toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl border border-line/80 bg-surface p-3.5">
                <p className="text-[11px] text-muted">{isAr ? 'المتبقي للإخراج' : 'Remaining'}</p>
                <p className="font-mono-ui mt-1 text-lg font-bold text-clay-deep">
                  {summary.remainingDue.toFixed(2)}
                </p>
              </div>
            </section>

            {/* Holdings Table */}
            <section className="overflow-x-auto rounded-2xl border border-line/80 bg-surface">
              <table className="w-full text-start text-xs">
                <thead className="border-b border-line bg-paper/70 text-muted">
                  <tr>
                    <th className="px-3 py-2.5">{isAr ? 'الرمز' : 'Ticker'}</th>
                    <th className="px-3 py-2.5">{isAr ? 'الأسهم' : 'Shares'}</th>
                    <th className="px-3 py-2.5">
                      {method === 'dividend-ratio'
                        ? isAr
                          ? 'التوزيعات'
                          : 'Dividends'
                        : isAr
                          ? 'معامل السهم'
                          : 'Per-Share'}
                    </th>
                    <th className="px-3 py-2.5">
                      {method === 'dividend-ratio'
                        ? isAr
                          ? 'نسبة التطهير %'
                          : 'Haram %'
                        : isAr
                          ? 'أيام التملك'
                          : 'Days'}
                    </th>
                    <th className="px-3 py-2.5">{isAr ? 'المبلغ' : 'Due'}</th>
                    <th className="px-3 py-2.5">{isAr ? 'أُخرج؟' : 'Paid'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {holdings.map((h, idx) => {
                    const row = summary.rows[idx]
                    return (
                      <tr key={h.id}>
                        <td className="px-2.5 py-2">
                          <input
                            type="text"
                            value={h.ticker}
                            onChange={(e) => updateHolding(h.id, { ticker: e.target.value })}
                            className="font-mono-ui w-20 rounded-lg border border-line bg-paper px-2 py-1 text-xs font-semibold text-ink"
                          />
                        </td>
                        <td className="px-2.5 py-2">
                          <input
                            type="number"
                            min={0}
                            value={h.shares}
                            onChange={(e) =>
                              updateHolding(h.id, { shares: Number(e.target.value) || 0 })
                            }
                            className="font-mono-ui w-20 rounded-lg border border-line bg-paper px-2 py-1 text-xs text-ink"
                          />
                        </td>
                        <td className="px-2.5 py-2">
                          {method === 'dividend-ratio' ? (
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={h.dividendsReceived}
                              onChange={(e) =>
                                updateHolding(h.id, {
                                  dividendsReceived: Number(e.target.value) || 0,
                                })
                              }
                              className="font-mono-ui w-20 rounded-lg border border-line bg-paper px-2 py-1 text-xs text-ink"
                            />
                          ) : (
                            <input
                              type="number"
                              min={0}
                              step="0.001"
                              value={h.perShareFactor}
                              onChange={(e) =>
                                updateHolding(h.id, {
                                  perShareFactor: Number(e.target.value) || 0,
                                })
                              }
                              className="font-mono-ui w-20 rounded-lg border border-line bg-paper px-2 py-1 text-xs text-ink"
                            />
                          )}
                        </td>
                        <td className="px-2.5 py-2">
                          {method === 'dividend-ratio' ? (
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step="0.1"
                              value={h.haramPercent}
                              onChange={(e) =>
                                updateHolding(h.id, { haramPercent: Number(e.target.value) || 0 })
                              }
                              className="font-mono-ui w-16 rounded-lg border border-line bg-paper px-2 py-1 text-xs text-ink"
                            />
                          ) : (
                            <input
                              type="number"
                              min={1}
                              max={365}
                              value={h.daysHeld}
                              onChange={(e) =>
                                updateHolding(h.id, { daysHeld: Number(e.target.value) || 365 })
                              }
                              className="font-mono-ui w-16 rounded-lg border border-line bg-paper px-2 py-1 text-xs text-ink"
                            />
                          )}
                        </td>
                        <td className="font-mono-ui px-2.5 py-2 font-bold text-accent">
                          {(row?.purificationDue ?? 0).toFixed(2)}
                        </td>
                        <td className="px-2.5 py-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={h.paidOut}
                              onChange={(e) => updateHolding(h.id, { paidOut: e.target.checked })}
                              aria-label={`${h.ticker} paid`}
                            />
                            <button
                              type="button"
                              onClick={() => setHoldings((prev) => prev.filter((x) => x.id !== h.id))}
                              aria-label={`${h.ticker} delete`}
                              className="cursor-pointer text-xs text-muted hover:text-ink"
                            >
                              ×
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </section>
          </div>
        </Workspace.Pane>

        <Workspace.Pane id="panel">
          <div className="space-y-4">
            {/* Tri-Method Switcher */}
            <div className="space-y-2 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'منهجية التطهير' : 'Purification Method'}</p>
              {(
                [
                  ['dividend-ratio', isAr ? '١) نسبة من التوزيعات (الأرباح × %)' : '1) Dividend × Haram %'],
                  ['saudi-per-share', isAr ? '٢) معامل السهم السعودي (مبلغ ثابت × المدة)' : '2) Saudi Per-Share (Fixed × Days/365)'],
                  ['aaoifi-per-share', isAr ? '٣) معيار أيوفي ٢١ (إيراد غير متوافق للسهم)' : '3) AAOIFI No. 21 Per-Share Revenue'],
                ] as Array<[PurificationMethod, string]>
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-start text-xs font-semibold ${
                    method === m
                      ? 'border-accent bg-accent text-paper'
                      : 'border-line bg-paper text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* AAOIFI 30/30/5 Screening Scratchpad */}
            <div className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4">
              <div className="flex items-center justify-between">
                <p className="eyebrow text-muted">{isAr ? 'فحص ضوابط AAOIFI (30/30/5)' : 'AAOIFI 30/30/5 Scratchpad'}</p>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    screen.overallPass
                      ? 'bg-accent-soft text-accent'
                      : 'bg-clay-soft text-clay-deep'
                  }`}
                >
                  {screen.overallPass ? (isAr ? 'مطابق' : 'Pass') : isAr ? 'مخالف' : 'Fail'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-muted">{isAr ? 'القيمة السوقية' : 'Market Cap'}</span>
                  <input
                    type="number"
                    min={1}
                    value={screenInput.marketCap}
                    onChange={(e) =>
                      setScreenInput((p) => ({ ...p, marketCap: Number(e.target.value) || 1 }))
                    }
                    className="w-full rounded-lg border border-line bg-paper px-2 py-1 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-muted">{isAr ? 'القروض الربوية (<30%)' : 'Debt (<30%)'}</span>
                  <input
                    type="number"
                    min={0}
                    value={screenInput.interestBearingDebt}
                    onChange={(e) =>
                      setScreenInput((p) => ({
                        ...p,
                        interestBearingDebt: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-lg border border-line bg-paper px-2 py-1 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-muted">{isAr ? 'الودائع الربوية (<30%)' : 'Deposits (<30%)'}</span>
                  <input
                    type="number"
                    min={0}
                    value={screenInput.interestBearingDeposits}
                    onChange={(e) =>
                      setScreenInput((p) => ({
                        ...p,
                        interestBearingDeposits: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-lg border border-line bg-paper px-2 py-1 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-muted">{isAr ? 'إجمالي الإيرادات' : 'Total Revenue'}</span>
                  <input
                    type="number"
                    min={1}
                    value={screenInput.totalRevenue}
                    onChange={(e) =>
                      setScreenInput((p) => ({ ...p, totalRevenue: Number(e.target.value) || 1 }))
                    }
                    className="w-full rounded-lg border border-line bg-paper px-2 py-1 text-xs"
                  />
                </label>
                <label className="col-span-2 space-y-1">
                  <span className="text-muted">{isAr ? 'الإيراد غير المتوافق (≤5%)' : 'Non-compliant Income (≤5%)'}</span>
                  <input
                    type="number"
                    min={0}
                    value={screenInput.nonCompliantIncome}
                    onChange={(e) =>
                      setScreenInput((p) => ({
                        ...p,
                        nonCompliantIncome: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-lg border border-line bg-paper px-2 py-1 text-xs"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span className="rounded-lg border border-line bg-paper px-2 py-0.5">
                  {isAr ? 'القروض' : 'Debt'}: {screen.debtRatioPct}%
                </span>
                <span className="rounded-lg border border-line bg-paper px-2 py-0.5">
                  {isAr ? 'الودائع' : 'Deposits'}: {screen.depositRatioPct}%
                </span>
                <span className="rounded-lg border border-line bg-paper px-2 py-0.5">
                  {isAr ? 'الإيراد' : 'Income'}: {screen.incomeRatioPct}%
                </span>
              </div>
            </div>

            {/* Local CSV Import */}
            <div className="space-y-2 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'استيراد CSV محلي' : 'Local CSV Import'}</p>
              <textarea
                rows={3}
                value={csvDraft}
                onChange={(e) => setCsvDraft(e.target.value)}
                placeholder="TICKER,SHARES,DIVIDENDS,HARAM_PCT,PER_SHARE,DAYS"
                className="font-mono-ui w-full rounded-xl border border-line bg-paper p-2 text-[11px] text-ink"
              />
              <button
                type="button"
                onClick={importCsv}
                className="w-full cursor-pointer rounded-xl border border-accent/40 bg-accent-soft/60 py-1.5 text-xs font-semibold text-accent"
              >
                {isAr ? 'إضافة الصفوف للدفتر' : 'Import CSV Rows'}
              </button>
            </div>
          </div>
        </Workspace.Pane>
      </Workspace>
    </div>
  )
}
