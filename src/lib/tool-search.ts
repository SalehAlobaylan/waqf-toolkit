import type { Tool } from '@/data/tools'

/**
 * Lightweight bilingual keyword aliases for instant tool travel.
 * Lets users search naturally in either Arabic or English regardless of UI locale
 * (e.g. typing "fajr", "adhan", "أذان", "قبله", "ذهب", "تسبيح", "قرآن").
 */
const TOOL_KEYWORDS: Record<string, string> = {
  'prayer-times-widget':
    'prayer times salah salat fajr dhuhr asr maghrib isha adhan athan sunrise مواقيت الصلاة اوقات الصلاه أذان اذان فجر ظهر عصر مغرب عشاء شروق',
  'qibla-finder':
    'qibla kaaba makkah mecca compass direction bearing north القبلة القبله اتجاه الكعبة مكة بوصلة بوصل',
  'hijri-converter':
    'hijri gregorian date calendar umm al qura ummalqura ramadan تحويل التاريخ هجري ميلادي تقويم ام القرى رمضان محرم',
  'zakat-calculator':
    'zakat nisab gold silver cash wealth charity hawl الزكاة الزكاه حاسبة نصاب ذهب فضة مال حول صدقة',
  'adhkar-companion':
    'adhkar azkar morning evening dua tasbih dhikr hisn muslim أذكار اذكار الصباح المساء تسبيح دعاء حصن المسلم ورد',
  'card-studio':
    'card studio ayah quran quote dua poster design export image بطاقة بطاقات استوديو آية اية قرآن دعاء اقتباس تصميم صورة',
}

/** Normalize Arabic and Latin text for forgiving light search. */
export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // Arabic diacritics & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Filter tools by a lightweight bilingual query across localized names,
 * descriptions, slugs, and everyday Arabic/English aliases.
 */
export function filterNavTools(tools: Tool[], query: string): Tool[] {
  const normalized = normalizeSearchText(query)
  if (!normalized) return tools
  const tokens = normalized.split(' ').filter(Boolean)

  return tools.filter((tool) => {
    const haystack = normalizeSearchText(
      [
        tool.slug.replace(/-/g, ' '),
        tool.name,
        tool.shortDescription,
        tool.translations.ar.name,
        tool.translations.ar.shortDescription,
        TOOL_KEYWORDS[tool.slug] ?? '',
      ].join(' '),
    )
    const words = haystack.split(/[^a-z0-9\u0600-\u06FF]+/).filter(Boolean)
    return tokens.every((token) =>
      /^[a-z0-9]+$/.test(token)
        ? words.some((word) => word.startsWith(token))
        : haystack.includes(token),
    )
  })
}
