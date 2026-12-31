import { useMemo, useState } from 'react'
import { useI18n, type Locale } from '@/i18n'
import { Button, inputClasses } from '@/components/ui'
import { matchesText } from './engine/search'
import { canAddBlock, customTextBlock, manualQuoteBlock } from './engine/blocks'
import { localizeDigits, validateManualQuote } from './engine/resolve'
import { DUA_CATEGORIES, HISN_DUAS, type DuaCategory, type DuaEntry } from './data/duas'
import { CURATED_QUOTES, type CuratedQuote } from './data/quotes'
import { OCCASIONS } from './data/occasions'
import { SURAHS, type SurahText } from './data/quran'
import {
  MAX_BLOCKS,
  type Digits,
  type BlockKind,
  type CardBlock,
  type CardBlockSpec,
  type ManualQuote,
} from './types'

/**
 * The text picker — the primary content surface of Card Studio.
 *
 * Four clean paths: Prophetic Duas (categorized), Quran (with topic shortcuts,
 * direct `2:255` reference jump, and in-surah filtering), Custom Free Text
 * (only the text is required), and Scholar Quotes.
 */

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

type Kind = 'dua' | 'ayah' | 'custom' | 'quote'

const EMPTY_MANUAL: ManualQuote = { text: '', author: '', work: '', locator: '' }

type QuranShortcut = {
  id: string
  nameAr: string
  nameEn: string
  surah: number
  ayahStart: number
  ayahEnd: number
}

const QURAN_SHORTCUTS: QuranShortcut[] = [
  { id: 'kursi', nameAr: 'آية الكرسي', nameEn: 'Ayat al-Kursi', surah: 2, ayahStart: 255, ayahEnd: 255 },
  { id: 'baqarah-end', nameAr: 'أواخر البقرة', nameEn: 'End of Al-Baqarah', surah: 2, ayahStart: 285, ayahEnd: 286 },
  { id: 'serenity', nameAr: 'السكينة', nameEn: 'Serenity', surah: 13, ayahStart: 28, ayahEnd: 28 },
  { id: 'ease', nameAr: 'الفرج واليسر', nameEn: 'Relief & Ease', surah: 94, ayahStart: 5, ayahEnd: 6 },
  { id: 'mercy', nameAr: 'الرحمة والمغفرة', nameEn: 'Mercy', surah: 39, ayahStart: 53, ayahEnd: 53 },
  { id: 'hasanah', nameAr: 'ربنا آتنا حسنة', nameEn: 'Good in Both Worlds', surah: 2, ayahStart: 201, ayahEnd: 201 },
  { id: 'noor', nameAr: 'آية النور', nameEn: 'Verse of Light', surah: 24, ayahStart: 35, ayahEnd: 35 },
  { id: 'shukr', nameAr: 'الشكر', nameEn: 'Gratitude', surah: 14, ayahStart: 7, ayahEnd: 7 },
]

/** Mirrors the parent's `StatusKey`; the parent owns the copy. */
export type PickerNotice = 'limit' | 'duplicate' | 'slotFull'

export type TextPickerProps = {
  blocks: CardBlock[]
  /** Digit preference, so a citation reads the same here as on the card. */
  digits: Digits
  quran: Readonly<Record<number, SurahText>>
  quranErrors: Readonly<Record<number, boolean>>
  /** Ask the parent to warm a surah into the shared cache. */
  ensureSurah: (id: number) => void
  onOffer: (block: CardBlock) => void
  /** Toggle: removes a block that is already on the card. */
  onRemove: (blockId: string) => void
  onStatus: (notice: PickerNotice) => void
  newBlockId: (kind: BlockKind) => string
}

export function TextPicker(props: TextPickerProps) {
  const { t, locale } = useI18n()
  const c = t.cardStudio
  const [tab, setTab] = useState<Kind>('dua')
  const [query, setQuery] = useState('')
  const [insideSurah, setInsideSurah] = useState(false)

  const chosenKeys = useMemo(() => new Set(props.blocks.map(blockKey)), [props.blocks])
  const slotsLeft = MAX_BLOCKS - props.blocks.length

  const tabLabel = (key: Kind) => {
    switch (key) {
      case 'dua':
        return c.tabDua
      case 'ayah':
        return c.tabAyah
      case 'custom':
        return c.tabCustom
      case 'quote':
        return c.tabQuote
    }
  }

  return (
    <section aria-labelledby="card-studio-add" className="flex h-full flex-col">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="card-studio-add" className="text-sm font-semibold text-ink">
          {c.chooseTitle}
        </h2>
        <p
          className={`font-mono-ui text-[11px] ${
            slotsLeft === 0 ? 'font-bold text-clay-deep' : 'text-muted'
          }`}
          role="status"
        >
          {c.slotCounter
            .replace('{used}', String(props.blocks.length))
            .replace('{max}', String(MAX_BLOCKS))}
        </p>
      </div>

      {/* Single-row horizontally scrollable occasions strip so it never pushes content down */}
      <OccasionStrip
        onPick={(specs) => {
          let added = 0
          for (const spec of specs.slice(0, MAX_BLOCKS - props.blocks.length)) {
            const block: CardBlock = { ...spec, id: props.newBlockId(spec.kind) } as CardBlock
            if (canAddBlock(props.blocks, block).ok) {
              props.onOffer(block)
              added += 1
            }
          }
          if (added === 0) props.onStatus('slotFull')
        }}
      />

      <div
        role="tablist"
        aria-label={c.chooseTitle}
        className="mt-3 flex flex-wrap gap-1 rounded-full border border-line/80 p-1"
      >
        {(['dua', 'ayah', 'custom', 'quote'] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => {
              setTab(key)
              setQuery('')
              setInsideSurah(false)
            }}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${FOCUS_RING} ${
              tab === key
                ? 'bg-accent text-paper'
                : 'text-muted hover:text-accent'
            }`}
          >
            {tabLabel(key)}
          </button>
        ))}
      </div>

      {tab !== 'custom' && (
        <label className="mt-3 block text-[11px] font-semibold text-muted">
          <span className="sr-only">{c.searchLabel}</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={
              tab === 'dua'
                ? c.duaSearchPlaceholder
                : tab === 'ayah'
                  ? insideSurah
                    ? c.ayahFilterInSurah
                    : c.ayahSearchPlaceholder
                  : c.quoteSearchPlaceholder
            }
            dir="auto"
            className={inputClasses}
          />
        </label>
      )}

      <div className="mt-3 min-h-0 flex-1 lg:overflow-y-auto lg:overscroll-contain">
        {tab === 'dua' && (
          <DuaResults {...props} query={query} chosenKeys={chosenKeys} locale={locale} />
        )}
        {tab === 'ayah' && (
          <VerseBrowser
            {...props}
            query={query}
            slotsLeft={slotsLeft}
            onClearQuery={() => setQuery('')}
            onSurahOpenChange={setInsideSurah}
          />
        )}
        {tab === 'custom' && (
          <CustomComposer
            slotsLeft={slotsLeft}
            onOffer={props.onOffer}
            onStatus={props.onStatus}
            newBlockId={props.newBlockId}
          />
        )}
        {tab === 'quote' && (
          <QuoteResults {...props} query={query} chosenKeys={chosenKeys} locale={locale} />
        )}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ rows */

function ResultRow({
  chosen,
  disabled,
  title,
  meta,
  arabic,
  onToggle,
  endAdornment,
}: {
  chosen: boolean
  disabled?: boolean
  title: string
  meta?: string
  arabic: string
  onToggle: () => void
  endAdornment?: React.ReactNode
}) {
  const { t } = useI18n()
  const c = t.cardStudio
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={chosen}
      disabled={disabled}
      data-testid="picker-row"
      className={`flex w-full cursor-pointer items-start gap-3 border-b border-line/50 px-4 py-3 text-start transition-colors last:border-b-0 ${FOCUS_RING} ${
        chosen
          ? 'bg-accent-soft/40'
          : disabled
            ? 'cursor-not-allowed opacity-55'
            : 'hover:bg-accent-soft/25'
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-semibold text-ink">{title}</span>
          {endAdornment}
        </span>
        <span
          dir="rtl"
          lang="ar"
          translate="no"
          spellCheck={false}
          className="mt-1 block font-display text-sm leading-7 text-muted"
        >
          {arabic}
        </span>
        {meta && (
          <span dir="ltr" className="mt-1 block font-mono-ui text-[11px] text-muted">
            {meta}
          </span>
        )}
        {chosen && (
          <span className="mt-1.5 block text-[11px] font-bold text-accent">
            {c.alreadyAdded}
          </span>
        )}
      </span>
    </button>
  )
}

/* --------------------------------------------------------------- occasions */

function blockKey(block: CardBlock): string {
  if (block.kind === 'ayah') return `ayah:${block.surah}:${block.ayahStart}:${block.ayahEnd}`
  if (block.kind === 'dua') return `dua:${block.duaId}`
  if (block.kind === 'custom') return `custom:${block.text.trim()}`
  return 'quoteId' in block ? `quote:${block.quoteId}` : `manual:${block.manual.text}`
}

function OccasionStrip({ onPick }: { onPick: (specs: CardBlockSpec[]) => void }) {
  const { locale, t } = useI18n()
  const c = t.cardStudio
  return (
    <div className="mt-2.5">
      <p className="text-[11px] font-semibold text-muted">{c.occasionStartTitle}</p>
      <ul className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1">
        {OCCASIONS.map((occasion) => (
          <li key={occasion.id} className="shrink-0">
            <button
              type="button"
              onClick={() => onPick(occasion.blocks)}
              title={locale === 'ar' ? occasion.hintAr : occasion.hintEn}
              className={`cursor-pointer whitespace-nowrap rounded-full border border-line/80 bg-surface/70 px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-accent/40 hover:text-accent ${FOCUS_RING}`}
            >
              {locale === 'ar' ? occasion.nameAr : occasion.nameEn}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* -------------------------------------------------------------------- duas */

const CATEGORY_BY_ID = new Map(DUA_CATEGORIES.map((cat) => [cat.id, cat]))

function DuaResults({
  blocks,
  digits,
  query,
  chosenKeys,
  locale,
  onOffer,
  onRemove,
  onStatus,
  newBlockId,
}: TextPickerProps & { query: string; chosenKeys: Set<string>; locale: Locale }) {
  const { t } = useI18n()
  const c = t.cardStudio
  const [category, setCategory] = useState<'all' | DuaCategory>('all')

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: HISN_DUAS.length }
    for (const cat of DUA_CATEGORIES) {
      counts[cat.id] = HISN_DUAS.filter((dua) => dua.categories.includes(cat.id)).length
    }
    return counts
  }, [])

  const rows = useMemo(() => {
    const byCategory =
      category === 'all'
        ? HISN_DUAS
        : HISN_DUAS.filter((dua) => dua.categories.includes(category))
    return byCategory.filter((dua) => {
      const catNames = dua.categories.flatMap((id) => {
        const meta = CATEGORY_BY_ID.get(id)
        return meta ? [meta.nameAr, meta.nameEn] : []
      })
      return matchesText(query, [
        dua.arabic,
        dua.titleEn,
        dua.titleAr,
        dua.source,
        dua.hisnRef,
        dua.hisnRefAr,
        ...catNames,
      ])
    })
  }, [query, category])

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label={c.duaCategoryLabel}
        className="flex gap-1.5 overflow-x-auto pb-1"
      >
        <button
          type="button"
          aria-pressed={category === 'all'}
          onClick={() => setCategory('all')}
          className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${FOCUS_RING} ${
            category === 'all'
              ? 'border-accent bg-accent text-paper'
              : 'border-line/80 bg-surface/70 text-muted hover:border-accent/40 hover:text-accent'
          }`}
        >
          {c.duaCategoryAll}
          <span className={`ms-1.5 font-mono-ui text-[10px] ${category === 'all' ? 'text-paper/80' : 'text-muted'}`}>
            {localizeDigits(String(categoryCounts.all), digits)}
          </span>
        </button>
        {DUA_CATEGORIES.map((cat) => {
          const active = category === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(cat.id)}
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${FOCUS_RING} ${
                active
                  ? 'border-accent bg-accent text-paper'
                  : 'border-line/80 bg-surface/70 text-muted hover:border-accent/40 hover:text-accent'
              }`}
            >
              {locale === 'ar' ? cat.nameAr : cat.nameEn}
              <span className={`ms-1.5 font-mono-ui text-[10px] ${active ? 'text-paper/80' : 'text-muted'}`}>
                {localizeDigits(String(categoryCounts[cat.id] ?? 0), digits)}
              </span>
            </button>
          )
        })}
      </div>

      <ResultList empty={c.duaEmpty}>
        {rows.map((dua: DuaEntry) => {
          const primaryCat = CATEGORY_BY_ID.get(dua.categories[0])
          return (
            <ResultRow
              key={dua.id}
              chosen={chosenKeys.has(`dua:${dua.id}`)}
              title={locale === 'ar' ? dua.titleAr : dua.titleEn}
              arabic={dua.arabic}
              meta={`${localizeDigits(dua.source, digits)} · ${locale === 'ar' ? dua.hisnRefAr : dua.hisnRef}`}
              endAdornment={
                category === 'all' && primaryCat ? (
                  <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent">
                    {locale === 'ar' ? primaryCat.nameAr : primaryCat.nameEn}
                  </span>
                ) : undefined
              }
              onToggle={() => toggle(
                `dua:${dua.id}`,
                blocks,
                onOffer,
                onRemove,
                onStatus,
                { id: newBlockId('dua'), kind: 'dua', duaId: dua.id },
              )}
            />
          )
        })}
      </ResultList>
    </div>
  )
}

/* ------------------------------------------------------------- custom text */

function CustomComposer({
  slotsLeft,
  onOffer,
  onStatus,
  newBlockId,
}: {
  slotsLeft: number
  onOffer: (block: CardBlock) => void
  onStatus: (notice: PickerNotice) => void
  newBlockId: (kind: BlockKind) => string
}) {
  const { t } = useI18n()
  const c = t.cardStudio
  const [text, setText] = useState('')
  const [attribution, setAttribution] = useState('')
  const [error, setError] = useState(false)

  const charCount = text.trim().length

  return (
    <div className="rounded-2xl border border-line/70 bg-surface/40 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold text-ink">{c.customTitle}</h3>
        <span
          className={`font-mono-ui text-[11px] ${
            charCount > 320 ? 'font-bold text-clay-deep' : 'text-muted'
          }`}
        >
          {c.customCharCount.replace('{count}', String(charCount))}
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-5 text-muted">{c.customHint}</p>

      <div className="mt-3 space-y-3">
        <label className="block text-[11px] font-semibold text-muted">
          {c.customTextLabel}
          <textarea
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              if (error) setError(false)
            }}
            placeholder={c.customTextPlaceholder}
            dir="auto"
            rows={4}
            className={`${inputClasses} mt-1 resize-y font-display text-base leading-8`}
          />
        </label>

        <label className="block text-[11px] font-semibold text-muted">
          {c.customAttrLabel}
          <input
            value={attribution}
            onChange={(event) => setAttribution(event.target.value)}
            placeholder={c.customAttrPlaceholder}
            dir="auto"
            className={`${inputClasses} mt-1`}
          />
        </label>
      </div>

      {error && (
        <p className="mt-2 text-xs font-semibold text-danger" role="alert">
          {c.customInvalid}
        </p>
      )}

      <Button
        variant="primary"
        disabled={slotsLeft <= 0}
        onClick={() => {
          if (slotsLeft <= 0) {
            onStatus('slotFull')
            return
          }
          if (!text.trim()) {
            setError(true)
            return
          }
          setError(false)
          onOffer(customTextBlock(text, attribution, newBlockId('custom')))
          setText('')
          setAttribution('')
        }}
        className="mt-3 px-4 py-2 text-xs"
      >
        {c.customAdd}
      </Button>
    </div>
  )
}

/* ------------------------------------------------------------------ quotes */

function QuoteResults({
  blocks,
  query,
  chosenKeys,
  locale,
  onOffer,
  onRemove,
  onStatus,
  newBlockId,
}: TextPickerProps & { query: string; chosenKeys: Set<string>; locale: Locale }) {
  const { t } = useI18n()
  const c = t.cardStudio
  const [manual, setManual] = useState<ManualQuote>(EMPTY_MANUAL)
  const [manualError, setManualError] = useState(false)

  const rows = useMemo(
    () =>
      CURATED_QUOTES.filter((quote) =>
        matchesText(query, [
          quote.arabic,
          quote.authorEn,
          quote.authorAr,
          quote.workEn,
          quote.workAr,
        ]),
      ),
    [query],
  )

  return (
    <div className="space-y-5">
      <ResultList empty={c.duaEmpty}>
        {rows.map((quote: CuratedQuote) => (
          <ResultRow
            key={quote.id}
            chosen={chosenKeys.has(`quote:${quote.id}`)}
            title={locale === 'ar' ? quote.authorAr : quote.authorEn}
            arabic={quote.arabic}
            meta={locale === 'ar' ? quote.workAr : quote.workEn}
            endAdornment={
              !quote.verified ? (
                <span className="rounded-full bg-clay-soft px-2 py-0.5 text-[10px] font-bold text-clay-deep">
                  {c.quoteReviewBadge}
                </span>
              ) : undefined
            }
            onToggle={() => toggle(
              `quote:${quote.id}`,
              blocks,
              onOffer,
              onRemove,
              onStatus,
              { id: newBlockId('quote'), kind: 'quote', quoteId: quote.id },
            )}
          />
        ))}
      </ResultList>

      <details className="group rounded-2xl border border-line/70">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-semibold text-ink">
          <span>{c.quoteCustomTitle}</span>
          <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">
            ▾
          </span>
        </summary>
        <div className="border-t border-line/60 p-4">
          <p className="text-[11px] leading-5 text-muted">{c.quoteCustomNote}</p>
          <div className="mt-3 grid grid-cols-1 gap-3 @lg:grid-cols-2">
            <label className="text-[11px] font-semibold text-muted @lg:col-span-2">
              {c.quoteCustomArabic}
              <textarea
                value={manual.text}
                onChange={(event) => setManual({ ...manual, text: event.target.value })}
                placeholder={c.quoteCustomArabicPlaceholder}
                dir="rtl"
                lang="ar"
                spellCheck={false}
                rows={3}
                className={`${inputClasses} mt-1 resize-y font-display`}
              />
            </label>
            {(
              [
                ['author', c.quoteCustomAuthor, c.quoteCustomAuthorPlaceholder],
                ['work', c.quoteCustomWork, c.quoteCustomWorkPlaceholder],
                ['locator', c.quoteCustomLocator, c.quoteCustomLocatorPlaceholder],
              ] as const
            ).map(([field, label, placeholder]) => (
              <label key={field} className="text-[11px] font-semibold text-muted">
                {label}
                <input
                  value={manual[field]}
                  onChange={(event) => setManual({ ...manual, [field]: event.target.value })}
                  placeholder={placeholder}
                  dir="auto"
                  className={`${inputClasses} mt-1`}
                />
              </label>
            ))}
          </div>
          {manualError && (
            <p className="mt-2 text-xs font-semibold text-danger" role="alert">
              {c.quoteInvalid}
            </p>
          )}
          <Button
            variant="outline"
            onClick={() => {
              if (!validateManualQuote(manual)) {
                setManualError(true)
                return
              }
              setManualError(false)
              onOffer(manualQuoteBlock(manual, newBlockId('quote')))
              setManual(EMPTY_MANUAL)
            }}
            className="mt-3 px-4 py-2 text-xs"
          >
            {c.quoteCustomAdd}
          </Button>
        </div>
      </details>
    </div>
  )
}

/* -------------------------------------------------------------- ayah browser */

/** Parse direct Quran reference queries like `2:255`, `2:285-286`, or `البقرة 255`. */
function parseAyahRef(raw: string): { surah: number; start: number; end: number } | null {
  const cleaned = raw
    .trim()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  if (!cleaned) return null

  // Pattern 1: numeric `surah:start` or `surah:start-end`
  const numMatch = cleaned.match(/^(\d{1,3})\s*[:：]\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?$/)
  if (numMatch) {
    const surah = Number(numMatch[1])
    const start = Number(numMatch[2])
    const end = numMatch[3] ? Number(numMatch[3]) : start
    const meta = SURAHS[surah - 1]
    if (meta && start >= 1 && end >= start && end <= meta.ayahCount) {
      return { surah, start, end }
    }
    return null
  }

  // Pattern 2: surah name + verse number, e.g. `البقرة 255` or `Baqarah 255-256`
  const nameMatch = cleaned.match(/^(.+?)\s+(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?$/)
  if (nameMatch) {
    const namePart = nameMatch[1]!.trim()
    const start = Number(nameMatch[2])
    const end = nameMatch[3] ? Number(nameMatch[3]) : start
    const meta = SURAHS.find((s) => matchesText(namePart, [s.nameAr, s.nameEn]))
    if (meta && start >= 1 && end >= start && end <= meta.ayahCount) {
      return { surah: meta.id, start, end }
    }
  }

  return null
}

const PAGE_SIZE = 40

function VerseBrowser({
  quran,
  quranErrors,
  ensureSurah,
  blocks,
  query,
  slotsLeft,
  onOffer,
  onRemove,
  onStatus,
  newBlockId,
  onClearQuery,
  onSurahOpenChange,
}: TextPickerProps & {
  query: string
  slotsLeft: number
  onClearQuery: () => void
  onSurahOpenChange: (open: boolean) => void
}) {
  const { locale, t } = useI18n()
  const c = t.cardStudio
  const [surahId, setSurahId] = useState<number | null>(null)
  const [from, setFrom] = useState(1)
  const [to, setTo] = useState(1)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const chosenKeys = useMemo(() => new Set(blocks.map(blockKey)), [blocks])

  const directRef = useMemo(() => (surahId === null ? parseAyahRef(query) : null), [surahId, query])

  const surahs = useMemo(
    () =>
      SURAHS.filter((surah) =>
        matchesText(query, [surah.nameEn, surah.nameAr, String(surah.id)]),
      ),
    [query],
  )

  const activeText = surahId !== null ? quran[surahId] : undefined
  const filteredAyat = useMemo(() => {
    if (!activeText) return []
    const items = activeText.ayat.map((ayah, index) => ({ number: index + 1, ayah }))
    if (!query.trim()) return items
    return items.filter((item) => matchesText(query, [item.ayah, String(item.number)]))
  }, [activeText, query])

  if (surahId === null) {
    const directMeta = directRef ? SURAHS[directRef.surah - 1] : null
    const directLabel = directRef && directMeta
      ? `${locale === 'ar' ? directMeta.nameAr : directMeta.nameEn} ${directRef.surah}:${directRef.start}${
          directRef.end > directRef.start ? `–${directRef.end}` : ''
        }`
      : null

    return (
      <div className="space-y-3">
        {/* Curated topic & famous-verse shortcuts */}
        {!query.trim() && (
          <div>
            <p className="text-[11px] font-semibold text-muted">{c.ayahTopicsLabel}</p>
            <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1">
              {QURAN_SHORTCUTS.map((sc) => {
                const key = `ayah:${sc.surah}:${sc.ayahStart}:${sc.ayahEnd}`
                const chosen = chosenKeys.has(key)
                return (
                  <button
                    key={sc.id}
                    type="button"
                    aria-pressed={chosen}
                    onClick={() => {
                      ensureSurah(sc.surah)
                      toggle(
                        key,
                        blocks,
                        onOffer,
                        onRemove,
                        onStatus,
                        {
                          id: newBlockId('ayah'),
                          kind: 'ayah',
                          surah: sc.surah,
                          ayahStart: sc.ayahStart,
                          ayahEnd: sc.ayahEnd,
                        },
                      )
                    }}
                    className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${FOCUS_RING} ${
                      chosen
                        ? 'border-accent bg-accent text-paper'
                        : 'border-line/80 bg-surface/70 text-ink hover:border-accent/40 hover:text-accent'
                    }`}
                  >
                    {locale === 'ar' ? sc.nameAr : sc.nameEn}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Instant 1-click reference jump (e.g. `2:255` or `البقرة 255`) */}
        {directRef && directLabel && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent-soft/35 px-4 py-2.5">
            <span className="text-xs font-semibold text-ink">{directLabel}</span>
            <Button
              variant="primary"
              disabled={slotsLeft <= 0}
              onClick={() => {
                ensureSurah(directRef.surah)
                onOffer({
                  id: newBlockId('ayah'),
                  kind: 'ayah',
                  surah: directRef.surah,
                  ayahStart: directRef.start,
                  ayahEnd: directRef.end,
                })
                onClearQuery()
              }}
              className="px-3 py-1.5 text-xs"
            >
              {c.ayahJumpAdd.replace('{ref}', `${directRef.surah}:${directRef.start}${directRef.end > directRef.start ? `-${directRef.end}` : ''}`)}
            </Button>
          </div>
        )}

        <ResultList empty={c.duaEmpty}>
          {surahs.map((surah) => (
            <button
              key={surah.id}
              type="button"
              onClick={() => {
                setSurahId(surah.id)
                setFrom(1)
                setTo(1)
                setVisibleCount(PAGE_SIZE)
                onClearQuery()
                onSurahOpenChange(true)
                ensureSurah(surah.id)
              }}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 border-b border-line/50 px-4 py-3 text-start transition-colors last:border-b-0 hover:bg-accent-soft/25 ${FOCUS_RING}`}
            >
              <span className="min-w-0">
                <span className="text-sm font-semibold text-ink">
                  {locale === 'ar' ? surah.nameAr : surah.nameEn}
                </span>
                <span dir="ltr" className="ms-2 font-mono-ui text-[11px] text-muted">
                  {surah.id}
                </span>
              </span>
              <span className="shrink-0 text-[11px] text-muted">
                {locale === 'ar'
                  ? `${surah.ayahCount} آية`
                  : `${surah.ayahCount} ${surah.ayahCount === 1 ? c.ayahUnit : c.ayahUnitPlural}`}
              </span>
            </button>
          ))}
        </ResultList>
      </div>
    )
  }

  const meta = SURAHS[surahId - 1]!
  const text = activeText
  const error = quranErrors[surahId] === true
  const maxVerse = text ? text.ayat.length : meta.ayahCount
  const start = Math.max(1, Math.min(from, to))
  const end = Math.min(maxVerse, Math.max(from, to))
  const rangePreviewText = text ? text.ayat.slice(start - 1, end).join(' ') : ''

  const shownAyat = query.trim() ? filteredAyat : filteredAyat.slice(0, visibleCount)
  const remaining = filteredAyat.length - shownAyat.length

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setSurahId(null)
            onClearQuery()
            onSurahOpenChange(false)
          }}
          className={`cursor-pointer rounded-full border border-line/80 px-3 py-1.5 text-xs font-medium text-ink hover:border-accent/40 hover:text-accent ${FOCUS_RING}`}
        >
          ← {c.browseSurahs}
        </button>
        <span className="text-sm font-semibold text-ink">
          {locale === 'ar' ? meta.nameAr : `${meta.id}. ${meta.nameEn}`}
        </span>
      </div>

      {/* Range selector with live preview snippet */}
      <div className="mt-3 rounded-xl border border-line/70 bg-surface/40 p-3">
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-[11px] font-semibold text-muted">
            {c.fromAyahLabel}
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={maxVerse}
              value={from}
              onChange={(event) =>
                setFrom(Math.max(1, Math.min(maxVerse, Number(event.target.value) || 1)))
              }
              dir="ltr"
              className={`${inputClasses} mt-1 w-20 px-3 py-2`}
            />
          </label>
          <label className="text-[11px] font-semibold text-muted">
            {c.toAyahLabel}
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={maxVerse}
              value={to}
              onChange={(event) =>
                setTo(Math.max(1, Math.min(maxVerse, Number(event.target.value) || 1)))
              }
              dir="ltr"
              className={`${inputClasses} mt-1 w-20 px-3 py-2`}
            />
          </label>
          <Button
            variant="outline"
            disabled={slotsLeft <= 0}
            onClick={() =>
              onOffer({
                id: newBlockId('ayah'),
                kind: 'ayah',
                surah: surahId,
                ayahStart: start,
                ayahEnd: end,
              })
            }
            className="px-3 py-2 text-xs"
          >
            {c.addRange}
          </Button>
          <span dir="ltr" className="ms-auto font-mono-ui text-[11px] text-muted">
            {surahId}:{start}
            {end > start ? `-${end}` : ''}
          </span>
        </div>
        {rangePreviewText && end > start && (
          <div className="mt-2.5 border-t border-line/50 pt-2">
            <p className="text-[10px] font-semibold text-muted">
              {c.ayahRangePreview.replace('{count}', String(end - start + 1))}
            </p>
            <p dir="rtl" lang="ar" className="mt-0.5 line-clamp-2 font-display text-xs leading-6 text-muted">
              {rangePreviewText}
            </p>
          </div>
        )}
      </div>

      {!text && !error && (
        <p className="mt-3 text-xs text-muted" role="status">
          {c.ayahLoading}
        </p>
      )}
      {error && (
        <p className="mt-3 text-xs font-semibold text-danger" role="alert">
          {c.ayahLoadFailed}
        </p>
      )}

      {text && (
        <>
          <ul className="mt-3 overflow-hidden rounded-xl border border-line/70">
            {shownAyat.length === 0 ? (
              <li className="px-4 py-6 text-center text-xs text-muted">{c.duaEmpty}</li>
            ) : (
              shownAyat.map(({ number, ayah }) => {
                const key = `ayah:${surahId}:${number}:${number}`
                return (
                  <ResultRow
                    key={number}
                    chosen={chosenKeys.has(key)}
                    title={`${surahId}:${number}`}
                    arabic={ayah}
                    onToggle={() => toggle(
                      key,
                      blocks,
                      onOffer,
                      onRemove,
                      onStatus,
                      { id: newBlockId('ayah'), kind: 'ayah', surah: surahId, ayahStart: number, ayahEnd: number },
                    )}
                  />
                )
              })
            )}
          </ul>
          {remaining > 0 && (
            <Button
              variant="outline"
              onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              className="mt-3 w-full py-2 text-xs"
            >
              {c.ayahLoadMore.replace('{remaining}', String(remaining))}
            </Button>
          )}
        </>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ shared */

function ResultList({
  children,
  empty,
}: {
  children: React.ReactNode
  empty: string
}) {
  const isEmpty = Array.isArray(children) ? children.length === 0 : !children
  return (
    <ul className="overflow-hidden rounded-xl border border-line/70">
      {isEmpty ? (
        <li className="px-4 py-6 text-center text-xs text-muted">{empty}</li>
      ) : (
        children
      )}
    </ul>
  )
}

function toggle(
  key: string,
  blocks: CardBlock[],
  onOffer: (block: CardBlock) => void,
  onRemove: (blockId: string) => void,
  onStatus: (notice: PickerNotice) => void,
  block: CardBlock,
) {
  const existing = blocks.find((candidate) => blockKey(candidate) === key)
  if (existing) {
    onRemove(existing.id)
    return
  }
  const outcome = canAddBlock(blocks, block)
  if (!outcome.ok) {
    onStatus(outcome.reason)
    return
  }
  onOffer(block)
}
