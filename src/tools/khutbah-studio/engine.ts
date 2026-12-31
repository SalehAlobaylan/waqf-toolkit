import { countSpokenWords } from '@/lib/arabic-normalize'

export type KhutbahBlockKind = 'prose' | 'quran' | 'dua' | 'pause'

export type KhutbahSection = {
  id: string
  part: 'first' | 'second'
  title: string
  kind: KhutbahBlockKind
  body: string
  takeaway?: string
}

export type KhutbahState = {
  title: string
  targetMinutes: number
  proseWpm: number
  quranWpm: number
  sections: KhutbahSection[]
}

export type SectionTiming = {
  id: string
  words: number
  seconds: number
}

export const KHUTBAH_TEMPLATES = {
  khutbatAlHajah:
    'إِنَّ الْحَمْدَ لِلَّهِ نَحْمَدُهُ وَنَسْتَعِينُهُ وَنَسْتَغْفِرُهُ، وَنَعُوذُ بِاللَّهِ مِنْ شُرُورِ أَنْفُسِنَا وَمِنْ سَيِّئَاتِ أَعْمَالِنَا، مَنْ يَهْدِهِ اللَّهُ فَلَا مُضِلَّ لَهُ، وَمَنْ يُضْلِلْ فَلَا هَادِيَ لَهُ، وَأَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ.',
  closingDua:
    'اللَّهُمَّ أَعِزَّ الْإِسْلَامَ وَالْمُسْلِمِينَ، وَأَصْلِحْ أَحْوَالَنَا وَأَحْوَالَ الْمُسْلِمِينَ فِي كُلِّ مَكَانٍ، رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.',
}

export function createDefaultKhutbah(locale: 'ar' | 'en'): KhutbahState {
  if (locale === 'en') {
    return {
      title: 'Friday Khutbah: Steadfastness & Gratitude',
      targetMinutes: 15,
      proseWpm: 135,
      quranWpm: 70,
      sections: [
        {
          id: 's1',
          part: 'first',
          title: 'Opening Praise & Taqwa',
          kind: 'prose',
          body: 'All praise is due to Allah. I remind myself and you to be mindful of Allah in private and in public, for taqwa is the finest provision.',
          takeaway: 'Renew taqwa in hidden deeds before public ones.',
        },
        {
          id: 's2',
          part: 'first',
          title: 'Quranic Anchor',
          kind: 'quran',
          body: '﴿فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا﴾ [الشرح: 5-6]',
        },
        {
          id: 's3',
          part: 'second',
          title: 'Closing Supplication',
          kind: 'dua',
          body: KHUTBAH_TEMPLATES.closingDua,
          takeaway: 'End the week with gratitude and prayer for the community.',
        },
      ],
    }
  }
  return {
    title: 'خطبة الجمعة: الطمأنينة وحسن التوكل على الله',
    targetMinutes: 15,
    proseWpm: 118,
    quranWpm: 68,
    sections: [
      {
        id: 's1',
        part: 'first',
        title: 'خطبة الحاجة والوصية بالتقوى',
        kind: 'prose',
        body: `${KHUTBAH_TEMPLATES.khutbatAlHajah}\nأوصيكم ونفسي بتقوى الله في السر والعلن، فإنها خير زاد يلقى به العبد ربه.`,
        takeaway: 'تجديد تقوى الله في الخلوات قبل الجلوات.',
      },
      {
        id: 's2',
        part: 'first',
        title: 'شاهد قرآني',
        kind: 'quran',
        body: '﴿فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا﴾ [سورة الشرح: ٥–٦]',
      },
      {
        id: 's3',
        part: 'first',
        title: 'المحور العملي',
        kind: 'prose',
        body: 'التوكل الصادق يجمع بين الأخذ بالأسباب المتاحة وتفويض النتائج إلى الله برضا وسكينة، فلا يجزع المؤمن عند الشدائد ولا يغتر عند النعم.',
        takeaway: 'اجعل التوكل عملاً بالأسباب مع طمأنينة القلب.',
      },
      {
        id: 's4',
        part: 'second',
        title: 'الخطبة الثانية والدعاء الجامع',
        kind: 'dua',
        body: KHUTBAH_TEMPLATES.closingDua,
      },
    ],
  }
}

/**
 * Dual-cadence Arabic oratory + Quran recitation duration estimator.
 * Accounts for MSA morphological density (+20% weight on 7+ letter Arabic words),
 * slower Quranic tartil cadence, and sitting pause between the two khutbahs.
 */
export function estimateKhutbahDuration(state: KhutbahState): {
  sectionTimings: SectionTiming[]
  totalWords: number
  totalSeconds: number
  overBudget: boolean
} {
  const proseWpm = Math.max(60, state.proseWpm)
  const quranWpm = Math.max(40, state.quranWpm)

  let totalWords = 0
  let totalSeconds = 0
  let hasSecondPart = false

  const sectionTimings: SectionTiming[] = state.sections.map((sec) => {
    if (sec.part === 'second') hasSecondPart = true
    if (sec.kind === 'pause') {
      totalSeconds += 12
      return { id: sec.id, words: 0, seconds: 12 }
    }
    const { total, longArabic } = countSpokenWords(sec.body)
    totalWords += total
    const wpm = sec.kind === 'quran' ? quranWpm : proseWpm
    const effectiveWords = total + longArabic * 0.2
    const paragraphs = sec.body.split(/\n+/).filter((l) => l.trim()).length
    const seconds = Math.round((effectiveWords / wpm) * 60 + paragraphs * 1.2)
    totalSeconds += seconds
    return { id: sec.id, words: total, seconds }
  })

  // Add ~15s sitting pause between First and Second Khutbah
  if (hasSecondPart) totalSeconds += 15

  return {
    sectionTimings,
    totalWords,
    totalSeconds,
    overBudget: totalSeconds > state.targetMinutes * 60,
  }
}

export function formatMmSs(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function buildCongregationSummary(state: KhutbahState, locale: 'ar' | 'en'): string {
  const lines: string[] = [
    `🕌 *${state.title.trim()}*`,
    '',
  ]
  const verses = state.sections.filter((s) => s.kind === 'quran' && s.body.trim())
  const takeaways = state.sections.filter((s) => s.takeaway?.trim())

  if (takeaways.length > 0) {
    lines.push(locale === 'ar' ? '*أبرز الفوائد العملية:*' : '*Key takeaways:*')
    takeaways.forEach((s, i) => {
      lines.push(`${i + 1}. ${s.takeaway!.trim()}`)
    })
    lines.push('')
  }
  if (verses.length > 0) {
    lines.push(locale === 'ar' ? '*من الآيات المستشهد بها:*' : '*Quoted verses:*')
    verses.forEach((v) => lines.push(v.body.trim()))
  }
  return lines.join('\n').trim()
}
