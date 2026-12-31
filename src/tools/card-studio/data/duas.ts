/**
 * Curated Prophetic Dua collection, v1.1.
 *
 * Covers Hisn al-Muslim and authentic Prophetic supplications (جوامع الدعاء)
 * organized by category so users can browse comprehensive duas, morning &
 * evening adhkar, forgiveness, relief from distress, protection, tasbeeh, and
 * daily travel/sleep supplications.
 *
 * Quranic passages are deliberately excluded: Quran blocks come from the
 * Tanzil dataset only, so sacred text has exactly one source of record
 * (METHODOLOGY.md).
 *
 * Arabic strings are immutable source material: never normalized,
 * spell-checked, or edited by code.
 */

export type DuaCategory =
  | 'comprehensive'
  | 'morning-evening'
  | 'forgiveness'
  | 'distress'
  | 'protection'
  | 'tasbeeh'
  | 'daily'

export type DuaCategoryMeta = {
  id: DuaCategory
  nameAr: string
  nameEn: string
}

export const DUA_CATEGORIES: readonly DuaCategoryMeta[] = [
  { id: 'comprehensive', nameAr: 'الأدعية الجامعة', nameEn: 'Comprehensive' },
  { id: 'morning-evening', nameAr: 'الصباح والمساء', nameEn: 'Morning & Evening' },
  { id: 'forgiveness', nameAr: 'المغفرة والتوبة', nameEn: 'Forgiveness' },
  { id: 'distress', nameAr: 'الكرب والهم', nameEn: 'Relief & Distress' },
  { id: 'protection', nameAr: 'الحفظ والتحصين', nameEn: 'Protection' },
  { id: 'tasbeeh', nameAr: 'التسبيح والذكر', nameEn: 'Tasbeeh & Dhikr' },
  { id: 'daily', nameAr: 'السفر والنوم', nameEn: 'Travel & Sleep' },
]

export type DuaEntry = {
  id: string
  titleEn: string
  titleAr: string
  arabic: string
  /** Transliterated citation, e.g. `Bukhari 6306`. Proper nouns: never translated. */
  source: string
  /** Reference within the source book. Localised, unlike `source`. */
  hisnRef: string
  hisnRefAr: string
  /** One or more topical categories for browsing and filtering. */
  categories: readonly DuaCategory[]
}

export const DUA_DATASET_VERSION = '1.1.0'

export const HISN_DUAS: DuaEntry[] = [
  // ---- Comprehensive Prophetic Duas (الأدعية الجامعة) ----
  {
    id: 'jawami-khayr-kullihi',
    titleEn: 'Asking for all good, seeking refuge from all evil',
    titleAr: 'سؤال الخير كله والاستعاذة من الشر كله',
    arabic:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنَ الْخَيْرِ كُلِّهِ عَاجِلِهِ وَآجِلِهِ، مَا عَلِمْتُ مِنْهُ وَمَا لَمْ أَعْلَمْ، وَأَعُوذُ بِكَ مِنَ الشَّرِّ كُلِّهِ عَاجِلِهِ وَآجِلِهِ، مَا عَلِمْتُ مِنْهُ وَمَا لَمْ أَعْلَمْ',
    source: 'Ibn Majah 3846',
    hisnRef: 'Sunan Ibn Majah, Comprehensive Duas',
    hisnRefAr: 'سنن ابن ماجه، باب الجوامع من الدعاء',
    categories: ['comprehensive'],
  },
  {
    id: 'huda-tuqa-afaf',
    titleEn: 'Guidance, piety, chastity, and sufficiency',
    titleAr: 'سؤال الهدى والتقى والعفاف والغنى',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى، وَالتُّقَى، وَالْعَفَافَ، وَالْغِنَى',
    source: 'Muslim 2721',
    hisnRef: 'Sahih Muslim, Book of Dhikr & Dua',
    hisnRefAr: 'صحيح مسلم، كتاب الذكر والدعاء',
    categories: ['comprehensive'],
  },
  {
    id: 'aslih-li-dini',
    titleEn: 'Rectifying religion, worldly life, and the hereafter',
    titleAr: 'صلاح الدين والدنيا والآخرة',
    arabic:
      'اللَّهُمَّ أَصْلِحْ لِي دِينِيَ الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي، وَأَصْلِحْ لِي آخِرَتِي الَّتِي فِيهَا مَعَادِي، وَاجْعَلِ الْحَيَاةَ زِيَادَةً لِي فِي كُلِّ خَيْرٍ، وَاجْعَلِ الْمَوْتَ رَاحَةً لِي مِنْ كُلِّ شَرٍّ',
    source: 'Muslim 2720',
    hisnRef: 'Sahih Muslim, Book of Dhikr & Dua',
    hisnRefAr: 'صحيح مسلم، كتاب الذكر والدعاء',
    categories: ['comprehensive'],
  },
  {
    id: 'ighfir-warham-wahdini',
    titleEn: 'Forgiveness, mercy, guidance, well-being, and provision',
    titleAr: 'المغفرة والرحمة والهداية والعافية والرزق',
    arabic: 'اللَّهُمَّ اغْفِرْ لِي، وَارْحَمْنِي، وَاهْدِنِي، وَعَافِنِي، وَارْزُقْنِي',
    source: 'Muslim 2697',
    hisnRef: 'Sahih Muslim, Book of Dhikr & Dua',
    hisnRefAr: 'صحيح مسلم، كتاب الذكر والدعاء',
    categories: ['comprehensive', 'forgiveness'],
  },
  {
    id: 'muqallib-al-qulub',
    titleEn: 'Steadfastness of the heart upon the religion',
    titleAr: 'الثبات على الدين',
    arabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
    source: 'Tirmidhi 2140',
    hisnRef: 'Jami al-Tirmidhi, Book of Qadar',
    hisnRefAr: 'جامع الترمذي، كتاب القدر',
    categories: ['comprehensive'],
  },
  {
    id: 'musarrif-al-qulub',
    titleEn: 'Turning the hearts toward obedience',
    titleAr: 'صرف القلوب على الطاعة',
    arabic: 'اللَّهُمَّ مُصَرِّفَ الْقُلُوبِ صَرِّفْ قُلُوبَنَا عَلَى طَاعَتِكَ',
    source: 'Muslim 2654',
    hisnRef: 'Sahih Muslim, Book of Qadar',
    hisnRefAr: 'صحيح مسلم، كتاب القدر',
    categories: ['comprehensive'],
  },
  {
    id: 'ihdini-wa-saddidni',
    titleEn: 'Guidance and uprightness',
    titleAr: 'الهداية والسداد',
    arabic: 'اللَّهُمَّ اهْدِنِي وَسَدِّدْنِي',
    source: 'Muslim 2725',
    hisnRef: 'Sahih Muslim, Book of Dhikr & Dua',
    hisnRefAr: 'صحيح مسلم، كتاب الذكر والدعاء',
    categories: ['comprehensive'],
  },
  {
    id: 'ilman-nafian',
    titleEn: 'Beneficial knowledge, pure provision, and accepted deeds',
    titleAr: 'العلم النافع والرزق الطيب والعمل المتقبل',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    source: 'Ibn Majah 925',
    hisnRef: 'Hisn ch. 25',
    hisnRefAr: 'حصن المسلم، الباب 25',
    categories: ['comprehensive', 'morning-evening'],
  },
  {
    id: 'ikfini-bihalalika',
    titleEn: 'Sufficiency with the lawful',
    titleAr: 'الكفاية بالحلال والغنى بفضل الله',
    arabic: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ',
    source: 'Tirmidhi 3563',
    hisnRef: 'Hisn ch. 41',
    hisnRefAr: 'حصن المسلم، الباب 41',
    categories: ['comprehensive', 'distress'],
  },

  // ---- Morning & Evening + Core Hisn ch. 27 (الصباح والمساء) ----
  {
    id: 'sayyid-istighfar',
    titleEn: 'Sayyid al-Istighfar',
    titleAr: 'سيد الاستغفار',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    source: 'Bukhari 6306',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['morning-evening', 'forgiveness'],
  },
  {
    id: 'subhanallah-wa-bihamdihi',
    titleEn: 'SubhanAllahi wa bihamdihi',
    titleAr: 'سبحان الله وبحمده',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    source: 'Muslim 2692',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['tasbeeh', 'morning-evening'],
  },
  {
    id: 'tahlil-ten',
    titleEn: 'Tahlil — ten times',
    titleAr: 'التهليل — عشر مرات',
    arabic: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    source: 'Abu Dawud 5077',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['tasbeeh', 'morning-evening'],
  },
  {
    id: 'hasbiyallahu',
    titleEn: 'HasbiyAllahu',
    titleAr: 'حسبي الله',
    arabic: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    source: 'Abu Dawud 5081',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['morning-evening', 'protection'],
  },
  {
    id: 'bismillahilladhi',
    titleEn: 'Bismillahilladhi la yadurru',
    titleAr: 'بسم الله الذي لا يضر',
    arabic: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    source: 'Tirmidhi 3388',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['morning-evening', 'protection'],
  },
  {
    id: 'raditu-billah',
    titleEn: 'Raditu billahi rabban',
    titleAr: 'رضيت بالله ربًا',
    arabic: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    source: 'Abu Dawud 5072',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['morning-evening'],
  },
  {
    id: 'allahumma-a-inni',
    titleEn: 'Allahumma a’inni',
    titleAr: 'اللهم أعني',
    arabic: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    source: 'Abu Dawud 1522',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['comprehensive', 'morning-evening'],
  },
  {
    id: 'asbahna',
    titleEn: 'Asbahna (morning)',
    titleAr: 'أصبحنا (الصباح)',
    arabic:
      'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    source: 'Abu Dawud 5071',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['morning-evening'],
  },
  {
    id: 'amsayna',
    titleEn: 'Amsayna (evening)',
    titleAr: 'أمسينا (المساء)',
    arabic:
      'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    source: 'Abu Dawud 5071',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['morning-evening'],
  },
  {
    id: 'subhanallah-33',
    titleEn: 'SubhanAllah ×33',
    titleAr: 'سبحان الله ×33',
    arabic: 'سُبْحَانَ اللَّهِ',
    source: 'Muslim 596',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['tasbeeh'],
  },
  {
    id: 'alhamdulillah-33',
    titleEn: 'Alhamdulillah ×33',
    titleAr: 'الحمد لله ×33',
    arabic: 'الْحَمْدُ لِلَّهِ',
    source: 'Muslim 596',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['tasbeeh'],
  },
  {
    id: 'allahu-akbar-34',
    titleEn: 'Allahu Akbar ×34',
    titleAr: 'الله أكبر ×34',
    arabic: 'اللَّهُ أَكْبَرُ',
    source: 'Muslim 596',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['tasbeeh'],
  },
  {
    id: 'audhu-kalimatillah',
    titleEn: 'A’udhu bi kalimatillah',
    titleAr: 'أعوذ بكلمات الله',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    source: 'Muslim 2708',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['morning-evening', 'protection'],
  },
  {
    id: 'allahumma-bika-asbahna',
    titleEn: 'Allahumma bika asbahna',
    titleAr: 'اللهم بك أصبحنا',
    arabic: 'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ',
    source: 'Tirmidhi 3391',
    hisnRef: 'Hisn ch. 27',
    hisnRefAr: 'حصن المسلم، الباب 27',
    categories: ['morning-evening'],
  },

  // ---- Forgiveness & Repentance (المغفرة والتوبة) ----
  {
    id: 'ighfir-li-dhanbi-kullahu',
    titleEn: 'Forgive all my sins, minor and major',
    titleAr: 'المغفرة لجميع الذنوب دقّها وجلّها',
    arabic: 'اللَّهُمَّ اغْفِرْ لِي ذَنْبِي كُلَّهُ، دِقَّهُ وَجِلَّهُ، وَأَوَّلَهُ وَآخِرَهُ، وَعَلَانِيَتَهُ وَسِرَّهُ',
    source: 'Muslim 483',
    hisnRef: 'Sahih Muslim, Book of Prayer',
    hisnRefAr: 'صحيح مسلم، كتاب الصلاة',
    categories: ['forgiveness', 'comprehensive'],
  },
  {
    id: 'innaka-afuwwun',
    titleEn: 'You are Pardoning and love to pardon',
    titleAr: 'اللهم إنك عفو تحب العفو',
    arabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    source: 'Tirmidhi 3513',
    hisnRef: 'Jami al-Tirmidhi, Book of Supplications',
    hisnRefAr: 'جامع الترمذي، كتاب الدعوات',
    categories: ['forgiveness', 'comprehensive'],
  },

  // ---- Relief & Distress (الكرب والهم) ----
  {
    id: 'karb-azim-halim',
    titleEn: 'Supplication in great distress',
    titleAr: 'دعاء الكرب العظيم',
    arabic:
      'لَا إِلَهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ السَّمَاوَاتِ وَرَبُّ الْأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ',
    source: 'Bukhari 6346',
    hisnRef: 'Hisn ch. 35',
    hisnRefAr: 'حصن المسلم، الباب 35',
    categories: ['distress'],
  },
  {
    id: 'rahmataka-arju',
    titleEn: 'Do not leave me to myself for the blink of an eye',
    titleAr: 'اللهم رحمتك أرجو فلا تكلني إلى نفسي',
    arabic: 'اللَّهُمَّ رَحْمَتَكَ أَرْجُو، فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ، وَأَصْلِحْ لِي شَأْنِي كُلَّهُ، لَا إِلَهَ إِلَّا أَنْتَ',
    source: 'Abu Dawud 5090',
    hisnRef: 'Hisn ch. 35',
    hisnRefAr: 'حصن المسلم، الباب 35',
    categories: ['distress', 'comprehensive'],
  },
  {
    id: 'hamm-wal-hazan',
    titleEn: 'Refuge from anxiety, grief, incapacity, and debt',
    titleAr: 'الاستعاذة من الهم والحزن والدين',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ',
    source: 'Bukhari 6369',
    hisnRef: 'Hisn ch. 34',
    hisnRefAr: 'حصن المسلم، الباب 34',
    categories: ['distress', 'protection'],
  },
  {
    id: 'jahd-al-bala',
    titleEn: 'Refuge from severe trial and evil decree',
    titleAr: 'الاستعاذة من جهد البلاء وسوء القضاء',
    arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ جَهْدِ الْبَلَاءِ، وَدَرَكِ الشَّقَاءِ، وَسُوءِ الْقَضَاءِ، وَشَمَاتَةِ الْأَعْدَاءِ',
    source: 'Bukhari 6347',
    hisnRef: 'Sahih al-Bukhari, Book of Invocations',
    hisnRefAr: 'صحيح البخاري، كتاب الدعوات',
    categories: ['distress', 'protection'],
  },

  // ---- Protection & Refuge (الحفظ والتحصين) ----
  {
    id: 'zawal-nimatik',
    titleEn: 'Refuge from the decline of blessings',
    titleAr: 'الاستعاذة من زوال النعمة وتحول العافية',
    arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ زَوَالِ نِعْمَتِكَ، وَتَحَوُّلِ عَافِيَتِكَ، وَفُجَاءَةِ نِقْمَتِكَ، وَجَمِيعِ سَخَطِكَ',
    source: 'Muslim 2739',
    hisnRef: 'Sahih Muslim, Book of Dhikr & Dua',
    hisnRefAr: 'صحيح مسلم، كتاب الذكر والدعاء',
    categories: ['protection', 'comprehensive'],
  },
  {
    id: 'rida-min-sakhatik',
    titleEn: 'Refuge in Your pleasure from Your wrath',
    titleAr: 'أعوذ برضاك من سخطك',
    arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِرِضَاكَ مِنْ سَخَطِكَ، وَبِمُعَافَاتِكَ مِنْ عُقُوبَتِكَ، وَأَعُوذُ بِكَ مِنْكَ، لَا أُحْصِي ثَنَاءً عَلَيْكَ، أَنْتَ كَمَا أَثْنَيْتَ عَلَى نَفْسِكَ',
    source: 'Muslim 486',
    hisnRef: 'Sahih Muslim, Book of Prayer',
    hisnRefAr: 'صحيح مسلم، كتاب الصلاة',
    categories: ['protection'],
  },

  // ---- Daily: Travel & Sleep (السفر والنوم) ----
  {
    id: 'safar-al-birr',
    titleEn: 'Supplication for travel',
    titleAr: 'دعاء السفر',
    arabic:
      'اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ، اللَّهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ، وَالْخَلِيفَةُ فِي الْأَهْلِ',
    source: 'Muslim 1342',
    hisnRef: 'Hisn ch. 96',
    hisnRefAr: 'حصن المسلم، الباب 96',
    categories: ['daily'],
  },
  {
    id: 'bismika-amutu-wa-ahya',
    titleEn: 'Before sleeping',
    titleAr: 'دعاء النوم',
    arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    source: 'Bukhari 6324',
    hisnRef: 'Hisn ch. 28',
    hisnRefAr: 'حصن المسلم، الباب 28',
    categories: ['daily'],
  },
  {
    id: 'qini-adhabak',
    titleEn: 'Protect me from Your punishment on the Day of Resurrection',
    titleAr: 'اللهم قني عذابك يوم تبعث عبادك',
    arabic: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ',
    source: 'Abu Dawud 5045',
    hisnRef: 'Hisn ch. 28',
    hisnRefAr: 'حصن المسلم، الباب 28',
    categories: ['daily', 'protection'],
  },
]

/** FNV-1a over the immutable Arabic strings; CI pins the value (data.test.ts). */
export function duaChecksum(): string {
  let hash = 0x811c9dc5
  const body = HISN_DUAS.map((d) => `${d.id}:${d.source}:${d.arabic}`).join('\n')
  for (let i = 0; i < body.length; i++) {
    hash ^= body.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}`
}
