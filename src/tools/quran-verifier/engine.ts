import {
  formatDigits,
  normalizeArabicForMatch,
  tokenizeArabicWithOffsets,
} from '@/lib/arabic-normalize'
import { SURAHS, type SurahText } from '@/tools/card-studio/data/quran'

export type CitationFormat = 'whatsapp' | 'markdown' | 'academic' | 'article'
export type DigitStyle = 'latn' | 'arab'

export type AyahRecord = {
  surah: number
  ayah: number
  surahNameAr: string
  surahNameEn: string
  uthmani: string
  normWords: string[]
}

export type MatchConfidence = 'exact' | 'fixable' | 'partial'

export type DetectedVerseMatch = {
  id: string
  /** Character span in the original draft */
  start: number
  end: number
  originalSpan: string
  surah: number
  ayahStart: number
  ayahEnd: number
  surahNameAr: string
  surahNameEn: string
  canonicalUthmani: string
  confidence: MatchConfidence
  /** Normalized edit/overlap score 0..1 */
  score: number
  isPartial: boolean
}

export type AuditSummary = {
  totalMatches: number
  exactCount: number
  fixableCount: number
  partialCount: number
  datasetLabel: string
}

const CONTEXT_CUES = ['قال تعالى', 'قوله تعالى', 'قال الله', 'يقول الله', 'في سورة', 'سورة']

/** Build a lightweight normalized token index from loaded Tanzil surahs. */
export function buildSurahIndex(loadedSurahs: SurahText[]): AyahRecord[] {
  const records: AyahRecord[] = []
  for (const s of loadedSurahs) {
    const meta = SURAHS.find((m) => m.id === s.surah)
    if (!meta) continue
    s.ayat.forEach((uthmani, idx) => {
      const norm = normalizeArabicForMatch(uthmani)
      const normWords = norm ? norm.split(' ') : []
      if (normWords.length === 0) return
      records.push({
        surah: s.surah,
        ayah: idx + 1,
        surahNameAr: meta.nameAr,
        surahNameEn: meta.nameEn,
        uthmani,
        normWords,
      })
    })
  }
  return records
}

/**
 * Detects Quran verses inside a raw Arabic draft using an inverted 3-gram index
 * over normalized tokens, guarding against short everyday phrases unless cued.
 * Canonical Uthmani text is NEVER mutated.
 */
export function detectVersesInDraft(
  draft: string,
  records: AyahRecord[],
): DetectedVerseMatch[] {
  if (!draft.trim() || records.length === 0) return []

  const draftTokens = tokenizeArabicWithOffsets(draft)
  if (draftTokens.length < 3) return []

  // Build 3-gram inverted index: "w0 w1 w2" -> list of { recIdx, wordOffset }
  const trigramMap = new Map<string, Array<{ recIdx: number; offset: number }>>()
  records.forEach((rec, recIdx) => {
    for (let i = 0; i <= rec.normWords.length - 3; i += 1) {
      const key = `${rec.normWords[i]} ${rec.normWords[i + 1]} ${rec.normWords[i + 2]}`
      const bucket = trigramMap.get(key)
      if (bucket) {
        if (bucket.length < 8) bucket.push({ recIdx, offset: i })
      } else {
        trigramMap.set(key, [{ recIdx, offset: i }])
      }
    }
  })

  const matches: DetectedVerseMatch[] = []
  let cursor = 0

  while (cursor <= draftTokens.length - 3) {
    const triKey = `${draftTokens[cursor]!.norm} ${draftTokens[cursor + 1]!.norm} ${draftTokens[cursor + 2]!.norm}`
    const candidates = trigramMap.get(triKey)
    if (!candidates || candidates.length === 0) {
      cursor += 1
      continue
    }

    let best: {
      recStart: number
      recEnd: number
      draftEnd: number
      matchedWords: number
      isPartial: boolean
      score: number
    } | null = null

    for (const cand of candidates) {
      const rec = records[cand.recIdx]!
      // Extend forward across this ayah (and up to 2 consecutive ayat)
      let dIdx = cursor
      let rIdx = cand.recIdx
      let wIdx = cand.offset
      let matched = 0
      let allowedMisses = 1
      let lastRecIdx = cand.recIdx

      while (dIdx < draftTokens.length && rIdx < records.length) {
        const curRec = records[rIdx]!
        if (wIdx >= curRec.normWords.length) {
          // Move to next ayah in same surah if contiguous
          const nextRec = records[rIdx + 1]
          if (
            nextRec &&
            nextRec.surah === curRec.surah &&
            nextRec.ayah === curRec.ayah + 1 &&
            rIdx - cand.recIdx < 3
          ) {
            rIdx += 1
            wIdx = 0
            continue
          }
          break
        }

        if (draftTokens[dIdx]!.norm === curRec.normWords[wIdx]) {
          matched += 1
          lastRecIdx = rIdx
          dIdx += 1
          wIdx += 1
        } else if (allowedMisses > 0) {
          // Allow 1-word orthographic slip or omission
          if (
            dIdx + 1 < draftTokens.length &&
            wIdx + 1 < curRec.normWords.length &&
            draftTokens[dIdx + 1]!.norm === curRec.normWords[wIdx + 1]
          ) {
            allowedMisses -= 1
            dIdx += 1
            wIdx += 1
          } else {
            break
          }
        } else {
          break
        }
      }

      const startChar = draftTokens[cursor]!.start
      const beforeSlice = draft.slice(Math.max(0, startChar - 30), startChar)
      const hasCue =
        beforeSlice.includes('﴿') ||
        beforeSlice.includes('"') ||
        beforeSlice.includes('«') ||
        CONTEXT_CUES.some((cue) => beforeSlice.includes(cue))

      // Guard against common 3-word everyday phrases unless contextually cued or full short ayah
      const isFullShortAyah =
        cand.offset === 0 &&
        lastRecIdx === cand.recIdx &&
        matched === rec.normWords.length &&
        rec.normWords.length >= 3

      if (matched < 4 && !hasCue && !isFullShortAyah) {
        continue
      }

      const totalRecWords = records
        .slice(cand.recIdx, lastRecIdx + 1)
        .reduce((sum, r) => sum + r.normWords.length, 0)
      const isPartial = cand.offset > 0 || matched < totalRecWords * 0.85
      const score = Math.min(1, matched / Math.max(matched, totalRecWords))

      if (!best || matched > best.matchedWords || (matched === best.matchedWords && score > best.score)) {
        best = {
          recStart: cand.recIdx,
          recEnd: lastRecIdx,
          draftEnd: dIdx,
          matchedWords: matched,
          isPartial,
          score,
        }
      }
    }

    if (best) {
      const startTok = draftTokens[cursor]!
      const endTok = draftTokens[best.draftEnd - 1]!
      let spanStart = startTok.start
      let spanEnd = endTok.end
      // Include surrounding ornate brackets if present
      if (spanStart > 0 && draft[spanStart - 1] === '﴿') spanStart -= 1
      if (spanEnd < draft.length && draft[spanEnd] === '﴾') spanEnd += 1

      const firstRec = records[best.recStart]!
      const lastRec = records[best.recEnd]!
      const canonicalUthmani = records
        .slice(best.recStart, best.recEnd + 1)
        .map((r) => r.uthmani)
        .join(' ۝ ')

      const originalSpan = draft.slice(spanStart, spanEnd)
      const strippedOriginal = originalSpan.replace(/[﴿﴾]/g, '').trim()
      const isExact = !best.isPartial && strippedOriginal === canonicalUthmani.trim()

      matches.push({
        id: `${firstRec.surah}:${firstRec.ayah}-${lastRec.ayah}@${spanStart}`,
        start: spanStart,
        end: spanEnd,
        originalSpan,
        surah: firstRec.surah,
        ayahStart: firstRec.ayah,
        ayahEnd: lastRec.ayah,
        surahNameAr: firstRec.surahNameAr,
        surahNameEn: firstRec.surahNameEn,
        canonicalUthmani,
        confidence: isExact ? 'exact' : best.isPartial ? 'partial' : 'fixable',
        score: best.score,
        isPartial: best.isPartial,
      })

      cursor = best.draftEnd
    } else {
      cursor += 1
    }
  }

  return matches
}

export function formatVerseCitation(
  match: DetectedVerseMatch,
  format: CitationFormat,
  digits: DigitStyle,
  locale: 'ar' | 'en',
): string {
  const rangeStr =
    match.ayahStart === match.ayahEnd
      ? formatDigits(match.ayahStart, digits)
      : `${formatDigits(match.ayahStart, digits)}–${formatDigits(match.ayahEnd, digits)}`

  const body = match.isPartial
    ? `﴿… ${match.canonicalUthmani} …﴾`
    : `﴿${match.canonicalUthmani}﴾`

  const refAr = `[سورة ${match.surahNameAr}: ${rangeStr}]`
  const refEn = `[${match.surahNameEn} ${match.surah}:${match.ayahStart}${match.ayahEnd > match.ayahStart ? `-${match.ayahEnd}` : ''}]`

  switch (format) {
    case 'whatsapp':
      return `${body} ${locale === 'ar' ? refAr : refEn}`
    case 'markdown':
      return `> ${body}\n> — *${locale === 'ar' ? `سورة ${match.surahNameAr}: ${rangeStr}` : `${match.surahNameEn} (${match.surah}:${rangeStr})`}*`
    case 'academic':
      return `${body} (${match.surahNameAr} ${formatDigits(match.surah, digits)}:${rangeStr} — Tanzil Uthmani v1.1)`
    case 'article':
    default:
      return `${body} (${locale === 'ar' ? `${match.surahNameAr}: ${rangeStr}` : `${match.surahNameEn} ${rangeStr}`})`
  }
}

export function applyVerifiedReplacements(
  draft: string,
  matches: DetectedVerseMatch[],
  selectedIds: Set<string>,
  format: CitationFormat,
  digits: DigitStyle,
  locale: 'ar' | 'en',
): string {
  const active = matches
    .filter((m) => selectedIds.has(m.id))
    .sort((a, b) => b.start - a.start)

  let out = draft
  for (const m of active) {
    const replacement = formatVerseCitation(m, format, digits, locale)
    out = `${out.slice(0, m.start)}${replacement}${out.slice(m.end)}`
  }
  return out
}

export function summarizeAudit(matches: DetectedVerseMatch[]): AuditSummary {
  return {
    totalMatches: matches.length,
    exactCount: matches.filter((m) => m.confidence === 'exact').length,
    fixableCount: matches.filter((m) => m.confidence === 'fixable').length,
    partialCount: matches.filter((m) => m.confidence === 'partial').length,
    datasetLabel: 'Tanzil Uthmani v1.1 (CC BY 3.0)',
  }
}

/** Curated default surahs loaded immediately so common drafts verify instantaneously. */
export const STARTER_SURAH_IDS = [1, 2, 3, 18, 24, 36, 55, 67, 93, 94, 97, 103, 108, 112, 113, 114]

export const SAMPLE_DRAFT_AR = `تذكير لطيف قبل النوم:
قال تعالى: الله لا اله الا هو الحي القيوم لا تاخذه سنه ولا نوم له ما في السماوات وما في الارض
وتذكر دائماً قوله تعالى: فان مع العسر يسرا ان مع العسر يسرا
الحمد لله على كل حال، ونسأل الله التوفيق.`
