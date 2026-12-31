/**
 * Safe Arabic text normalization for search, matching, and word counting.
 *
 * CRITICAL RULE: These helpers are for *indexing and comparison only*.
 * Never mutate canonical Uthmani Quran strings before display or export —
 * always map match spans back to the immutable source text.
 */

const TASHKEEL_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g
const TATWEEL_RE = /\u0640/g
const QURAN_MARKS_RE = /[\u06DD\u06DE\u06E9\uFD3E\uFD3F\u200C\u200D]/g

/** Removes Arabic diacritics, superscript alef, and Quranic stop marks. */
export function stripArabicDiacritics(input: string): string {
  return input.replace(TASHKEEL_RE, '').replace(TATWEEL_RE, '').replace(QURAN_MARKS_RE, '')
}

/**
 * Normalizes Arabic orthographic variants (hamza/alef forms, alef maqsura,
 * ta marbuta, hamza on waw/ya) for fuzzy lookup while preserving word breaks.
 */
export function normalizeArabicForMatch(input: string): string {
  return stripArabicDiacritics(input)
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ؤئ]/g, 'ء')
    .replace(/[^\u0621-\u064A0-9a-zA-Z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export type IndexedToken = {
  /** Original substring from the draft */
  raw: string
  /** Normalized comparison token */
  norm: string
  /** Inclusive start offset in the original string */
  start: number
  /** Exclusive end offset in the original string */
  end: number
}

/**
 * Tokenizes Arabic/mixed text into normalized tokens while retaining exact
 * character offsets into the original draft for surgical highlighting/replacement.
 */
export function tokenizeArabicWithOffsets(input: string): IndexedToken[] {
  const tokens: IndexedToken[] = []
  const re = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+/g
  let match: RegExpExecArray | null
  while ((match = re.exec(input)) !== null) {
    const raw = match[0]
    const norm = normalizeArabicForMatch(raw)
    if (!norm) continue
    tokens.push({
      raw,
      norm,
      start: match.index,
      end: match.index + raw.length,
    })
  }
  return tokens
}

/** Counts spoken words in Arabic/mixed prose, ignoring standalone diacritics & ornament marks. */
export function countSpokenWords(input: string): { total: number; longArabic: number } {
  const cleaned = stripArabicDiacritics(input)
    .replace(/[«»""''()[\]{}.,;:!?؟،؛—–\-/\\|…]/g, ' ')
    .trim()
  if (!cleaned) return { total: 0, longArabic: 0 }
  const words = cleaned.split(/\s+/).filter(Boolean)
  let longArabic = 0
  for (const w of words) {
    if (/[\u0621-\u064A]/.test(w) && w.length >= 7) {
      longArabic += 1
    }
  }
  return { total: words.length, longArabic }
}

/** Formats digits according to Arabic-Indic or Western preference. */
export function formatDigits(value: string | number, style: 'latn' | 'arab'): string {
  const str = String(value)
  if (style === 'latn') return str
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
  return str.replace(/\d/g, (d) => map[Number(d)] ?? d)
}
