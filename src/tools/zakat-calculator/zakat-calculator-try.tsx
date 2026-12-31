/* eslint-disable react-hooks/set-state-in-effect -- initial load from localStorage is intentional */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useI18n } from '@/i18n'
import { Button, Workspace } from '@/components/ui'
import { TOOL_LAYOUTS } from '@/lib/panes'
import {
  ToolHero,
  ToolHeroAccent,
  ToolHeroActions,
  ToolHeroBody,
  ToolHeroHeader,
  ToolHeroMeta,
} from '@/components/tool-hero'
import { AlertTriangleIcon } from '@/components/icons'
import { calculateZakat } from './engine'
import { CURRENCY_DECIMALS, SUPPORTED_CURRENCIES } from './constants'

const inputClasses =
  'w-full rounded-xl border border-line bg-surface px-4 py-3.5 text-base text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-accent focus:ring-4 focus:ring-accent/10 sm:py-3 sm:text-sm'
const selectClasses =
  'w-full rounded-xl border border-line bg-surface px-4 py-3.5 text-base text-ink outline-none transition-colors focus:border-accent focus:ring-4 focus:ring-accent/10 sm:py-3 sm:text-sm'

const DRAFT_KEY = 'waqf-zakat-draft'
const AUTOSAVE_KEY = 'waqf-zakat-autosave'
const DEFAULT_GOLD_PRICE_SAR = '250'
const DEFAULT_SILVER_PRICE_SAR = '3'

function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function sanitizeDecimalInput(v: string): string {
  // Normalize Arabic-Indic/Eastern Arabic numerals and separators, then keep digits, dot, and optional leading minus.
  let s = v
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.')
    .replace(/[٬,]/g, '')
    // eslint-disable-next-line no-useless-escape
    .replace(/[^0-9.\-]/g, '')
  s = s.replace(/(\..*)\./g, '$1')
  s = s.replace(/(?!^)-/g, '')
  return s
}

function formatCurrency(amountStr: string, currency: string, locale: 'en' | 'ar'): string {
  const dec = CURRENCY_DECIMALS[currency] ?? 2
  const num = Number(amountStr)
  if (!Number.isFinite(num)) return `${amountStr} ${currency}`
  try {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    }).format(num)
  } catch {
    return `${Number(num).toFixed(dec)} ${currency}`
  }
}

export default function ZakatCalculatorTry() {
  const { t, locale } = useI18n()
  const currencyId = useId()
  const dateId = useId()
  const cashId = useId()
  const goldWeightId = useId()
  const goldPriceId = useId()
  const silverWeightId = useId()
  const silverPriceId = useId()
  const investmentsId = useId()
  const receivablesId = useId()
  const liabilitiesId = useId()
  const autosaveId = useId()

  const [currency, setCurrency] = useState('SAR')
  const [valuationDate, setValuationDate] = useState(todayISO())
  const [cash, setCash] = useState('')
  const [goldWeight, setGoldWeight] = useState('')
  const [goldKarat, setGoldKarat] = useState('24')
  const [goldPrice, setGoldPrice] = useState(DEFAULT_GOLD_PRICE_SAR)
  const [silverWeight, setSilverWeight] = useState('')
  const [silverKarat, setSilverKarat] = useState('999')
  const [silverPrice, setSilverPrice] = useState(DEFAULT_SILVER_PRICE_SAR)
  const [investments, setInvestments] = useState('')
  const [receivables, setReceivables] = useState('')
  const [liabilities, setLiabilities] = useState('')
  const [nisabBasis, setNisabBasis] = useState<'gold' | 'silver' | 'both'>('gold')
  const [hawlConfirmed, setHawlConfirmed] = useState(false)
  const [autosave, setAutosave] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [copyFailed, setCopyFailed] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const copyTimerRef = useRef<number | null>(null)

  // Opt-in local persistence: only restore when user explicitly enabled saving.
  useEffect(() => {
    try {
      const enabled = localStorage.getItem(AUTOSAVE_KEY) === '1'
      setAutosave(enabled)
      const raw = localStorage.getItem(DRAFT_KEY)
      if (enabled && raw) {
        const draft = JSON.parse(raw) as Record<string, string>
        if (draft.currency) setCurrency(draft.currency)
        if (draft.valuationDate) setValuationDate(draft.valuationDate)
        if (draft.cash !== undefined) setCash(draft.cash)
        if (draft.goldWeight !== undefined) setGoldWeight(draft.goldWeight)
        if (draft.goldKarat) setGoldKarat(draft.goldKarat)
        if (draft.goldPrice !== undefined) setGoldPrice(draft.goldPrice)
        if (draft.silverWeight !== undefined) setSilverWeight(draft.silverWeight)
        if (draft.silverKarat) setSilverKarat(draft.silverKarat)
        if (draft.silverPrice !== undefined) setSilverPrice(draft.silverPrice)
        if (draft.investments !== undefined) setInvestments(draft.investments)
        if (draft.receivables !== undefined) setReceivables(draft.receivables)
        if (draft.liabilities !== undefined) setLiabilities(draft.liabilities)
        if (draft.nisabBasis === 'gold' || draft.nisabBasis === 'silver' || draft.nisabBasis === 'both')
          setNisabBasis(draft.nisabBasis)
        if (draft.hawlConfirmed) setHawlConfirmed(draft.hawlConfirmed === '1')
        if (draft.silverWeight || draft.investments || draft.receivables || draft.liabilities || draft.nisabBasis === 'silver' || draft.nisabBasis === 'both') {
          setAdvancedOpen(true)
        }
      }
    } catch {
      // ignore
    } finally {
      setHydrated(true)
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(AUTOSAVE_KEY, autosave ? '1' : '0')
      if (!autosave) {
        localStorage.removeItem(DRAFT_KEY)
      }
    } catch {
      // ignore
    }
  }, [autosave, hydrated])

  // Autosave draft when opted in
  useEffect(() => {
    if (!hydrated || !autosave) return
    try {
      const draft = {
        currency,
        valuationDate,
        cash,
        goldWeight,
        goldKarat,
        goldPrice,
        silverWeight,
        silverKarat,
        silverPrice,
        investments,
        receivables,
        liabilities,
        nisabBasis,
        hawlConfirmed: hawlConfirmed ? '1' : '0',
      }
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    } catch {
      // ignore
    }
  }, [hydrated, autosave, currency, valuationDate, cash, goldWeight, goldKarat, goldPrice, silverWeight, silverKarat, silverPrice, investments, receivables, liabilities, nisabBasis, hawlConfirmed])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  function handleCurrencyChange(nextCurrency: string) {
    if (nextCurrency !== 'SAR') {
      if (goldPrice === DEFAULT_GOLD_PRICE_SAR) setGoldPrice('')
      if (silverPrice === DEFAULT_SILVER_PRICE_SAR) setSilverPrice('')
    } else {
      if (goldPrice === '') setGoldPrice(DEFAULT_GOLD_PRICE_SAR)
      if (silverPrice === '') setSilverPrice(DEFAULT_SILVER_PRICE_SAR)
    }
    setCurrency(nextCurrency)
  }

  function clearDraft() {
    try {
      localStorage.removeItem(DRAFT_KEY)
    } catch {
      // ignore
    }
    setCash('')
    setGoldWeight('')
    setSilverWeight('')
    setInvestments('')
    setReceivables('')
    setLiabilities('')
    setHawlConfirmed(false)
    // Focus cash for next entry
    document.getElementById(cashId)?.focus()
  }

  const result = useMemo(() => {
    return calculateZakat({
      currency,
      cash,
      goldWeight,
      goldKarat,
      silverWeight,
      silverKarat,
      investments,
      receivables,
      liabilities,
      goldPricePerGram: goldPrice,
      silverPricePerGram: silverPrice,
      nisabBasis,
      hawlConfirmed,
      valuationDateISO: valuationDate,
    })
  }, [currency, cash, goldWeight, goldKarat, goldPrice, silverWeight, silverKarat, silverPrice, investments, receivables, liabilities, nisabBasis, hawlConfirmed, valuationDate])

  async function copyText(text: string, key: string) {
    try {
      if (!navigator.clipboard) throw new Error('no clipboard')
      await navigator.clipboard.writeText(text)
      setCopyFailed(false)
      setCopied(key)
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopied(null), 1500)
    } catch {
      setCopied(null)
      setCopyFailed(true)
    }
  }

  function handleCopySummary() {
    if (!result.ok) return
    const statusLabel =
      result.status === 'liable'
        ? t.zakat.liable
        : result.status === 'below-nisab'
          ? t.zakat.belowNisab
          : t.zakat.hawlNotConfirmed
    const lines = [
      `${t.zakat.title} (${result.meta.valuationDateISO})`,
      `${t.zakat.estimatedZakat}: ${formatCurrency(result.zakatDue, result.meta.currency, locale)} — ${statusLabel}`,
      `${t.zakat.zakatableBase}: ${formatCurrency(result.zakatableBase, result.meta.currency, locale)}`,
      ...result.lines.map(
        (line) =>
          `• ${locale === 'ar' ? line.labelAr : line.label}: ${formatCurrency(line.value.replace('-', ''), result.meta.currency, locale)}${line.value.startsWith('-') ? ' −' : ''}`,
      ),
      t.zakat.disclaimer,
    ]
    copyText(lines.join('\n'), 'summary')
  }

  function handleCopyJson() {
    if (!result.ok) return
    const payload = {
      currency: result.meta.currency,
      valuationDate: result.meta.valuationDateISO,
      nisabBasis: result.nisabBasis,
      nisabWeightGrams: result.nisabWeightGrams,
      nisabGoldValue: result.nisabGoldValue,
      nisabSilverValue: result.nisabSilverValue,
      totalAssets: result.totalAssets,
      zakatableBase: result.zakatableBase,
      zakatDue: result.zakatDue,
      zakatDueGoldBasis: result.zakatDueGoldBasis,
      zakatDueSilverBasis: result.zakatDueSilverBasis,
      rate: result.rate,
      lines: result.lines,
      meta: result.meta,
      status: result.status,
      generatedAt: new Date().toISOString(),
      methodologyVersion: result.meta.methodologyVersion,
      disclaimer: t.zakat.disclaimer,
      note: t.zakat.disclaimer,
    }
    copyText(JSON.stringify(payload, null, 2), 'json')
  }

  function handleCopyCsv() {
    if (!result.ok) return
    const header = 'currency,valuationDate,nisabBasis,totalAssets,zakatableBase,zakatDue,rate,status,methodologyVersion,disclaimer'
    const disclaimer = `"${t.zakat.disclaimer.replace(/"/g, '""')}"`
    const row = [result.meta.currency, result.meta.valuationDateISO, result.nisabBasis, result.totalAssets, result.zakatableBase, result.zakatDue, result.rate, result.status, result.meta.methodologyVersion, disclaimer].join(',')
    copyText(`${header}\n${row}`, 'csv')
  }

  const hasSecondaryValues = silverWeight !== '' || investments !== '' || receivables !== '' || liabilities !== '' || nisabBasis === 'silver' || nisabBasis === 'both'

  const layout = TOOL_LAYOUTS['zakat-calculator']

  return (
    <Workspace layout={layout}>
      {/* Stage: the amount due and the line-by-line breakdown behind it. */}
      <Workspace.Pane id="stage" fill className="flex flex-col">
      {result.ok ? (
        <ToolHero testId="result-zakat" live>
          <ToolHeroHeader
            eyebrow={t.zakat.breakdownTitle}
            meta={`${result.nisabBasis} • ${result.meta.methodologyVersion} • ${result.meta.valuationDateISO}`}
            badge={
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold leading-none ${result.status === 'liable' ? 'bg-accent text-paper' : result.status === 'below-nisab' ? 'bg-amber-100 text-amber-900' : 'bg-amber-50 text-amber-800 border border-amber-200'}`}
                data-testid="badge-zakat-status"
              >
                {result.status === 'liable' ? t.zakat.liable : result.status === 'below-nisab' ? t.zakat.belowNisab : t.zakat.hawlNotConfirmed}
              </span>
            }
          />
          {/* keep compact summary testId for backward compat */}
          <div className="hidden" aria-hidden="true" data-testid="bar-zakat-summary">
            <span data-testid="value-zakat-due-compact">
              {formatCurrency(result.zakatDue, result.meta.currency, locale)}
            </span>
          </div>
          {result.status !== 'liable' ? (
            <ToolHeroAccent>
              {result.status === 'below-nisab' ? t.zakat.belowNisab : t.zakat.hawlWarning}
            </ToolHeroAccent>
          ) : null}
          <ToolHeroBody>
            <p className="eyebrow text-muted">{t.zakat.estimatedZakat}</p>
            <p className="mt-1 font-display text-4xl font-semibold tracking-tight" dir="ltr" data-testid="value-zakat-due">
              {formatCurrency(result.zakatDue, result.meta.currency, locale)}
            </p>
            <p className="mt-1 text-xs text-muted">
              {t.zakat.rateNote} • {t.zakat.baseShort} {formatCurrency(result.zakatableBase, result.meta.currency, locale)}
            </p>
            {result.nisabBasis === 'both' ? (
              <div className="mt-3 grid gap-2 @lg:grid-cols-2">
                <div className="rounded-xl border border-line/60 bg-surface/50 p-3">
                  <p className="eyebrow text-muted">{t.zakat.nisabGold}</p>
                  <p className="mt-1 font-mono-ui text-sm font-semibold" data-testid="value-nisab-gold">
                    {formatCurrency(result.nisabGoldValue, result.meta.currency, locale)} → {formatCurrency(result.zakatDueGoldBasis, result.meta.currency, locale)}
                  </p>
                </div>
                <div className="rounded-xl border border-line/60 bg-surface/50 p-3">
                  <p className="eyebrow text-muted">{t.zakat.nisabSilver}</p>
                  <p className="mt-1 font-mono-ui text-sm font-semibold" data-testid="value-nisab-silver">
                    {formatCurrency(result.nisabSilverValue, result.meta.currency, locale)} → {formatCurrency(result.zakatDueSilverBasis, result.meta.currency, locale)}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-2 font-mono-ui text-xs text-muted" data-testid="value-nisab-single">
                {t.zakat.nisabBasisLabel} ({result.nisabBasis} {result.nisabWeightGrams}g): {formatCurrency(result.nisabValue, result.meta.currency, locale)}
              </p>
            )}
          </ToolHeroBody>
          {/* Desktop: full breakdown table inline; Mobile: collapsible so Cash/Gold inputs sit above the fold */}
          <div className="hidden border-y border-line/60 bg-surface/30 lg:block">
            <table className="w-full text-xs" data-testid="table-zakat-lines">
              <thead>
                <tr className="border-b border-line/40 text-start text-muted">
                  <th className="px-4 py-2 text-start font-semibold">{t.zakat.tableLine}</th>
                  <th className="px-4 py-2 text-end font-semibold">{t.zakat.tableAmount}</th>
                </tr>
              </thead>
              <tbody>
                {result.lines.map((line) => (
                  <tr key={line.id} className="border-b border-line/20 last:border-0">
                    <td className="px-4 py-2.5 text-ink">{locale === 'ar' ? line.labelAr : line.label}</td>
                    <td className="px-4 py-2.5 text-end font-mono-ui font-medium" dir="ltr">
                      {formatCurrency(line.value.replace('-', ''), result.meta.currency, locale)}
                      {line.value.startsWith('-') ? ' −' : ''}
                    </td>
                  </tr>
                ))}
                <tr className="bg-accent-soft/30 font-semibold">
                  <td className="px-4 py-3 text-start">{t.zakat.zakatableBase}</td>
                  <td className="px-4 py-3 text-end font-mono-ui" dir="ltr" data-testid="value-zakat-base">
                    {formatCurrency(result.zakatableBase, result.meta.currency, locale)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <details className="group border-y border-line/60 bg-surface/30 lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2.5 text-xs font-semibold text-muted">
              <span>{t.zakat.breakdownTitle}</span>
              <span className="flex items-center gap-2 font-mono-ui text-[11px] font-normal" dir="ltr">
                <span>{formatCurrency(result.zakatableBase, result.meta.currency, locale)}</span>
                <span className="transition-transform group-open:rotate-180">⌄</span>
              </span>
            </summary>
            <table className="w-full border-t border-line/40 text-xs">
              <tbody>
                {result.lines.map((line) => (
                  <tr key={line.id} className="border-b border-line/20 last:border-0">
                    <td className="px-4 py-2 text-ink">{locale === 'ar' ? line.labelAr : line.label}</td>
                    <td className="px-4 py-2 text-end font-mono-ui font-medium" dir="ltr">
                      {formatCurrency(line.value.replace('-', ''), result.meta.currency, locale)}
                      {line.value.startsWith('-') ? ' −' : ''}
                    </td>
                  </tr>
                ))}
                <tr className="bg-accent-soft/30 font-semibold">
                  <td className="px-4 py-2.5 text-start">{t.zakat.zakatableBase}</td>
                  <td className="px-4 py-2.5 text-end font-mono-ui" dir="ltr">
                    {formatCurrency(result.zakatableBase, result.meta.currency, locale)}
                  </td>
                </tr>
              </tbody>
            </table>
            <p className="border-t border-line/40 px-4 py-2.5 text-[11px] leading-4 text-muted">
              {t.zakat.disclaimer}
            </p>
          </details>
          <div className="hidden lg:block">
            <ToolHeroMeta>
              <span dir="ltr">
                {result.nisabBasis} • {result.meta.methodologyVersion} • {result.meta.valuationDateISO}
              </span>
              {' — '}
              {t.zakat.disclaimer}
            </ToolHeroMeta>
          </div>
          <ToolHeroActions>
            <Button variant="primary" onClick={handleCopySummary} className="px-4! py-2! text-xs" data-testid="button-zakat-copy-summary">
              {copied === 'summary' ? `✓ ${t.zakat.copied}` : t.zakat.copySummary}
            </Button>
            <Button variant="outline" onClick={handleCopyJson} className="px-4! py-2! text-xs" data-testid="button-zakat-copy-json">
              {copied === 'json' ? `✓ ${t.zakat.copied}` : t.zakat.copyJson}
            </Button>
            <Button variant="outline" onClick={handleCopyCsv} className="px-4! py-2! text-xs" data-testid="button-zakat-copy-csv">
              {copied === 'csv' ? `✓ ${t.zakat.copied}` : t.zakat.copyCsv}
            </Button>
            {copyFailed ? <span className="self-center text-xs font-medium text-danger">{t.zakat.copyFailed}</span> : null}
          </ToolHeroActions>
        </ToolHero>
      ) : (
        <ToolHero testId="result-zakat">
          <ToolHeroHeader eyebrow={t.zakat.breakdownTitle} meta={t.zakat.checkNumbers} />
          <ToolHeroBody>
            <div className="flex items-center gap-2 py-1" role="alert" data-testid={`status-${result.reason}`}>
              <AlertTriangleIcon className="h-4 w-4 shrink-0 text-amber-600" />
              <p className="text-xs font-bold leading-4 text-amber-900">
                {result.reason === 'price-required' ? t.zakat.metalPriceRequired : result.reason === 'invalid-input' ? t.zakat.checkNumbers : result.reason}
              </p>
              <span className="ms-auto text-[11px] text-muted">{result.details ?? ''}</span>
            </div>
            {/* preserve bar-zakat-summary for tests expecting it on error */}
            <div className="hidden" aria-hidden="true" data-testid="bar-zakat-summary" />
          </ToolHeroBody>
          <ToolHeroMeta>{t.zakat.disclaimer}</ToolHeroMeta>
        </ToolHero>
      )}
      </Workspace.Pane>

      {/* Panel: assets, then the advanced disclosure that extends them. */}
      <Workspace.Pane id="panel" className="space-y-5">
      {/* Mobile-only sticky live total bar so users see Zakat update while typing */}
      {result.ok && (
        <div className="sticky top-16 z-20 -mx-4 -mt-4 mb-2 flex items-center justify-between gap-2 border-b border-line/70 bg-paper/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
          <div className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted">{t.zakat.estimatedZakat}</span>
            <span className="font-mono-ui text-sm font-bold text-ink" dir="ltr">
              {formatCurrency(result.zakatDue, result.meta.currency, locale)}
            </span>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold leading-none ${
              result.status === 'liable'
                ? 'bg-accent text-paper'
                : result.status === 'below-nisab'
                  ? 'bg-amber-100 text-amber-900'
                  : 'border border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {result.status === 'liable' ? t.zakat.liable : result.status === 'below-nisab' ? t.zakat.belowNisab : t.zakat.hawlNotConfirmed}
          </span>
        </div>
      )}
      {/* Primary inputs — most reachable, no scroll needed */}
      <section aria-labelledby="zakat-assets">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="zakat-assets" className="text-sm font-semibold">{t.zakat.primaryAssetsTitle}</h3>
          <button
            type="button"
            onClick={clearDraft}
            className="cursor-pointer rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted hover:border-accent/30 hover:text-accent"
            data-testid="button-clear"
          >
            {t.zakat.clearDraft}
          </button>
        </div>
        <label htmlFor={autosaveId} className="mt-2.5 flex cursor-pointer items-start gap-2.5 text-xs">
          <input
            id={autosaveId}
            type="checkbox"
            checked={autosave}
            onChange={(e) => setAutosave(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--color-accent)]"
            data-testid="checkbox-autosave"
          />
          <span className="leading-4">
            <span className="font-semibold text-ink">{t.zakat.saveOnDevice}</span>{' '}
            <span className="text-muted">
              — {autosave ? t.zakat.autosaveNote : t.zakat.autosaveOffNote}
            </span>
          </span>
        </label>

        {/* Cash + Currency — primary row */}
        <div className="mt-4 grid gap-3 @lg:grid-cols-[minmax(0,1fr)_9rem]">
          <label htmlFor={cashId} className="block">
            <span className="mb-1.5 block text-sm font-semibold">{t.zakat.cashLabel}</span>
            <input
              id={cashId}
              type="text"
              inputMode="decimal"
              value={cash}
              onChange={(e) => setCash(sanitizeDecimalInput(e.target.value))}
              placeholder="0"
              className={inputClasses}
              dir="ltr"
              enterKeyHint="next"
              data-testid="input-cash"
              aria-describedby={result && !result.ok && result.reason === 'invalid-input' ? 'error-zakat' : undefined}
            />
          </label>
          <label htmlFor={currencyId} className="block">
            <span className="mb-1.5 block text-sm font-semibold">{t.zakat.currencyLabel}</span>
            <select
              id={currencyId}
              value={currency}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              className={selectClasses}
              dir="ltr"
              data-testid="select-currency"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Gold — prominent */}
        <div className="mt-4 rounded-xl border border-line/60 bg-paper p-4">
          <p className="text-xs font-bold tracking-wide text-ink">{t.zakat.goldHighlight}</p>
          <div className="mt-3 grid gap-3 @lg:grid-cols-2 @3xl:grid-cols-3">
            <label htmlFor={goldWeightId} className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">{t.zakat.weightLabel}</span>
              <input
                id={goldWeightId}
                type="text"
                inputMode="decimal"
                value={goldWeight}
                onChange={(e) => setGoldWeight(sanitizeDecimalInput(e.target.value))}
                placeholder="0"
                className={inputClasses}
                dir="ltr"
                enterKeyHint="next"
                data-testid="input-gold-weight"
              />
            </label>
            <label htmlFor="gold-karat" className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">{t.zakat.purityLabel}</span>
              <select id="gold-karat" value={goldKarat} onChange={(e) => setGoldKarat(e.target.value)} className={selectClasses} dir="ltr" data-testid="select-gold-karat">
                <option value="24">24k (1)</option>
                <option value="22">22k (0.9167)</option>
                <option value="21">21k (0.875)</option>
                <option value="18">18k (0.75)</option>
              </select>
            </label>
            <label htmlFor={goldPriceId} className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">{t.zakat.priceLabel} ({currency})</span>
              <input
                id={goldPriceId}
                type="text"
                inputMode="decimal"
                value={goldPrice}
                onChange={(e) => setGoldPrice(sanitizeDecimalInput(e.target.value))}
                placeholder={currency === 'SAR' ? DEFAULT_GOLD_PRICE_SAR : ''}
                className={inputClasses}
                dir="ltr"
                enterKeyHint="next"
                data-testid="input-gold-price"
              />
            </label>
          </div>
          {currency !== 'SAR' ? (
            <p className="mt-2 text-[11px] leading-4 text-amber-800">
              {t.zakat.currencyPriceHint.replace('{currency}', currency)}
            </p>
          ) : goldPrice === DEFAULT_GOLD_PRICE_SAR ? (
            <p className="mt-2 text-[11px] leading-4 text-muted">
              {t.zakat.examplePriceHint}
            </p>
          ) : null}
        </div>

        {/* Nisab basis — directly under gold, high impact */}
        <div className="mt-4">
          <span className="mb-1.5 block text-sm font-semibold">{t.zakat.nisabBasisLabel}</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t.zakat.nisabBasisLabel}>
            {(['gold', 'silver', 'both'] as const).map((basis) => (
              <button
                key={basis}
                type="button"
                onClick={() => {
                  setNisabBasis(basis)
                  if (basis === 'silver' || basis === 'both') setAdvancedOpen(true)
                }}
                aria-pressed={nisabBasis === basis}
                data-testid={`button-nisab-${basis}`}
                className={`min-h-10 cursor-pointer rounded-full border px-5 py-2.5 text-sm font-semibold transition-colors ${nisabBasis === basis ? 'bg-accent text-paper border-accent shadow-sm' : 'border-line bg-surface text-muted hover:border-accent/30'}`}
              >
                {basis === 'gold' ? t.zakat.nisabGold : basis === 'silver' ? t.zakat.nisabSilver : t.zakat.nisabBoth}
              </button>
            ))}
          </div>
        </div>

        {/* Hawl — gate, directly under nisab */}
        {/* eslint-disable-next-line jsx-a11y/label-has-associated-control -- label wraps checkbox via htmlFor + nesting */}
        <label htmlFor="zakat-hawl" className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <input
            id="zakat-hawl"
            type="checkbox"
            checked={hawlConfirmed}
            onChange={(e) => setHawlConfirmed(e.target.checked)}
            className="mt-0.5 h-5 w-5 rounded border-line text-accent focus:ring-accent"
            data-testid="checkbox-hawl"
            aria-describedby="hawl-help"
          />
          <span className="text-sm leading-5">
            <span className="font-semibold">{t.zakat.hawlLabel}</span>
            <span id="hawl-help" className="block text-xs font-normal text-muted">
              {t.zakat.hawlHint}
            </span>
          </span>
        </label>

        {/* Inline validation inside primary — not hidden at top */}
        {result && !result.ok && (
          <div id="error-zakat" className="mt-4 rounded-xl border border-amber-300 bg-amber-50/60 px-4 py-3" role="alert" data-testid={`status-${result.reason}`}>
            <p className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <AlertTriangleIcon className="h-4 w-4" />
              {result.reason === 'price-required' ? t.zakat.priceRequired : t.zakat.invalidInput}
              <span className="font-normal text-amber-800">{result.details ? `— ${result.details}` : ''}</span>
            </p>
          </div>
        )}
      </section>

      {/* ADVANCED — collapsed by default, progressive disclosure */}
      <details
        className="group rounded-xl border border-line/60 bg-surface/50"
        open={advancedOpen}
        onToggle={(e) => setAdvancedOpen((e.target as HTMLDetailsElement).open)}
        data-testid="details-advanced"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-xs font-semibold">
          <span>{t.zakat.advancedTitle}</span>
          <span className="flex items-center gap-2">
            {hasSecondaryValues && !advancedOpen && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent">{t.zakat.hasValues}</span>}
            <span className="text-muted transition-transform group-open:rotate-180">⌄</span>
          </span>
        </summary>
        <div className="space-y-4 border-t border-line/60 p-4">
          {/* Silver */}
          <div className="rounded-xl border border-line/60 bg-surface p-4">
            <p className="text-xs font-semibold">{t.zakat.silverOptional}</p>
            <div className="mt-3 grid gap-3 @lg:grid-cols-2 @3xl:grid-cols-3">
              <label htmlFor={silverWeightId} className="block">
                <span className="mb-1.5 block text-xs font-medium text-muted">{t.zakat.weightLabel}</span>
                <input
                  id={silverWeightId}
                  type="text"
                  inputMode="decimal"
                  value={silverWeight}
                  onChange={(e) => setSilverWeight(sanitizeDecimalInput(e.target.value))}
                  placeholder="0"
                  className={inputClasses}
                  dir="ltr"
                  data-testid="input-silver-weight"
                />
              </label>
              <label htmlFor="silver-karat" className="block">
                <span className="mb-1.5 block text-xs font-medium text-muted">{t.zakat.purityLabel}</span>
                <select id="silver-karat" value={silverKarat} onChange={(e) => setSilverKarat(e.target.value)} className={selectClasses} dir="ltr" data-testid="select-silver-karat">
                  <option value="999">999‰ (Fine, 0.999)</option>
                  <option value="925">925‰ (Sterling, 0.925)</option>
                  <option value="900">900‰ (0.900)</option>
                  <option value="800">800‰ (0.800)</option>
                </select>
              </label>
              <label htmlFor={silverPriceId} className="block">
                <span className="mb-1.5 block text-xs font-medium text-muted">{t.zakat.priceLabel} ({currency})</span>
                <input
                  id={silverPriceId}
                  type="text"
                  inputMode="decimal"
                  value={silverPrice}
                  onChange={(e) => setSilverPrice(sanitizeDecimalInput(e.target.value))}
                  placeholder={currency === 'SAR' ? DEFAULT_SILVER_PRICE_SAR : ''}
                  className={inputClasses}
                  dir="ltr"
                  data-testid="input-silver-price"
                />
              </label>
            </div>
          </div>

          <div className="grid gap-3 @lg:grid-cols-2">
            <label htmlFor={investmentsId} className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">{t.zakat.investmentsLabel}</span>
              <input
                id={investmentsId}
                type="text"
                inputMode="decimal"
                value={investments}
                onChange={(e) => setInvestments(sanitizeDecimalInput(e.target.value))}
                placeholder="0"
                className={inputClasses}
                dir="ltr"
                data-testid="input-investments"
              />
            </label>
            <label htmlFor={receivablesId} className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">{t.zakat.receivablesLabel}</span>
              <input
                id={receivablesId}
                type="text"
                inputMode="decimal"
                value={receivables}
                onChange={(e) => setReceivables(sanitizeDecimalInput(e.target.value))}
                placeholder="0"
                className={inputClasses}
                dir="ltr"
                data-testid="input-receivables"
              />
            </label>
          </div>

          <label htmlFor={liabilitiesId} className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">{t.zakat.liabilitiesLabel}</span>
            <input
              id={liabilitiesId}
              type="text"
              inputMode="decimal"
              value={liabilities}
              onChange={(e) => setLiabilities(sanitizeDecimalInput(e.target.value))}
              placeholder="0"
              className={inputClasses}
              dir="ltr"
              data-testid="input-liabilities"
            />
          </label>

          <div className="rounded-xl border border-line/40 p-3">
            <label htmlFor={dateId} className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">{t.zakat.valuationDateLabel}</span>
              <input
                id={dateId}
                type="date"
                value={valuationDate}
                onChange={(e) => setValuationDate(e.target.value)}
                className={inputClasses}
                dir="ltr"
                data-testid="input-valuation-date"
              />
            </label>
          </div>
        </div>
      </details>

      <details className="group rounded-xl border border-line/60 bg-surface/50">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-xs font-semibold">
          {t.zakat.whatWeDont} <span className="ms-2 text-muted transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <div className="border-t border-line/60 p-4 text-xs leading-5 text-muted">
          <p>{t.zakat.excludedBody}</p>
          <p className="mt-2">{t.zakat.hawlHint}</p>
        </div>
      </details>

      </Workspace.Pane>
    </Workspace>
  )
}
