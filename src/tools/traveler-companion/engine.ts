import { qiblaBearing } from '@/tools/qibla-finder/bearing'

export type CityPreset = {
  id: string
  nameAr: string
  nameEn: string
  lat: number
  lon: number
}

export const TRAVEL_CITIES: readonly CityPreset[] = [
  { id: 'riyadh', nameAr: 'الرياض', nameEn: 'Riyadh', lat: 24.7136, lon: 46.6753 },
  { id: 'jeddah', nameAr: 'جدة', nameEn: 'Jeddah', lat: 21.4858, lon: 39.1925 },
  { id: 'makkah', nameAr: 'مكة المكرمة', nameEn: 'Makkah', lat: 21.4225, lon: 39.8262 },
  { id: 'madinah', nameAr: 'المدينة المنورة', nameEn: 'Madinah', lat: 24.4672, lon: 39.6112 },
  { id: 'dammam', nameAr: 'الدمام', nameEn: 'Dammam', lat: 26.4207, lon: 50.0888 },
  { id: 'abha', nameAr: 'أبها', nameEn: 'Abha', lat: 18.2164, lon: 42.5053 },
  { id: 'dubai', nameAr: 'دبي', nameEn: 'Dubai', lat: 25.2048, lon: 55.2708 },
  { id: 'cairo', nameAr: 'القاهرة', nameEn: 'Cairo', lat: 30.0444, lon: 31.2357 },
  { id: 'istanbul', nameAr: 'إسطنبول', nameEn: 'Istanbul', lat: 41.0082, lon: 28.9784 },
  { id: 'london', nameAr: 'لندن', nameEn: 'London', lat: 51.5072, lon: -0.1276 },
] as const

export type SchoolRuling = {
  schoolId: 'jumhur' | 'hanafi' | 'urf'
  nameAr: string
  nameEn: string
  distanceThresholdKm: number | null
  stayLimitDays: number | null
  qasrApplies: boolean
  jamNoteAr: string
  jamNoteEn: string
  summaryAr: string
  summaryEn: string
}

export type TravelerAnalysis = {
  effectiveDistanceKm: number
  straightLineKm: number
  destinationQiblaDeg: number | null
  rulings: SchoolRuling[]
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return Math.round(6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

export function analyzeTravelFiqh(params: {
  originLat: number
  originLon: number
  destLat: number
  destLon: number
  manualRoadKm: number | null
  stayDays: number
  isIndefiniteStay: boolean
}): TravelerAnalysis {
  const straightLineKm = haversineDistanceKm(
    params.originLat,
    params.originLon,
    params.destLat,
    params.destLon,
  )
  const effectiveDistanceKm =
    params.manualRoadKm !== null && params.manualRoadKm > 0
      ? params.manualRoadKm
      : straightLineKm

  const qibla = qiblaBearing({ latitude: params.destLat, longitude: params.destLon })
  const destinationQiblaDeg = qibla.ok ? Math.round(qibla.bearing * 10) / 10 : null

  const jumhurDistOk = effectiveDistanceKm >= 81
  const jumhurStayOk = params.isIndefiniteStay || params.stayDays <= 4
  const jumhurQasr = jumhurDistOk && jumhurStayOk

  const hanafiDistOk = effectiveDistanceKm >= 78
  const hanafiStayOk = params.isIndefiniteStay || params.stayDays < 15
  const hanafiQasr = hanafiDistOk && hanafiStayOk

  const urfQasr = effectiveDistanceKm >= 40 // customary guidance indicator

  const rulings: SchoolRuling[] = [
    {
      schoolId: 'jumhur',
      nameAr: 'الجمهور (المالكية والشافعية والحنابلة)',
      nameEn: 'Majority (Maliki, Shafi‘i, Hanbali)',
      distanceThresholdKm: 81,
      stayLimitDays: 4,
      qasrApplies: jumhurQasr,
      jamNoteAr: jumhurQasr
        ? 'يجوز الجمع (تقديماً أو تأخيراً) بين الظهر والعصر، وبين المغرب والعشاء عند الحاجة.'
        : 'لا يثبت جمع السفر لعدم تحقق شرط المسافة أو مدة الإقامة.',
      jamNoteEn: jumhurQasr
        ? 'Combining (Jam‘ Taqdim or Ta’khir) between Dhuhr/Asr and Maghrib/Isha is permitted when needed.'
        : 'Travel combining does not apply under standard distance/stay thresholds.',
      summaryAr: !jumhurDistOk
        ? `المسافة (${effectiveDistanceKm} كم) أقل من مسافة القصر عند الجمهور (~81 كم بعد مجاوزة عمران البلد).`
        : !jumhurStayOk
          ? `نية الإقامة (${params.stayDays} يوماً) تتجاوز 4 أيام (غير يومي الدخول والخروج) — يُتم الصلاة.`
          : 'تُقصر الرباعية (الظهر والعصر والعشاء ركعتين) بعد مجاوزة عمران البلد.',
      summaryEn: !jumhurDistOk
        ? `Distance (${effectiveDistanceKm} km) is below the ~81 km majority threshold (measured past city limits).`
        : !jumhurStayOk
          ? `Intended stay (${params.stayDays} days) exceeds 4 full days — pray full prayers.`
          : 'Shorten 4-rak‘ah prayers (Dhuhr, Asr, Isha → 2) once past city boundaries.',
    },
    {
      schoolId: 'hanafi',
      nameAr: 'المذهب الحنفي',
      nameEn: 'Hanafi School',
      distanceThresholdKm: 78,
      stayLimitDays: 14,
      qasrApplies: hanafiQasr,
      jamNoteAr:
        'لا يُشرع الجمع الحقيقي في السفر (إلا بعرفة ومزدلفة)، ويُعمل بالجمع الصوري (تأخير الأولى لآخر وقتها وتقديم الثانية لأول وقتها).',
      jamNoteEn:
        'Actual combining is not practiced in travel (except Arafah/Muzdalifah); apparent combining (Jam‘ Suri) is used instead.',
      summaryAr: !hanafiDistOk
        ? `المسافة (${effectiveDistanceKm} كم) أقل من مسافة السفر (~78 كم).`
        : !hanafiStayOk
          ? `نية الإقامة 15 يوماً فأكثر تقطع حكم السفر — يجب الإتمام.`
          : 'القصر واجب في الرباعية طوال السفر ما دامت نية الإقامة أقل من 15 يوماً.',
      summaryEn: !hanafiDistOk
        ? `Distance (${effectiveDistanceKm} km) is below the ~78 km threshold.`
        : !hanafiStayOk
          ? 'Intended stay of 15+ days ends traveler status — pray full prayers.'
          : 'Shortening 4-rak‘ah prayers is obligatory while intended stay is under 15 days.',
    },
    {
      schoolId: 'urf',
      nameAr: 'العُرف (اختيار شيخ الإسلام ابن تيمية)',
      nameEn: 'Customary Travel (‘Urf — Ibn Taymiyyah)',
      distanceThresholdKm: null,
      stayLimitDays: null,
      qasrApplies: urfQasr,
      jamNoteAr: 'القصر والجمع مرتبطان بما يُسمى سفراً في عرف الناس، دون تحديد صارم بالكيلومتر أو بأربعة أيام ما لم ينوِ الاستيطان.',
      jamNoteEn: 'Tied to what is customarily considered travel (‘urf) without a rigid km or 4-day cap unless settling permanently.',
      summaryAr: urfQasr
        ? 'إن كان الخروج يُعدّ سفراً في العرف مع التزود والانقطاع عن البلد فلك القصر.'
        : 'المسافة قصيرة جداً وقد لا تُعدّ سفراً في العرف العام.',
      summaryEn: urfQasr
        ? 'If the journey is customarily recognized as travel, shortening applies.'
        : 'Very short distance — generally not regarded as travel in common custom.',
    },
  ]

  return {
    effectiveDistanceKm,
    straightLineKm,
    destinationQiblaDeg,
    rulings,
  }
}

export const TRAVEL_DUAS = [
  {
    id: 'riding',
    titleAr: 'دعاء الركوب والسفر',
    titleEn: 'Dua for Mounting & Starting Travel',
    arabic:
      'اللهُ أَكْبَرُ، اللهُ أَكْبَرُ، اللهُ أَكْبَرُ، ﴿سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ ۝ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ﴾، اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ.',
    source: 'صحيح مسلم ١٣٤٢ · Sahih Muslim 1342',
  },
  {
    id: 'stopping',
    titleAr: 'دعاء نزول المنزل (فندق أو محطة)',
    titleEn: 'Dua Upon Stopping at a Lodging',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.',
    source: 'صحيح مسلم ٢٧٠٨ · Sahih Muslim 2708',
  },
  {
    id: 'ascending',
    titleAr: 'التكبير عند الصعود والتسبيح عند النزول',
    titleEn: 'Takbir Ascending & Tasbih Descending',
    arabic: 'كَانَ النَّبِيُّ ﷺ إِذَا صَعِدَ كَبَّرَ (اللهُ أَكْبَرُ)، وَإِذَا نَزَلَ سَبَّحَ (سُبْحَانَ اللهِ).',
    source: 'صحيح البخاري ٢٩٩٣ · Sahih al-Bukhari 2993',
  },
  {
    id: 'returning',
    titleAr: 'دعاء الرجوع من السفر',
    titleEn: 'Dua Upon Returning Home',
    arabic: 'آيِبُونَ، تَائِبُونَ، عَابِدُونَ، لِرَبِّنَا حَامِدُونَ.',
    source: 'صحيح مسلم ١٣٤٢ · حصن المسلم ٢٠٧',
  },
] as const
