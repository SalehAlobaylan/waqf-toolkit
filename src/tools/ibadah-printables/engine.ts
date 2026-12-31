export type PrintableTopic = 'wudu' | 'salah'
export type PrintLayoutMode = 'a3-poster' | 'a5-flashcards' | 'a4-cutout'

export type IbadahStep = {
  stepNumber: number
  titleAr: string
  titleEn: string
  ruling: 'fard' | 'sunnah' | 'rukn'
  rulingNoteAr: string
  rulingNoteEn: string
  arabicPhrase: string
  transliteration: string
  englishMeaning: string
  /** Abstract aniconic symbol key (zero human faces/figures) */
  iconKey:
    | 'niyyah'
    | 'water-hands'
    | 'water-rinse'
    | 'water-face'
    | 'water-arms'
    | 'water-head'
    | 'water-feet'
    | 'qibla'
    | 'takbir'
    | 'ruku'
    | 'sujud'
    | 'tashahhud'
    | 'taslim'
}

export const WUDU_STEPS: readonly IbadahStep[] = [
  {
    stepNumber: 1,
    titleAr: 'النية والتسمية',
    titleEn: 'Intention & Bismillah',
    ruling: 'sunnah',
    rulingNoteAr: 'النية شرط في القلب، والتسمية سنة',
    rulingNoteEn: 'Intention in heart; Bismillah is Sunnah',
    arabicPhrase: 'بِسْمِ اللَّهِ',
    transliteration: 'Bismillah',
    englishMeaning: 'In the name of Allah',
    iconKey: 'niyyah',
  },
  {
    stepNumber: 2,
    titleAr: 'غسل الكفين ثلاثاً',
    titleEn: 'Wash Both Hands (3×)',
    ruling: 'sunnah',
    rulingNoteAr: 'سنة مؤكدة في بداية الوضوء',
    rulingNoteEn: 'Recommended Sunnah at start',
    arabicPhrase: 'غَسْلُ الْكَفَّيْنِ إِلَى الرُّسْغَيْنِ',
    transliteration: 'Ghasl al-kaffayn (3×)',
    englishMeaning: 'Wash both hands up to the wrists three times',
    iconKey: 'water-hands',
  },
  {
    stepNumber: 3,
    titleAr: 'المضمضة والاستنشاق',
    titleEn: 'Rinse Mouth & Nose (3×)',
    ruling: 'sunnah',
    rulingNoteAr: 'سنة عند الجمهور وواجب عند الحنابلة',
    rulingNoteEn: 'Sunnah (Majority) / Obligatory (Hanbali)',
    arabicPhrase: 'الْمَضْمَضَةُ وَالِاسْتِنْشَاقُ وَالِاسْتِنْثَارُ',
    transliteration: 'Madmadah & Istinshaq',
    englishMeaning: 'Swirl water in mouth and gently rinse nose',
    iconKey: 'water-rinse',
  },
  {
    stepNumber: 4,
    titleAr: 'غسل الوجه كاملاً',
    titleEn: 'Wash Entire Face (1–3×)',
    ruling: 'fard',
    rulingNoteAr: 'فرض بنص القرآن (المائدة: ٦)',
    rulingNoteEn: 'Fard (Quran 5:6)',
    arabicPhrase: 'فَاغْسِلُوا وُجُوهَكُمْ',
    transliteration: 'Ghasl al-wajh',
    englishMeaning: 'From hairline to chin, ear to ear',
    iconKey: 'water-face',
  },
  {
    stepNumber: 5,
    titleAr: 'غسل اليدين إلى المرفقين',
    titleEn: 'Wash Arms to Elbows (1–3×)',
    ruling: 'fard',
    rulingNoteAr: 'فرض بنص القرآن (المائدة: ٦)',
    rulingNoteEn: 'Fard (Quran 5:6)',
    arabicPhrase: 'وَأَيْدِيَكُمْ إِلَى الْمَرَافِقِ',
    transliteration: 'Al-yadayn ilal-marafiq',
    englishMeaning: 'Right arm then left arm, including elbows',
    iconKey: 'water-arms',
  },
  {
    stepNumber: 6,
    titleAr: 'مسح الرأس والأذنين',
    titleEn: 'Wipe Head & Ears (1×)',
    ruling: 'fard',
    rulingNoteAr: 'مسح الرأس فرض (المائدة: ٦) والأذنان سنة',
    rulingNoteEn: 'Wiping head is Fard (5:6); ears Sunnah',
    arabicPhrase: 'وَامْسَحُوا بِرُءُوسِكُمْ',
    transliteration: 'Mash al-ra’s wal-udhunayn',
    englishMeaning: 'Wipe wet hands over head once, then ears',
    iconKey: 'water-head',
  },
  {
    stepNumber: 7,
    titleAr: 'غسل الرجلين إلى الكعبين',
    titleEn: 'Wash Feet to Ankles (1–3×)',
    ruling: 'fard',
    rulingNoteAr: 'فرض بنص القرآن (المائدة: ٦)',
    rulingNoteEn: 'Fard (Quran 5:6)',
    arabicPhrase: 'وَأَرْجُلَكُمْ إِلَى الْكَعْبَيْنِ',
    transliteration: 'Al-rijlayn ilal-ka‘bayn',
    englishMeaning: 'Right foot then left foot, including ankles',
    iconKey: 'water-feet',
  },
] as const

export const SALAH_STEPS: readonly IbadahStep[] = [
  {
    stepNumber: 1,
    titleAr: 'استقبال القبلة وتكبيرة الإحرام',
    titleEn: 'Face Qibla & Opening Takbir',
    ruling: 'rukn',
    rulingNoteAr: 'ركن لا تنعقد الصلاة إلا به',
    rulingNoteEn: 'Essential Pillar (Rukn)',
    arabicPhrase: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allahu Akbar',
    englishMeaning: 'Allah is the Greatest',
    iconKey: 'takbir',
  },
  {
    stepNumber: 2,
    titleAr: 'القيام وقراءة الفاتحة',
    titleEn: 'Standing & Reciting Al-Fatihah',
    ruling: 'rukn',
    rulingNoteAr: 'ركن في كل ركعة مع سورة قصيرة بعدها',
    rulingNoteEn: 'Pillar in every rak‘ah (+ short surah in 1st & 2nd)',
    arabicPhrase: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    transliteration: 'Al-hamdu lillahi rabbil-‘alamin',
    englishMeaning: 'All praise is due to Allah, Lord of the worlds',
    iconKey: 'qibla',
  },
  {
    stepNumber: 3,
    titleAr: 'الركوع والاعتدال منه',
    titleEn: 'Bowing (Ruku‘) & Rising',
    ruling: 'rukn',
    rulingNoteAr: 'الطمأنينة في الركوع والرفع منه ركن',
    rulingNoteEn: 'Calm stillness in bowing & standing upright',
    arabicPhrase: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ · سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ',
    transliteration: 'Subhana Rabbiyal-‘Azim (3×)',
    englishMeaning: 'Glory be to my Lord, the Most Great',
    iconKey: 'ruku',
  },
  {
    stepNumber: 4,
    titleAr: 'السجود والجلوس بين السجدتين',
    titleEn: 'Two Prostrations (Sujud) & Sitting',
    ruling: 'rukn',
    rulingNoteAr: 'سجدتان على الأعضاء السبعة في كل ركعة',
    rulingNoteEn: 'Two prostrations with brief sitting between them',
    arabicPhrase: 'سُبْحَانَ رَبِّيَ الْأَعْلَى · رَبِّ اغْفِرْ لِي',
    transliteration: 'Subhana Rabbiyal-A‘la (3×)',
    englishMeaning: 'Glory be to my Lord, the Most High',
    iconKey: 'sujud',
  },
  {
    stepNumber: 5,
    titleAr: 'التشهد والصلاة الإبراهيمية',
    titleEn: 'Tashahhud & Blessings on the Prophet ﷺ',
    ruling: 'rukn',
    rulingNoteAr: 'التشهد الأخير ركن، والأول واجب/سنة',
    rulingNoteEn: 'Final Tashahhud is a Pillar',
    arabicPhrase: 'التَّحِيَّاتُ لِلَّهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ',
    transliteration: 'At-tahiyyatu lillahi was-salawatu wat-tayyibat',
    englishMeaning: 'All greetings, prayers, and pure words belong to Allah',
    iconKey: 'tashahhud',
  },
  {
    stepNumber: 6,
    titleAr: 'التسليم يميناً وشمالاً',
    titleEn: 'Closing Salam (Right & Left)',
    ruling: 'rukn',
    rulingNoteAr: 'به تُختم الصلاة وتُحلّ',
    rulingNoteEn: 'Concludes the prayer',
    arabicPhrase: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ',
    transliteration: 'As-salamu ‘alaykum wa rahmatullah',
    englishMeaning: 'Peace and mercy of Allah be upon you',
    iconKey: 'taslim',
  },
] as const

export const RAKAT_MATRIX = [
  { prayerAr: 'الفجر', prayerEn: 'Fajr', sunnahBefore: 2, fard: 2, sunnahAfter: 0 },
  { prayerAr: 'الظهر', prayerEn: 'Dhuhr', sunnahBefore: 4, fard: 4, sunnahAfter: 2 },
  { prayerAr: 'العصر', prayerEn: 'Asr', sunnahBefore: 0, fard: 4, sunnahAfter: 0 },
  { prayerAr: 'المغرب', prayerEn: 'Maghrib', sunnahBefore: 0, fard: 3, sunnahAfter: 2 },
  { prayerAr: 'العشاء', prayerEn: 'Isha', sunnahBefore: 0, fard: 4, sunnahAfter: 2 },
] as const

export function getStepsForTopic(topic: PrintableTopic): readonly IbadahStep[] {
  return topic === 'wudu' ? WUDU_STEPS : SALAH_STEPS
}
