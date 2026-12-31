import { formatDigits } from '@/lib/arabic-normalize'

export type CitationKind = 'quran' | 'hadith' | 'athar' | 'scholar'
export type HadithGrade = 'muttafaq' | 'sahih' | 'hasan' | 'daif' | 'not-applicable'
export type NumberingSystem = 'sunnah-com' | 'al-alamiyah' | 'darussalam' | 'al-baqi' | 'custom'

export type VerifiedCitation = {
  id: string
  kind: CitationKind
  /** True only for bundled verified entries; manual entries are always false */
  packVerified: boolean
  textAr: string
  textEn?: string
  collection: string
  book?: string
  chapter?: string
  number?: string
  numberingSystem: NumberingSystem
  grade: HadithGrade
  grader?: string
  author?: string
  edition?: string
  isTruncated?: boolean
}

export const STARTER_CITATIONS: VerifiedCitation[] = [
  {
    id: 'bukhari-1',
    kind: 'hadith',
    packVerified: true,
    textAr: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى',
    textEn: 'Actions are judged by intentions, and every person will have what they intended.',
    collection: 'صحيح البخاري',
    book: 'كتاب بدء الوحي',
    chapter: 'كيف كان بدء الوحي',
    number: '1',
    numberingSystem: 'sunnah-com',
    grade: 'muttafaq',
    grader: 'أخرجه البخاري ومسلم',
  },
  {
    id: 'muslim-2721',
    kind: 'hadith',
    packVerified: true,
    textAr: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى',
    textEn: 'O Allah, indeed I ask You for guidance, piety, chastity, and self-sufficiency.',
    collection: 'صحيح مسلم',
    book: 'كتاب الذكر والدعاء والتوبة والاستغفار',
    number: '2721',
    numberingSystem: 'sunnah-com',
    grade: 'sahih',
    grader: 'صحيح مسلم',
  },
  {
    id: 'muslim-2699',
    kind: 'hadith',
    packVerified: true,
    textAr: 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا، سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ',
    textEn: 'Whoever travels a path in search of knowledge, Allah will make easy for him a path to Paradise.',
    collection: 'صحيح مسلم',
    book: 'كتاب الذكر والدعاء',
    number: '2699',
    numberingSystem: 'sunnah-com',
    grade: 'sahih',
    grader: 'صحيح مسلم',
  },
  {
    id: 'ibn-qayyim-fawaid',
    kind: 'scholar',
    packVerified: true,
    textAr: 'إِنَّ فِي القَلْبِ شَعَثًا لَا يَلُمُّهُ إِلَّا الإِقْبَالُ عَلَى اللَّهِ، وَفِيهِ وَحْشَةٌ لَا يُزِيلُهَا إِلَّا الأُنْسُ بِهِ فِي خَلْوَتِهِ',
    textEn: 'In the heart is a dishevelment that nothing gathers except turning to Allah, and a loneliness that nothing removes except intimacy with Him in solitude.',
    collection: 'مدارج السالكين',
    author: 'ابن قيم الجوزية',
    edition: 'ج ٣ / ص ١٥٦',
    numberingSystem: 'custom',
    grade: 'not-applicable',
  },
]

export function validateCitation(c: VerifiedCitation): string[] {
  const warnings: string[] = []
  if (!c.textAr.trim()) warnings.push('missing-text')
  if (!c.collection.trim()) warnings.push('missing-source')
  if (
    c.kind === 'hadith' &&
    c.grade !== 'not-applicable' &&
    !c.grader?.trim() &&
    !c.collection.includes('البخاري') &&
    !c.collection.includes('مسلم')
  ) {
    warnings.push('missing-grader')
  }
  if (c.kind === 'hadith' && c.grade === 'daif') {
    warnings.push('daif-warning')
  }
  if (c.kind === 'scholar' && !c.author?.trim()) {
    warnings.push('missing-author')
  }
  return warnings
}

export function gradeLabel(grade: HadithGrade, locale: 'ar' | 'en'): string {
  const map: Record<HadithGrade, { ar: string; en: string }> = {
    muttafaq: { ar: 'متفق عليه', en: 'Agreed Upon' },
    sahih: { ar: 'صحيح', en: 'Sahih' },
    hasan: { ar: 'حسن', en: 'Hasan' },
    daif: { ar: 'ضعيف — للتنبيه العلمي فقط', en: 'Da’if — scholarly notice only' },
    'not-applicable': { ar: 'نقل علمي', en: 'Scholarly quote' },
  }
  return map[grade][locale]
}

export function numberingLabel(sys: NumberingSystem, locale: 'ar' | 'en'): string {
  const map: Record<NumberingSystem, { ar: string; en: string }> = {
    'sunnah-com': { ar: 'ترقيم Sunnah.com', en: 'Sunnah.com' },
    'al-alamiyah': { ar: 'ترقيم العالمية', en: 'Al-Alamiyah' },
    darussalam: { ar: 'ترقيم دار السلام', en: 'Darussalam' },
    'al-baqi': { ar: 'ترقيم فؤاد عبد الباقي', en: 'Fuad Abd al-Baqi' },
    custom: { ar: 'ترقيم الكتاب/الطبعة', en: 'Book/Edition' },
  }
  return map[sys][locale]
}

export function buildProvenanceLine(
  c: VerifiedCitation,
  locale: 'ar' | 'en',
  digits: 'latn' | 'arab',
): string {
  const parts: string[] = []
  if (c.author?.trim()) parts.push(c.author.trim())
  if (c.collection.trim()) parts.push(c.collection.trim())
  if (c.book?.trim()) parts.push(c.book.trim())
  if (c.chapter?.trim()) parts.push(c.chapter.trim())
  if (c.number?.trim()) {
    parts.push(
      locale === 'ar'
        ? `رقم ${formatDigits(c.number.trim(), digits)} (${numberingLabel(c.numberingSystem, 'ar')})`
        : `#${c.number.trim()} (${numberingLabel(c.numberingSystem, 'en')})`,
    )
  }
  if (c.edition?.trim()) parts.push(c.edition.trim())
  if (c.kind === 'hadith' && c.grade !== 'not-applicable') {
    const g = gradeLabel(c.grade, locale)
    parts.push(c.grader?.trim() ? `${g} — ${c.grader.trim()}` : g)
  }
  if (!c.packVerified) {
    parts.push(locale === 'ar' ? 'نص مُدخل يدوياً — يُرجى التثبّت' : 'User-entered — verify source')
  }
  return parts.join(' · ')
}

export function formatWhatsAppCitation(
  c: VerifiedCitation,
  locale: 'ar' | 'en',
  digits: 'latn' | 'arab',
): string {
  const body = c.isTruncated ? `«${c.textAr.trim()} [...]»` : `«${c.textAr.trim()}»`
  const provenance = buildProvenanceLine(c, locale, digits)
  const lines = [body]
  if (c.textEn?.trim()) lines.push(`"${c.textEn.trim()}"`)
  lines.push(`— [${provenance}]`)
  return lines.join('\n')
}

export function formatAcademicCitation(
  c: VerifiedCitation,
  locale: 'ar' | 'en',
  digits: 'latn' | 'arab',
): string {
  const prov = buildProvenanceLine(c, locale, digits)
  return `> ${c.textAr.trim()}${c.isTruncated ? ' [...]' : ''}\n\n[^ref]: ${prov}`
}
