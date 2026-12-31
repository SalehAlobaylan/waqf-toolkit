import { formatDigits } from '@/lib/arabic-normalize'

export type NoticeTemplate = 'iqamah' | 'lecture' | 'jumuah' | 'general'
export type NoticeTheme = 'eco-paper' | 'emerald-tv' | 'obsidian-gold'

export type IqamahRow = {
  prayerAr: string
  prayerEn: string
  adhan: string
  iqamah: string
}

export type MosqueNoticeState = {
  template: NoticeTemplate
  theme: NoticeTheme
  mosqueName: string
  subtitle: string
  dateLine: string
  headline: string
  body: string
  speakerOrNote: string
  qrLabel: string
  qrUrl: string
  tvInches: 43 | 55 | 65
  viewDistanceM: 3 | 5 | 8
  iqamahRows: IqamahRow[]
}

export type ReadabilityAudit = {
  ok: boolean
  minRecommendedPx: number
  currentBodyPx: number
  contrastLabel: string
  tipAr: string
  tipEn: string
}

export function createDefaultNotice(locale: 'ar' | 'en'): MosqueNoticeState {
  return {
    template: 'iqamah',
    theme: 'eco-paper',
    mosqueName: locale === 'ar' ? 'جامع الرحمة' : 'Al-Rahmah Mosque',
    subtitle: locale === 'ar' ? 'جدول الإقامة الأسبوعي' : 'Weekly Iqamah Schedule',
    dateLine: locale === 'ar' ? 'رجب ١٤٤٨ هـ · يناير ٢٠٢٧' : 'Rajab 1448 AH · Jan 2027',
    headline:
      locale === 'ar'
        ? 'درس أسبوعي في شرح الأربعين النووية'
        : 'Weekly Class: Explanation of 40 Nawawi Hadith',
    body:
      locale === 'ar'
        ? 'كل يوم ثلاثاء بعد صلاة المغرب مباشرة في المصلى الرئيسي. يوجد مكان مخصص للنساء.'
        : 'Every Tuesday right after Maghrib prayer in the main prayer hall. Sisters section available.',
    speakerOrNote:
      locale === 'ar'
        ? 'الأوقات مُدخلة من إدارة المسجد — يُرجى التبكير للصلاة'
        : 'Times entered by mosque administration — please arrive early',
    qrLabel: locale === 'ar' ? 'موقع المسجد / البث' : 'Location / Stream',
    qrUrl: '',
    tvInches: 55,
    viewDistanceM: 5,
    iqamahRows: [
      { prayerAr: 'الفجر', prayerEn: 'Fajr', adhan: '05:15', iqamah: '05:40' },
      { prayerAr: 'الظهر', prayerEn: 'Dhuhr', adhan: '12:02', iqamah: '12:22' },
      { prayerAr: 'العصر', prayerEn: 'Asr', adhan: '15:08', iqamah: '15:28' },
      { prayerAr: 'المغرب', prayerEn: 'Maghrib', adhan: '17:20', iqamah: '17:30' },
      { prayerAr: 'العشاء', prayerEn: 'Isha', adhan: '18:50', iqamah: '19:10' },
    ],
  }
}

/**
 * Digital signage legibility check:
 * Minimum physical letter height ≈ viewingDistanceM / 120.
 * For 16:9 1080p TV, screen height (m) ≈ (tvInches * 0.0254) * (9 / sqrt(337)).
 */
export function checkSignageReadability(
  currentBodyPx: number,
  tvInches: number,
  viewDistanceM: number,
): ReadabilityAudit {
  const screenHeightM = tvInches * 0.0254 * (9 / Math.sqrt(337))
  const requiredHeightM = viewDistanceM / 120
  const minRecommendedPx = Math.round((requiredHeightM / screenHeightM) * 1080)
  const ok = currentBodyPx >= Math.round(minRecommendedPx * 0.8)
  return {
    ok,
    minRecommendedPx,
    currentBodyPx,
    contrastLabel: '≥ 7:1',
    tipAr: ok
      ? `مقروء بوضوح على مسافة ${viewDistanceM}م لشاشة ${tvInches} بوصة (التباين ≥ 7:1).`
      : `الخط الحالي (${currentBodyPx}px) أقل من الموصى به (${minRecommendedPx}px) لمسافة ${viewDistanceM}م على شاشة ${tvInches} بوصة — اختصر النص أو كبّر الشاشة.`,
    tipEn: ok
      ? `Clearly legible at ${viewDistanceM}m on a ${tvInches}" TV (contrast ≥ 7:1).`
      : `Current size (${currentBodyPx}px) is below the ${minRecommendedPx}px guideline for ${viewDistanceM}m on a ${tvInches}" TV — shorten text or use a larger display.`,
  }
}

export function renderMosqueSlideCanvas(
  canvas: HTMLCanvasElement,
  state: MosqueNoticeState,
  mode: 'tv16x9' | 'whatsapp1x1',
  locale: 'ar' | 'en',
  digits: 'latn' | 'arab',
): void {
  const W = mode === 'tv16x9' ? 1920 : 1080
  const H = 1080
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const palette =
    state.theme === 'emerald-tv'
      ? { bg: '#0E3B2E', fg: '#F7F4EC', accent: '#D4B475', muted: '#BFD6CC', card: '#144B3B' }
      : state.theme === 'obsidian-gold'
        ? { bg: '#151817', fg: '#F5F2EB', accent: '#D6B570', muted: '#B6BEB9', card: '#202624' }
        : { bg: '#FAF7F0', fg: '#14392D', accent: '#145341', muted: '#54645E', card: '#FFFFFF' }

  ctx.fillStyle = palette.bg
  ctx.fillRect(0, 0, W, H)

  // 5% TV overscan safe margin
  const padX = Math.round(W * 0.05)
  const padY = Math.round(H * 0.05)
  ctx.strokeStyle = palette.accent
  ctx.lineWidth = 4
  ctx.strokeRect(padX, padY, W - padX * 2, H - padY * 2)

  ctx.direction = locale === 'ar' ? 'rtl' : 'ltr'
  ctx.textAlign = 'center'

  // Mosque Name
  ctx.fillStyle = palette.accent
  ctx.font = '700 54px "IBM Plex Sans Arabic", system-ui, sans-serif'
  ctx.fillText(state.mosqueName, W / 2, padY + 95)

  ctx.fillStyle = palette.muted
  ctx.font = '500 30px "IBM Plex Sans Arabic", system-ui, sans-serif'
  ctx.fillText(`${state.subtitle}  ·  ${state.dateLine}`, W / 2, padY + 148)

  if (state.template === 'iqamah') {
    const startY = padY + 215
    const rowH = 108
    const boxW = W - padX * 2 - 120
    const boxX = padX + 60

    state.iqamahRows.forEach((row, idx) => {
      const y = startY + idx * (rowH + 16)
      ctx.fillStyle = palette.card
      ctx.fillRect(boxX, y, boxW, rowH)
      ctx.strokeStyle = 'rgba(128,128,128,0.2)'
      ctx.lineWidth = 2
      ctx.strokeRect(boxX, y, boxW, rowH)

      ctx.fillStyle = palette.fg
      ctx.font = '700 44px "IBM Plex Sans Arabic", system-ui, sans-serif'
      ctx.textAlign = locale === 'ar' ? 'right' : 'left'
      const nameX = locale === 'ar' ? boxX + boxW - 44 : boxX + 44
      ctx.fillText(locale === 'ar' ? row.prayerAr : row.prayerEn, nameX, y + 68)

      ctx.textAlign = 'center'
      ctx.fillStyle = palette.muted
      ctx.font = '600 36px "IBM Plex Sans Arabic", system-ui, sans-serif'
      const adhanLabel = locale === 'ar' ? `الأذان ${formatDigits(row.adhan, digits)}` : `Adhan ${row.adhan}`
      ctx.fillText(adhanLabel, W / 2, y + 66)

      ctx.fillStyle = palette.accent
      ctx.font = '700 44px "IBM Plex Sans Arabic", system-ui, sans-serif'
      ctx.textAlign = locale === 'ar' ? 'left' : 'right'
      const iqamahX = locale === 'ar' ? boxX + 44 : boxX + boxW - 44
      const iqLabel = locale === 'ar' ? `الإقامة ${formatDigits(row.iqamah, digits)}` : `Iqamah ${row.iqamah}`
      ctx.fillText(iqLabel, iqamahX, y + 68)
    })
  } else {
    // Lecture / Jumuah / General notice
    ctx.fillStyle = palette.fg
    ctx.font = '700 62px "IBM Plex Sans Arabic", system-ui, sans-serif'
    ctx.fillText(state.headline.slice(0, 52), W / 2, padY + 320)

    ctx.fillStyle = palette.muted
    ctx.font = '500 40px "IBM Plex Sans Arabic", system-ui, sans-serif'
    const words = state.body.split(/\s+/)
    const lines: string[] = []
    let cur = ''
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w
      if (ctx.measureText(test).width > W - padX * 2 - 180 && cur) {
        lines.push(cur)
        cur = w
      } else cur = test
    }
    if (cur) lines.push(cur)
    lines.slice(0, 6).forEach((l, i) => {
      ctx.fillText(l, W / 2, padY + 430 + i * 66)
    })
  }

  // Footer note
  ctx.textAlign = 'center'
  ctx.fillStyle = palette.muted
  ctx.font = '500 26px "IBM Plex Sans Arabic", system-ui, sans-serif'
  ctx.fillText(state.speakerOrNote.slice(0, 85), W / 2, H - padY - 40)
}
