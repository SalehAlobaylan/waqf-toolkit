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
  'quran-verifier':
    'quran verifier audit uthmani tanzil spellcheck verse citation تدقيق مدقق آيات ايات مصحف عثماني تخريج تصحيح قرآن',
  'citation-studio':
    'hadith citation source provenance sahih bukhari muslim scholar quote توثيق تخريج حديث اقتباس عالم صحيح بخاري مسلم درجة',
  'family-khatmah':
    'family khatmah group 30 juz whatsapp sheet tracker ختمة ختمه عائلة عائلية قروب اجزاء أجزاء توزيع',
  'mosque-publisher':
    'mosque tv screen iqamah board notice signage lecture jumuah مسجد جامع شاشة إقامة اقامة إعلان اعلان درس جمعة',
  'khutbah-studio':
    'khutbah sermon friday imam pulpit timer speaking wpm خطبة خطبه جمعة منبر خطيب مؤقت توقيت إلقاء',
  'murajaah-planner':
    'hifz murajaah memorization review husun khamsah schedule ics حفظ مراجعة مراجعة الحصون الخمسة ورد جدول تقويم',
  'wasiyyah-builder':
    'wasiyyah will testament estate amanah bequest najiz encrypted وصية وصيه أمانة امانة تركة دين ثلث ناجز مشفر',
  'faraid-explainer':
    'faraid inheritance mirath estate shares awl radd quranic heirs مواريث ميراث فرائض ورثة عول رد تركة قسمة',
  'purification-ledger':
    'purification cleansing stocks halal dividend aaoifi tadawul csv تطهير أسهم اسهم أرباح ارباح توزيعات أيوفي شرعية محفظة',
  'khatmah-blueprint':
    'khatmah blueprint ramadan 604 pages madani mushaf schedule ics خطة ختمة ختمه رمضان مصحف المدينة صفحات جدول ورد',
  'traveler-companion':
    'traveler fiqh safar qasr jam shortening combining distance dua مسافر سفر قصر جمع رخصة مسافة مذاهب دعاء السفر',
  'ibadah-printables':
    'wudu salah kids revert printable poster flashcards rakat aniconic وضوء صلاة أطفال اطفال مهتدين مطبوعات ملصق بطاقات ركعات',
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
