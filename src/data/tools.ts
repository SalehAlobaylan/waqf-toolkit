import type { Locale } from '@/i18n'
import { REPO_URL } from '@/lib/github'

export type ToolStatus = 'available' | 'experimental' | 'planned' | 'archived'
export type ToolCategory = 'Media' | 'Privacy' | 'Documents' | 'Everyday'

/**
 * Where a tool's processing happens. Disclosed on every tool page:
 * - `browser`   — everything runs in the user's browser; no uploads.
 * - `server`    — processed by our own server (server functions/proxy).
 * - `cloud-api` — data is sent to a named third-party service.
 */
export type ToolProcessing = 'browser' | 'server' | 'cloud-api'

/**
 * Locale-specific display text for a tool. The English copy lives directly on
 * the tool; every other supported locale is required under `translations`.
 */
export type ToolTranslation = {
  name: string
  shortDescription: string
  description: string
  processingNote: string
}

export type Tool = {
  slug: string
  name: string
  shortDescription: string
  description: string
  category: ToolCategory
  status: ToolStatus
  license: string
  stack: string[]
  /** Where processing happens — surfaced verbatim alongside processingNote. */
  processing: ToolProcessing
  /** Third-party services involved when `processing` is `cloud-api`. */
  providers?: string[]
  /** Plain-language statement of exactly where data goes. */
  processingNote: string
  translations: { ar: ToolTranslation }
  supportedFormats: string[]
  featured: boolean
  /** Roadmap issue tracking this tool's development. */
  trackingIssue?: number
  updatedAt: string
  /** Set once the project repository is public. */
  repoUrl?: string
}

export const CATEGORIES: ToolCategory[] = [
  'Media',
  'Privacy',
  'Documents',
  'Everyday',
]

export const STATUS_ORDER: ToolStatus[] = [
  'available',
  'experimental',
  'planned',
  'archived',
]

/**
 * Tool catalog.
 *
 * Rules for editing this file:
 * - Only set `status: 'available'` when the tool is usable end-to-end here
 *   on the site.
 * - `repoUrl` must point at a real, public repository.
 * - Every tool is a web tool: reachable in the browser, nothing to install.
 * - `processing` + `processingNote` must state exactly where data goes
 *   (the user's browser, our server, or a named third-party API). Never
 *   imply local-only handling unless it is actually true.
 * - Every tool ships with an Arabic translation under `translations.ar`.
 */
export const TOOLS: Tool[] = [
  {
    slug: 'video-music-remover',
    trackingIssue: 1,
    name: 'Video Music Remover',
    shortDescription: 'Remove background music from a video, right in your browser.',
    description:
      'Separates speech and background music in a video so you can keep the voice track and work with a cleaner source.',
    category: 'Media',
    status: 'archived',
    license: 'AGPL-3.0',
    stack: ['Python', 'FFmpeg', 'Demucs'],
    processing: 'browser',
    processingNote:
      'Processing happens inside your browser session — nothing is uploaded. If a future version adds cloud assistance, this note will say exactly what is sent.',
    translations: {
      ar: {
        name: 'إزالة الموسيقى من الفيديو',
        shortDescription: 'إزالة موسيقى الخلفية من الفيديو، مباشرة داخل متصفحك.',
        description:
          'فصل الكلام عن موسيقى الخلفية في مقطع الفيديو، للاحتفاظ بمسار الصوت والعمل على مصدر أنظف.',
        processingNote:
          'تتم المعالجة داخل جلسة متصفحك — لا يُرفع أي شيء. إن أُضيفت معالجة سحابية مستقبلاً، ستوضّح هذه الملاحظة بالضبط ما يُرسَل وإلى أين.',
      },
    },
    supportedFormats: ['MP4', 'MOV', 'WebM'],
    featured: false,
    updatedAt: '2026-08-10',
  },
  {
    slug: 'subtitle-cleaner',
    trackingIssue: 8,
    name: 'Subtitle Cleaner',
    shortDescription:
      'Clean subtitle files without changing their meaning.',
    description:
      'Fix timing gaps, duplicate lines, and formatting noise in subtitle files. Keep the words, lose the clutter.',
    category: 'Media',
    status: 'archived',
    license: 'GPL-3.0',
    stack: ['Rust', 'WebAssembly'],
    processing: 'browser',
    processingNote:
      'Subtitles are parsed in your browser — the file never leaves it.',
    translations: {
      ar: {
        name: 'تنظيف ملفات الترجمة النصية',
        shortDescription: 'تنظيف ملفات الترجمة النصية دون المساس بالمعنى.',
        description:
          'صحّح فجوات التوقيت والأسطر المكررة وشوائب التنسيق في ملفات الترجمة. تبقى الكلمات كما هي، ويذهب العشواء.',
        processingNote:
          'تُقرأ ملفات الترجمة داخل متصفحك — لا يغادر الملف متصفحك أبداً.',
      },
    },
    supportedFormats: ['SRT', 'VTT', 'ASS'],
    featured: false,
    updatedAt: '2026-07-28',
  },
  {
    slug: 'image-metadata-remover',
    trackingIssue: 2,
    name: 'Image Metadata Remover',
    shortDescription:
      'Remove hidden metadata from images before sharing them.',
    description:
      'Inspect and remove EXIF details such as location, device model, and timestamps. A small step worth taking before an image leaves your hands.',
    category: 'Privacy',
    status: 'archived',
    license: 'MIT',
    stack: ['TypeScript', 'Web Workers'],
    processing: 'browser',
    processingNote:
      'Planned to run entirely in your browser: images are read and rewritten locally, with no network request.',
    translations: {
      ar: {
        name: 'إزالة البيانات الوصفية من الصور',
        shortDescription: 'إزالة البيانات الوصفية المخفية من الصور قبل مشاركتها.',
        description:
          'افحص بيانات EXIF واحذفها — كالموقع الجغرافي وطراز الجهاز وأوقات الالتقاط — قبل أن تغادر الصورة يديك. خطوة صغيرة تستحق العناء.',
        processingNote:
          'مخطط لها أن تعمل داخل متصفحك بالكامل: تُقرأ الصور وتُعاد كتابتها محلياً، دون أي طلب شبكة.',
      },
    },
    supportedFormats: ['JPG', 'PNG', 'HEIC'],
    featured: false,
    updatedAt: '2026-07-15',
  },
  {
    slug: 'video-face-blur',
    trackingIssue: 3,
    name: 'Video Face Blur',
    shortDescription: 'Blur faces, screens, and sensitive areas in video.',
    description:
      'A careful video privacy pass for community footage. Mark areas frame by frame, then export a copy with those regions blurred.',
    category: 'Privacy',
    status: 'archived',
    license: 'MIT',
    stack: ['TypeScript', 'WebCodecs', 'OpenCV'],
    processing: 'browser',
    processingNote:
      'Designed to run in your browser during the experiment. Experimental builds may be slower.',
    translations: {
      ar: {
        name: 'تشويش الوجوه في الفيديو',
        shortDescription: 'تشويش الوجوه والشاشات والمواضع الحساسة في الفيديو.',
        description:
          'خطوة خصوصية دقيقة لمقاطع المجتمع. حدّد المواضع إطاراً بإطار، ثم صدّر نسخة تكون تلك المناطق فيها مموّهة.',
        processingNote:
          'صُممت لتعمل داخل متصفحك خلال المرحلة التجريبية. النسخ التجريبية قد تكون أبطأ.',
      },
    },
    supportedFormats: ['MP4', 'MOV'],
    featured: false,
    updatedAt: '2026-07-02',
  },
  {
    slug: 'pdf-merger',
    trackingIssue: 4,
    name: 'PDF Merger',
    shortDescription: 'Merge and reorder PDFs into one document.',
    description:
      'Combine scanned pages and separate PDFs into one ordered document, then rearrange pages until it reads correctly.',
    category: 'Documents',
    status: 'archived',
    license: 'MIT',
    stack: ['TypeScript', 'PDF.js'],
    processing: 'browser',
    processingNote:
      'Merging will happen in your browser — PDFs are not uploaded.',
    translations: {
      ar: {
        name: 'دمج ملفات PDF',
        shortDescription: 'دمج ملفات PDF وإعادة ترتيبها في مستند واحد.',
        description:
          'اجمع الصفحات الممسوحة ضوئياً وملفات PDF المنفصلة في مستند واحد مرتّب، ثم أعد ترتيب الصفحات حتى يستقيم القراءة.',
        processingNote:
          'سيتم الدمج داخل متصفحك — لا تُرفع ملفات PDF.',
      },
    },
    supportedFormats: ['PDF'],
    featured: false,
    updatedAt: '2026-06-20',
  },
  {
    slug: 'pdf-extractor',
    trackingIssue: 5,
    name: 'PDF Page & Text Extractor',
    shortDescription: 'Extract pages and text from a PDF in your browser.',
    description:
      'A focused PDF workbench for splitting pages, extracting text, and preparing documents for a handoff.',
    category: 'Documents',
    status: 'archived',
    license: 'MPL-2.0',
    stack: ['TypeScript', 'PDF.js'],
    processing: 'browser',
    processingNote:
      'Planned as an in-browser workbench: split pages and extract text without uploading anything.',
    translations: {
      ar: {
        name: 'استخراج صفحات PDF ونصوصها',
        shortDescription: 'استخراج الصفحات والنصوص من ملف PDF داخل متصفحك.',
        description:
          'مساحة عمل مركّزة لملفات PDF: تقسيم الصفحات، واستخراج النصوص، وتجهيز المستندات للتسليم.',
        processingNote:
          'مخطط لها كمساحة عمل داخل المتصفح: قسّم الصفحات واستخرج النصوص دون رفع أي شيء.',
      },
    },
    supportedFormats: ['PDF'],
    featured: false,
    updatedAt: '2026-06-05',
  },
  {
    slug: 'audio-trimmer-converter',
    trackingIssue: 6,
    name: 'Audio Trimmer & Converter',
    shortDescription: 'Trim and convert audio right in your browser.',
    description:
      'Cut silence, trim clips, and convert between common audio formats. Built for long lecture recordings that other tools struggle with.',
    category: 'Media',
    status: 'archived',
    license: 'MIT',
    stack: ['TypeScript', 'Web Audio API'],
    processing: 'browser',
    processingNote:
      'Trimming and conversion will run in your browser — the audio never leaves it.',
    translations: {
      ar: {
        name: 'اقتطاب الصوت وتحويل صيغه',
        shortDescription: 'اقتطاب المقاطع الصوتية وتحويل صيغها داخل متصفحك.',
        description:
          'احذف فترات الصمت، واقتطاب المقاطع، وحوّل بين صيغ الصوت الشائعة. صُمّمت للمحاضرات الطويلة التي تعجز عنها أدوات أخرى.',
        processingNote:
          'سيتم الاقتطاب والتحويل داخل متصفحك — لا يغادر الصوت متصفحك أبداً.',
      },
    },
    supportedFormats: ['MP3', 'M4A', 'WAV', 'OGG'],
    featured: false,
    updatedAt: '2026-05-22',
  },
  {
    slug: 'image-redaction',
    trackingIssue: 7,
    name: 'Image Redaction',
    shortDescription: 'Blur or cover sensitive areas in screenshots.',
    description:
      'Obscure names, messages, and private details in images before sharing them publicly. Quick selection tools with sensible defaults.',
    category: 'Privacy',
    status: 'archived',
    license: 'MIT',
    stack: ['TypeScript', 'Canvas API'],
    processing: 'browser',
    processingNote: 'Editing will happen entirely in your browser.',
    translations: {
      ar: {
        name: 'تغطية المواضع الحساسة في الصور',
        shortDescription: 'تشويش أو تغطية المواضع الحساسة في لقطات الشاشة.',
        description:
          'إخفاء الأسماء والرسائل والتفاصيل الخاصة في الصور قبل نشرها علناً، بأدوات تحديد سريعة وخيارات افتراضية معقولة.',
        processingNote:
          'سيتم التحرير داخل متصفحك بالكامل.',
      },
    },
    supportedFormats: ['PNG', 'JPG', 'WebP'],
    featured: false,
    updatedAt: '2026-05-10',
  },
  {
    slug: 'qibla-finder',
    trackingIssue: 9,
    name: 'Qibla Finder',
    shortDescription: 'Find the direction to the Kaaba — true-north bearing, no compass required.',
    description:
      'Enter any location or use your device, see the initial great-circle bearing to the Kaaba clockwise from true north, and align a static dial with a trusted true-north reference.',
    category: 'Everyday',
    status: 'available',
    repoUrl: REPO_URL,
    license: 'Apache-2.0',
    stack: ['TypeScript'],
    processing: 'browser',
    processingNote:
      'Bearing is calculated in your browser — coordinates are not stored or sent anywhere. No map or network request.',
    translations: {
      ar: {
        name: 'اتجاه القبلة',
        shortDescription: 'اعرف اتجاه الكعبة — زاوية من الشمال الحقيقي، دون الحاجة إلى بوصلة.',
        description:
          'أدخل أي موقع أو استخدم جهازك لمعرفة زاوية الدائرة العظمى إلى الكعبة باتجاه عقارب الساعة من الشمال الحقيقي، وطابق قرصاً ثابتاً مع مرجع موثوق للشمال الحقيقي.',
        processingNote:
          'يُحسب الاتجاه داخل متصفحك — لا تُخزّن الإحداثيات ولا تُرسل إلى أي جهة. لا خريطة ولا طلب شبكة.',
      },
    },
    supportedFormats: [],
    featured: true,
    updatedAt: '2026-08-30',
  },
  {
    slug: 'prayer-times-widget',
    trackingIssue: 10,
    name: 'Prayer Times Calculator',
    shortDescription: 'Prayer times for your location, with every method and convention shown.',
    description:
      'Calculate Fajr, sunrise, Dhuhr, Asr, Maghrib, and Isha for any date, coordinate, and IANA timezone. Choose a named method or custom angles, juristic, high-latitude rule, and minute adjustments — all documented in the methodology.',
    category: 'Everyday',
    status: 'available',
    repoUrl: REPO_URL,
    license: 'Apache-2.0',
    stack: ['TypeScript'],
    processing: 'browser',
    processingNote:
      'Times are computed in your browser from coordinates, date, and timezone you provide. Nothing is stored or sent anywhere.',
    translations: {
      ar: {
        name: 'حاسبة مواقيت الصلاة',
        shortDescription: 'مواقيت الصلاة لموقعك، مع عرض كل طريقة واصطلاح.',
        description:
          'احسب الفجر والشروق والظهر والعصر والمغرب والعشاء لأي تاريخ وإحداثيات ومنطقة زمنية. اختر طريقة مسمّاة أو زوايا مخصصة، والمذهب في العصر، وقاعدة خطوط العرض العالية، والتعديلات بالدقائق — كلها موثّقة في المنهجية.',
        processingNote:
          'تُحسب المواقيت داخل متصفحك من الإحداثيات والتاريخ والمنطقة الزمنية التي تقدّمها. لا يُخزَّن شيء ولا يُرسل إلى أي جهة.',
      },
    },
    supportedFormats: [],
    featured: true,
    updatedAt: '2026-08-30',
    // Calculation-sensitive projects ship only after domain review (see CONTRIBUTING.md).
  },
  {
    slug: 'hijri-converter',
    trackingIssue: 11,
    name: 'Hijri–Gregorian Converter',
    shortDescription: 'Convert dates between Gregorian and Hijri — Umm al-Qura (Saudi) or Tabular (Civil), explicitly.',
    description:
      'Bidirectional Gregorian ↔ Hijri conversion with explicit variant choice. Umm al-Qura uses the official Saudi table (1356–1500 AH); Civil uses the 30-year tabular cycle. Variant, version, and warning travel with every export.',
    category: 'Everyday',
    status: 'available',
    repoUrl: REPO_URL,
    license: 'Apache-2.0',
    stack: ['TypeScript'],
    processing: 'browser',
    processingNote:
      'Conversion runs in your browser from a bundled table/algorithm — no date is sent anywhere. No network request.',
    translations: {
      ar: {
        name: 'محول التاريخ الهجري',
        shortDescription: 'حوّل التواريخ بين الميلادي والهجري — أم القرى (السعودي) أو المدني (الجدولي)، بوضوح.',
        description:
          'تحويل ثنائي الاتجاه بين الميلادي والهجري مع اختيار نوع صريح. أم القرى يستخدم الجدول الرسمي السعودي (1356–1500هـ)؛ والمدني يستخدم التقويم الجدولي ذا الدورة 30 سنة. النوع والإصدار والتنبيه ترافق كل تصدير.',
        processingNote: 'التحويل يتم داخل متصفحك من جدول/خوارزمية مضمّنة — لا يُرسل التاريخ إلى أي جهة. لا طلب شبكة.',
      },
    },
    supportedFormats: [],
    featured: true,
    updatedAt: '2026-09-03',
  },
  {
    slug: 'zakat-calculator',
    trackingIssue: 12,
    name: 'Zakat Calculator',
    shortDescription: 'Organize monetary assets and estimate Zakat — transparent, decimal-precise, scholar-reviewed.',
    description:
      'A worksheet for cash, gold, silver, investments, receivables, and short-term liabilities. Choose gold (85g) or silver (595g) nisab, confirm hawl, and get an itemized 2.5% estimate with full trace. Not a fatwa — verify with qualified authority.',
    category: 'Everyday',
    status: 'available',
    repoUrl: REPO_URL,
    license: 'Apache-2.0',
    stack: ['TypeScript', 'decimal.js'],
    processing: 'browser',
    processingNote:
      'Zakat is computed in your browser from numbers you provide — nothing is sent anywhere. Optional local save stays on device.',
    translations: {
      ar: {
        name: 'حاسبة الزكاة',
        shortDescription: 'نظّم الأصول النقدية وقدّر الزكاة — بشفافية ودقة عشرية ومراجعة علمية.',
        description:
          'ورقة عمل للنقد والذهب والفضة والاستثمارات والديون والالتزامات قصيرة الأجل. اختر نصاب الذهب (85غ) أو الفضة (595غ)، وأكد الحول، واحصل على تقدير 2.5% مفصّل مع أثر كامل. ليس فتوى — تأكد مع جهة موثوقة.',
        processingNote: 'تُحسب الزكاة داخل متصفحك من الأرقام التي تُدخلها — لا يُرسل شيء إلى أي جهة. الحفظ المحلي اختياري ويبقى على الجهاز.',
      },
    },
    supportedFormats: [],
    featured: true,
    updatedAt: '2026-09-03',
  },
  {
    slug: 'adhkar-companion',
    trackingIssue: 13,
    name: 'Adhkar Companion',
    shortDescription: 'Morning and evening remembrances with a private counter — no account, nothing uploaded.',
    description:
      'A curated set of morning and evening adhkar with prescribed counts, a calm focus counter, and optional on-device progress. Copy a card with full source or print a booklet. Not a fatwa — verify wording with a qualified teacher.',
    category: 'Everyday',
    status: 'available',
    repoUrl: REPO_URL,
    license: 'Apache-2.0',
    stack: ['TypeScript'],
    processing: 'browser',
    processingNote:
      'Counts and marks stay in your browser — nothing is sent anywhere. Saving on the device is opt-in and can be cleared anytime.',
    translations: {
      ar: {
        name: 'رفيق الأذكار',
        shortDescription: 'أذكار الصباح والمساء مع عدّاد خاص — دون حساب ودون رفع أي شيء.',
        description:
          'مجموعة مختارة من أذكار الصباح والمساء بأعدادها، مع عدّاد هادئ وتقدّم اختياري على جهازك. انسخ بطاقة بمصدرها الكامل أو اطبع كتيباً. ليس فتوى — تأكد من النصوص مع معلم موثوق.',
        processingNote:
          'تبقى العدّات والعلامات داخل متصفحك — لا يُرسل شيء إلى أي جهة. الحفظ على الجهاز اختياري ويمكن مسحه في أي وقت.',
      },
    },
    supportedFormats: ['JSON', 'PDF', 'PNG', 'JPEG', 'WebP'],
    featured: true,
    updatedAt: '2026-09-08',
  },
  {
    slug: 'card-studio',
    trackingIssue: 16,
    name: 'Card Studio',
    shortDescription:
      'Compose a Dua, Ayah, or scholar quote into a designed card — measured typography, source on the image.',
    description:
      'Pick Arabic text from a curated Dua starter set, the Quran (Tanzil Uthmani, verbatim), or scholar quotes; combine up to three blocks in one of 23 art-directed templates; and export a PNG/JPG/WebP card, a print sheet, a carousel ZIP, or text/JSON with full provenance. Arabic typography is measured, never clipped, and never auto-corrected. Arabic only — no translation, no uploads.',
    category: 'Everyday',
    status: 'available',
    repoUrl: REPO_URL,
    license: 'Apache-2.0',
    stack: ['TypeScript', 'Canvas API'],
    processing: 'browser',
    processingNote:
      'All texts are bundled and rendered in your browser — nothing is uploaded. A draft stays on your device only if you opt in.',
    translations: {
      ar: {
        name: 'استوديو البطاقات',
        shortDescription:
          'اجمع دعاءً أو آية أو اقتباساً من كلام العلماء في بطاقة مصمّمة — تنضبط حروفها ويُطبع مصدرها داخل الصورة.',
        description:
          'اختر نصاً عربياً من مجموعة أدعية مختارة، أو من القرآن (مصحف تنزيل بالرسم العثماني، كما هو)، أو من كلام العلماء؛ واجمع حتى ثلاثة نصوص في واحد من 23 قالباً مصمّماً؛ ثم صدّر بطاقة PNG/JPG/WebP أو ورقة للطباعة أو ملف سلسلة مضغوط أو نصاً/JSON بكامل بيانات المصدر. تنضبط العربية قياساً، ولا تُقتطع ولا تُصحَّح تلقائياً. العربية فقط — بلا ترجمة وبلا رفع.',
        processingNote:
          'كل النصوص مضمّنة ويجري عرضها داخل متصفحك — لا يُرفع أي شيء. وتبقى المسودة على جهازك عند اختيار الحفظ فقط.',
      },
    },
    supportedFormats: ['PNG', 'JPEG', 'WebP', 'JSON', 'TXT'],
    featured: true,
    updatedAt: '2026-09-13',
  },
  {
    slug: 'quran-verifier',
    name: 'Quran Paste & Citation Formatter',
    shortDescription:
      'Paste any Arabic draft to detect verses, fix Uthmani spelling verbatim, and format citations.',
    description:
      'Audits pasted articles, threads, or WhatsApp messages locally against Tanzil Uthmani v1.1. Highlights orthographic drift word-by-word without mutating canonical text and formats clean WhatsApp, Markdown, or academic citations.',
    category: 'Documents',
    status: 'experimental',
    license: 'Apache-2.0',
    stack: ['TypeScript'],
    processing: 'browser',
    processingNote:
      'Verification runs entirely in your browser against bundled Tanzil Uthmani data — your draft is never uploaded.',
    translations: {
      ar: {
        name: 'مدقّق ومُنسّق الآيات التلقائي',
        shortDescription:
          'ألصق أي مسودة لاكتشاف الآيات وتصحيحها بالرسم العثماني حرفياً وتنسيق تخريجها.',
        description:
          'يدقّق المقالات والمنشورات ورسائل الواتساب محلياً مقابل مصحف تنزيل العثماني (v1.1)، ويعرض الفروقات بوضوح دون أي تعديل آلي على النص المقدس، مع تنسيق فوري للواتساب أو Markdown أو الأبحاث.',
        processingNote:
          'يتم التدقيق بالكامل داخل متصفحك مقابل بيانات تنزيل العثمانية — لا تُرفع مسودتك لأي خادم.',
      },
    },
    supportedFormats: ['TXT', 'MD', 'JSON'],
    featured: false,
    updatedAt: '2026-12-31',
  },
  {
    slug: 'citation-studio',
    name: 'Verified Citation Builder',
    shortDescription:
      'Compose source-locked Hadith or scholar quotes whose book, number, and grading survive forwarding.',
    description:
      'Binds Arabic text with structured provenance (collection, book, numbering system, grading, and grader) into WhatsApp-safe text, Markdown footnotes, and PNG cards — clearly distinguishing verified packs from manual entries.',
    category: 'Documents',
    status: 'experimental',
    license: 'Apache-2.0',
    stack: ['TypeScript', 'Canvas API'],
    processing: 'browser',
    processingNote:
      'Citations and PNG cards are generated in your browser — nothing is sent to any server.',
    translations: {
      ar: {
        name: 'عدسة التوثيق والاقتباس',
        shortDescription:
          'ركّب اقتباساً موثّقاً من الحديث أو كلام العلماء يحفظ مصدره ورقمه ودرجته عند إعادة التوجيه.',
        description:
          'يربط النص العربي ببطاقة تخريج منظّمة (الكتاب، الباب، الرقم ونظام الترقيم، الدرجة والمحقق) في نص واتساب وهامش Markdown وبطاقة PNG، مع فصل واضح بين المختارات الموثّقة والنصوص المدخلة يدوياً.',
        processingNote:
          'يُبنى الاقتباس وتُصدَّر البطاقة داخل متصفحك بالكامل — لا يُرسل أي شيء لأي خادم.',
      },
    },
    supportedFormats: ['PNG', 'MD', 'TXT'],
    featured: false,
    updatedAt: '2026-12-31',
  },
  {
    slug: 'family-khatmah',
    name: 'Family Khatmah Sheet',
    shortDescription:
      'Coordinate a 30-Juz family or group Quran khatmah with zero login — export a status PNG or WhatsApp list.',
    description:
      'Replaces messy WhatsApp copy-paste lists with a clean 30-Juz board, stale-claim reminders, a dignified 30-tile visual PNG card, and zero-server share links stored strictly in the URL hash.',
    category: 'Everyday',
    status: 'experimental',
    license: 'Apache-2.0',
    stack: ['TypeScript', 'Canvas API'],
    processing: 'browser',
    processingNote:
      'Names and Juz assignments stay in your browser and inside the URL hash fragment — never sent to a server.',
    translations: {
      ar: {
        name: 'منسّق الختمة العائلية',
        shortDescription:
          'وزّع أجزاء الختمة الثلاثين للعائلة أو القروب بلا تسجيل — وصدّر بطاقة حالة PNG أو قائمة واتساب.',
        description:
          'يستبدل قوائم النسخ واللصق الفوضوية بلوحة نظيفة لـ 30 جزءاً مع تنبيه الأجزاء المتأخرة، وبطاقة حالة بصرية راقية بصيغة PNG، ورابط مشاركة محلي يُحفظ داخل عنوان المتصفح دون أي خادم.',
        processingNote:
          'تبقى الأسماء وتوزيع الأجزاء داخل متصفحك وفي جزء الرابط المحلي (#) فقط — لا تُرسل لأي خادم.',
      },
    },
    supportedFormats: ['PNG', 'TXT'],
    featured: false,
    updatedAt: '2026-12-31',
  },
  {
    slug: 'mosque-publisher',
    name: 'Mosque Screen & Notice Publisher',
    shortDescription:
      'Design 16:9 hallway TV boards and 1:1 WhatsApp notices with built-in distance readability checks.',
    description:
      'Creates unified iqamah boards, lecture announcements, and Jumuah notices for 16:9 mosque TVs (1920×1080 with 5% overscan safe margin) and 1:1 WhatsApp squares (1080×1080), complete with viewing-distance legibility auditing.',
    category: 'Media',
    status: 'experimental',
    license: 'Apache-2.0',
    stack: ['TypeScript', 'Canvas API'],
    processing: 'browser',
    processingNote:
      'Slides and PNG exports are rendered directly in your browser — nothing is uploaded.',
    translations: {
      ar: {
        name: 'ناشر شاشة وإعلانات المسجد',
        shortDescription:
          'صمّم شرائح شاشات المسجد 16:9 ونسخة الواتساب 1:1 مع فحص فوري للوضوح من مسافة المصلى.',
        description:
          'يبني جداول الإقامة وإعلانات الدروس وتنبيهات الجمعة بمقاس 16:9 لشاشات المساجد (مع هامش أمان 5%) ونسخة مربعة 1:1 لقروبات الواتساب، مع فحص آلي لحجم الخط والتباين لمسافة 3–8 أمتار.',
        processingNote:
          'تُصمَّم الشرائح وتُصدَّر صور PNG بالكامل داخل متصفحك — لا يُرفع أي شيء.',
      },
    },
    supportedFormats: ['PNG', 'PDF'],
    featured: false,
    updatedAt: '2026-12-31',
  },
  {
    slug: 'khutbah-studio',
    name: 'Khutbah Composer & Pulpit Timer',
    shortDescription:
      'Draft two-part Friday khutbahs with dual-cadence Arabic + Quran timing, large-print pulpit view, and WhatsApp summary.',
    description:
      'Estimates delivery duration separately for MSA oratory (accounting for long Arabic words), slower Quran tartil, and the sitting pause between the two khutbahs. Includes a distraction-free pulpit read view and one-click congregation summary.',
    category: 'Documents',
    status: 'experimental',
    license: 'Apache-2.0',
    stack: ['TypeScript'],
    processing: 'browser',
    processingNote:
      'Your khutbah draft stays strictly in your browser memory — nothing is sent to any server.',
    translations: {
      ar: {
        name: 'استوديو الخطبة ومؤقّت المنبر',
        shortDescription:
          'أعدّ خطبة الجمعة بحساب زمني مزدوج للخطابة والترتيل، ووضع قراءة للمنبر وملخص واتساب للمصلين.',
        description:
          'يحسب زمن الإلقاء بدقة مراعياً إيقاع الفصحى وكلماتها الطويلة وإيقاع ترتيل الآيات وجلسة الاستراحة بين الخطبتين، مع وضع قراءة مريح بخط كبير للطباعة أو الجهاز وملخص فوري للمصلين.',
        processingNote:
          'تبقى مسودة خطبتك داخل ذاكرة متصفحك فقط — لا تُرسل لأي خادم.',
      },
    },
    supportedFormats: ['TXT', 'PDF'],
    featured: false,
    updatedAt: '2026-12-31',
  },
  {
    slug: 'murajaah-planner',
    name: 'Hifz & Murajaah Planner',
    shortDescription:
      'Build a sustainable Quran memorization & review schedule (Al-Husun al-Khamsah or Classic) with burnout guards and .ics export.',
    description:
      'Balances new memorization, near-past consolidation, and far-past cumulative review with configurable rest days, daily time-budget burnout warnings, and one-click calendar (.ics) export.',
    category: 'Everyday',
    status: 'experimental',
    license: 'Apache-2.0',
    stack: ['TypeScript'],
    processing: 'browser',
    processingNote:
      'Your memorization progress and schedule are computed locally in your browser — no account or server.',
    translations: {
      ar: {
        name: 'مخطّط الحفظ والمراجعة الذكي',
        shortDescription:
          'ابنِ جدول حفظ ومراجعة متوازن (الحصون الخمسة أو الكلاسيكية) مع إنذار الإرهاق وتصدير للتقويم.',
        description:
          'يوازن بين الحفظ الجديد والماضي القريب والماضي البعيد التراكمي مع أيام راحة وتدارك، وتنبيه عند تجاوز وقتك اليومي المتاح، وتصدير فوري لملف تقويم (.ics).',
        processingNote:
          'تُحسب خطتك ورصيد حفظك محلياً داخل متصفحك — بلا حساب وبلا خادم.',
      },
    },
    supportedFormats: ['ICS', 'PDF'],
    featured: false,
    updatedAt: '2026-12-31',
  },
  {
    slug: 'wasiyyah-builder',
    name: 'Islamic Will & Amanah Worksheet',
    shortDescription:
      'Prepare a RAM-only Wasiyyah draft with a 1/3 stress-test, heir-conflict check, and AES-256 encrypted local backup.',
    description:
      'Structures funeral costs, debts/mahr/zakat, voluntary bequests (≤ 1/3 of net estate with a -50% drop stress test and no-bequest-to-heir warning), and a separate confidential digital-legacy annex. Draft worksheet only — not a fatwa or notarized deed.',
    category: 'Privacy',
    status: 'experimental',
    license: 'Apache-2.0',
    stack: ['TypeScript', 'Web Crypto API'],
    processing: 'browser',
    processingNote:
      'RAM-only by default — never written to localStorage or sent to any server. Optional AES-256-GCM backup stays on your device.',
    translations: {
      ar: {
        name: 'منشئ مسودة الوصية والأمانات',
        shortDescription:
          'أعدّ مسودة وصية خاصة في الذاكرة المؤقتة مع حارس الثلث وكشف «لا وصية لوارث» وتشفير AES-256 محلي.',
        description:
          'يرتّب حقوق التركة (التجهيز، الديون والزكاة، الوصية ضمن الثلث مع اختبار هبوط 50%، وكشف الوصية لوارث) ويفصل ورقة التوثيق والشهود عن ملحق الأمانات الرقمية. ورقة تحضيرية فقط وليست فتوى ولا صكاً موثّقاً.',
        processingNote:
          'تعمل في الذاكرة المؤقتة (RAM) فقط — لا تُخزَّن في المتصفح ولا تُرسل لأي خادم، مع نسخ احتياطي مشفّر محلياً عند الطلب.',
      },
    },
    supportedFormats: ['PDF', 'JSON'],
    featured: false,
    updatedAt: '2026-12-31',
  },
  {
    slug: 'faraid-explainer',
    name: 'Visual Faraid Inheritance Explainer',
    shortDescription:
      'Explore Islamic inheritance shares with exact BigInt fractions, Awl/Radd/Umariyyatan handling, and Quranic proof cards.',
    description:
      'Calculates exact rational shares (no floating-point rounding drift) with a visual SVG waterfall, base-to-final denominator tracking (Awl, Radd, Umariyyatan, Hajb al-Nuqsan), and Quranic citations. Educational explainer only — not a fatwa or probate decree.',
    category: 'Documents',
    status: 'experimental',
    license: 'Apache-2.0',
    stack: ['TypeScript'],
    processing: 'browser',
    processingNote:
      'All estate figures and family structures stay in your browser memory — nothing is uploaded.',
    translations: {
      ar: {
        name: 'شارح ومُقسّم المواريث البصري',
        shortDescription:
          'افهم أنصبة الميراث بكسور دقيقة (BigInt) ورسم بياني مع معالجة العول والرد والعمرية وبطاقات الدليل القرآني.',
        description:
          'يحسب الفروض والعصبات بكسور رياضية دقيقة بلا تقريب عشري، ويعرض أصل المسألة والعول والرد وحجب النقصان مع الاستشهاد بآيات المواريث. شارح تعليمي فقط وليس فتوى ولا بديلاً عن صك حصر الورثة.',
        processingNote:
          'تبقى أرقام التركة وبيانات الورثة في ذاكرة متصفحك فقط — لا يُرفع أي شيء.',
      },
    },
    supportedFormats: ['PDF'],
    featured: false,
    updatedAt: '2026-12-31',
  },
  {
    slug: 'purification-ledger',
    name: 'Stock & Dividend Purification Ledger',
    shortDescription:
      'Compute stock purification across Dividend %, Saudi per-share, or AAOIFI No. 21 methods with CSV import and 30/30/5 screening.',
    description:
      'Decimal-exact portfolio purification ledger supporting three methodologies, local CSV import, an AAOIFI 30/30/5 ratio scratchpad, and a charity disbursement tracker explicitly separated from Zakat.',
    category: 'Everyday',
    status: 'experimental',
    license: 'Apache-2.0',
    stack: ['TypeScript', 'decimal.js'],
    processing: 'browser',
    processingNote:
      'Holdings and CSV imports are processed strictly in your browser memory — never uploaded.',
    translations: {
      ar: {
        name: 'دفتر تطهير الأسهم والأرباح',
        shortDescription:
          'احسب مبلغ التطهير بثلاث منهجيات (التوزيعات، معامل السهم السعودي، أيوفي 21) مع استيراد CSV وفحص 30/30/5.',
        description:
          'دفتر دقيق لحساب تطهير الأسهم باستخدام Decimal.js مع استيراد محلي لملفات CSV وفحص ضوابط أيوفي (30/30/5) ومتابعة الصرف الخيري مع التنبيه الصريح بأن التطهير ليس زكاة.',
        processingNote:
          'تُعالج بيانات محفظتك وملفات CSV داخل ذاكرة متصفحك بالكامل — لا تُرفع لأي خادم.',
      },
    },
    supportedFormats: ['CSV', 'PDF'],
    featured: false,
    updatedAt: '2026-12-31',
  },
  {
    slug: 'khatmah-blueprint',
    name: 'Smart Khatmah Blueprint',
    shortDescription:
      'Build an exact 604-page Madani Mushaf khatmah plan with weekend weighting, zero-guilt rebalancing, and .ics export.',
    description:
      'Uses exact King Fahd Madani Mushaf Juz page boundaries (Juz 1 = 21p, Juz 30 = 23p), supports Fri–Sat or Sat–Sun weekend weighting, 5-prayer breakdowns, 29-day Ramadan presets, 3 zero-guilt rebalance modes, printable A5 pocket cards, and .ics calendar export.',
    category: 'Everyday',
    status: 'experimental',
    license: 'Apache-2.0',
    stack: ['TypeScript'],
    processing: 'browser',
    processingNote:
      'Your reading pace and schedule stay entirely inside your browser — no account or server.',
    translations: {
      ar: {
        name: 'مهندس خطة الختمة الذكية',
        shortDescription:
          'صمّم خطة ختمة دقيقة بمصحف المدينة (604 صفحة) مع أوزان العطلة وإعادة التوازن بلا تأنيب وتصدير للتقويم.',
        description:
          'يعتمد حدود أجزاء مصحف المدينة النبوية الدقيقة (الجزء 1 = 21 صفحة، والجزء 30 = 23 صفحة)، ويدعم زيادة الورد في عطلة الأسبوع، وتقسيم الصلوات الخمس، وقالب رمضان 29 يوماً، و3 أوضاع لإعادة التوازن عند التأخر، مع بطاقة جيب A5 وتصدير .ics.',
        processingNote:
          'تُحسب خطتك ووردك اليومي بالكامل داخل متصفحك — بلا حساب وبلا خادم.',
      },
    },
    supportedFormats: ['ICS', 'PDF'],
    featured: false,
    updatedAt: '2026-12-31',
  },
  {
    slug: 'traveler-companion',
    name: 'Traveler’s Fiqh Companion',
    shortDescription:
      'Compare Qasr & Jam‘ rules across madhhabs by route distance and stay duration, with destination Qibla and authentic travel duas.',
    description:
      'Side-by-side matrix comparing Majority (~81 km / 4 days), Hanafi (~78 km / 15 days + Jam‘ Suri), and Customary (‘Urf) travel rulings with city-boundary reminders, destination Qibla bearing, and authentic prophetic travel supplications.',
    category: 'Everyday',
    status: 'experimental',
    license: 'Apache-2.0',
    stack: ['TypeScript'],
    processing: 'browser',
    processingNote:
      'Route distance and Qibla calculations run offline in your browser — no location tracking.',
    translations: {
      ar: {
        name: 'رفيق المسافر الفقهي',
        shortDescription:
          'قارن أحكام القصر والجمع بين المذاهب حسب المسافة ومدة الإقامة، مع بوصلة الوجهة وأدعية السفر الصحيحة.',
        description:
          'يعرض مصفوفة واضحة تقارن بين الجمهور (~81 كم / 4 أيام) والحنفية (~78 كم / 15 يوماً والجمع الصوري) والعُرف مع تنبيه مجاوزة عمران البلد، وزاوية القبلة في الوجهة، وأدعية السفر الثابتة في الصحيحين.',
        processingNote:
          'تُحسب المسافات واتجاه القبلة محلياً داخل متصفحك — دون أي تتبع لموقعك.',
      },
    },
    supportedFormats: ['PDF', 'TXT'],
    featured: false,
    updatedAt: '2026-12-31',
  },
  {
    slug: 'ibadah-printables',
    name: 'Printable Wudu & Salah Studio',
    shortDescription:
      'Generate aniconic (zero-face) A3 posters, A5 flashcards, and cut-out games for teaching Wudu & Salah with ink-saver mode.',
    description:
      'Creates ready-to-print educational sheets with minimalist geometric symbols, Fard (Quran 5:6) vs. Sunnah badges, a 5-prayer Rakat matrix, and independent toggles for Arabic tashkeel, transliteration, English, and black-and-white ink-saver printing.',
    category: 'Media',
    status: 'experimental',
    license: 'Apache-2.0',
    stack: ['TypeScript'],
    processing: 'browser',
    processingNote:
      'Print sheets are rendered locally in your browser — nothing is uploaded.',
    translations: {
      ar: {
        name: 'مطبوعات الوضوء والصلاة التعليمية',
        shortDescription:
          'أنشئ ملصقات A3 وبطاقات A5 وألعاب ترتيب غير تصويرية (بلا وجوه) لتعليم الوضوء والصلاة مع وضع توفير الحبر.',
        description:
          'يُخرج مطبوعات تعليمية جاهزة للطباعة برموز هندسية غير تصويرية، مع تمييز فروض الوضوء (المائدة: 6) من سننه، وجدول ركعات الصلوات الخمس، وخيارات مستقلة للتشكيل والنطق والترجمة ووضع الأبيض والأسود.',
        processingNote:
          'تُجهَّز صفحات الطباعة بالكامل داخل متصفحك — لا يُرفع أي شيء.',
      },
    },
    supportedFormats: ['PDF'],
    featured: false,
    updatedAt: '2026-12-31',
  },
]

export function getTool(slug: string): Tool | undefined {
  return TOOLS.find((tool) => tool.slug === slug)
}

export type ToolText = Pick<
  Tool,
  'name' | 'shortDescription' | 'description' | 'processingNote'
>

function englishText(tool: Tool): ToolText {
  return {
    name: tool.name,
    shortDescription: tool.shortDescription,
    description: tool.description,
    processingNote: tool.processingNote,
  }
}

/** Display text for a tool in the given locale. */
export function localizedTool(tool: Tool, locale: Locale): ToolText {
  if (locale === 'ar') return tool.translations.ar
  return englishText(tool)
}

export function relatedTools(tool: Tool, limit = 3): Tool[] {
  return TOOLS.filter(
    (candidate) =>
      candidate.slug !== tool.slug && candidate.category === tool.category,
  )
    .concat(TOOLS.filter((c) => c.slug !== tool.slug && c.featured))
    .filter((candidate, index, list) => list.findIndex((c) => c.slug === candidate.slug) === index)
    .slice(0, limit)
}
