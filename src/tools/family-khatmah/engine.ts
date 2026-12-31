import { formatDigits } from '@/lib/arabic-normalize'

export type JuzStatus = 'available' | 'reading' | 'done'

export type JuzSlot = {
  juz: number
  status: JuzStatus
  reader: string
  /** ISO date YYYY-MM-DD when claimed */
  claimedAt?: string
}

export type FamilyKhatmahState = {
  title: string
  dedication: string
  deadline: string
  staleDays: number
  slots: JuzSlot[]
}

export const JUZ_NAMES_AR: readonly string[] = [
  'الم',
  'سيقول',
  'تلك الرسل',
  'لن تنالوا',
  'والمحصنات',
  'لا يحب الله',
  'وإذا سمعوا',
  'ولو أننا',
  'قال الملأ',
  'واعلموا',
  'يعتذرون',
  'وما من دابة',
  'وما أبرئ',
  'ربما',
  'سبحان الذي',
  'قال ألم',
  'اقترب للناس',
  'قد أفلح',
  'وقال الذين',
  'أمن خلق',
  'اتل ما أوحي',
  'ومن يقنت',
  'وما لي',
  'فمن أظلم',
  'إليه يرد',
  'حم',
  'قال فما خطبكم',
  'قد سمع الله',
  'تبارك الذي',
  'عمّ',
]

export function createInitialKhatmah(
  title = 'ختمة العائلة',
  dedication = 'نسأل الله القبول والبركة',
): FamilyKhatmahState {
  return {
    title,
    dedication,
    deadline: '',
    staleDays: 3,
    slots: Array.from({ length: 30 }, (_, i) => ({
      juz: i + 1,
      status: 'available',
      reader: '',
    })),
  }
}

export function isSlotStale(slot: JuzSlot, staleDays: number, todayIso: string): boolean {
  if (slot.status !== 'reading' || !slot.claimedAt || staleDays <= 0) return false
  const claimedMs = Date.parse(`${slot.claimedAt}T00:00:00Z`)
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`)
  if (Number.isNaN(claimedMs) || Number.isNaN(todayMs)) return false
  const diffDays = Math.floor((todayMs - claimedMs) / 86_400_000)
  return diffDays >= staleDays
}

export function summarizeKhatmah(state: FamilyKhatmahState, todayIso: string) {
  let done = 0
  let reading = 0
  let available = 0
  let stale = 0
  for (const s of state.slots) {
    if (s.status === 'done') done += 1
    else if (s.status === 'reading') {
      reading += 1
      if (isSlotStale(s, state.staleDays, todayIso)) stale += 1
    } else {
      available += 1
    }
  }
  return {
    done,
    reading,
    available,
    stale,
    percent: Math.round((done / 30) * 100),
  }
}

export function formatWhatsAppList(
  state: FamilyKhatmahState,
  locale: 'ar' | 'en',
  digits: 'latn' | 'arab',
  onlyRemaining = false,
): string {
  const header = [
    `📖 *${state.title.trim() || (locale === 'ar' ? 'ختمة العائلة' : 'Family Khatmah')}*`,
    state.dedication.trim() ? `_${state.dedication.trim()}_` : '',
    state.deadline ? `${locale === 'ar' ? 'الموعد المستهدف' : 'Target date'}: ${state.deadline}` : '',
  ].filter(Boolean)

  const rows = state.slots
    .filter((s) => (!onlyRemaining ? true : s.status === 'available'))
    .map((s) => {
      const icon = s.status === 'done' ? '✅' : s.status === 'reading' ? '📖' : '⬜'
      const num = formatDigits(s.juz, digits)
      const name = JUZ_NAMES_AR[s.juz - 1] ?? ''
      const who = s.reader.trim()
      if (locale === 'ar') {
        return `${icon} الجزء ${num} (${name})${who ? ` — ${who}` : ''}`
      }
      return `${icon} Juz ${s.juz} (${name})${who ? ` — ${who}` : ''}`
    })

  if (onlyRemaining && rows.length === 0) {
    return `${header.join('\n')}\n\n${locale === 'ar' ? 'تم توزيع جميع الأجزاء ولله الحمد 🌿' : 'All 30 Juz have been claimed!'}`
  }

  return `${header.join('\n')}\n\n${rows.join('\n')}`
}

/** Draws a crisp 1080×1080 30-tile visual status PNG card directly on Canvas 2D. */
export function renderKhatmahStatusCanvas(
  canvas: HTMLCanvasElement,
  state: FamilyKhatmahState,
  locale: 'ar' | 'en',
  digits: 'latn' | 'arab',
): void {
  const W = 1080
  const H = 1080
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Background
  ctx.fillStyle = '#F7F4EC'
  ctx.fillRect(0, 0, W, H)

  // Subtle frame
  ctx.strokeStyle = 'rgba(20, 83, 65, 0.18)'
  ctx.lineWidth = 3
  ctx.strokeRect(36, 36, W - 72, H - 72)

  // Title
  ctx.direction = locale === 'ar' ? 'rtl' : 'ltr'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#145341'
  ctx.font = '700 44px "IBM Plex Sans Arabic", system-ui, sans-serif'
  ctx.fillText(state.title || (locale === 'ar' ? 'ختمة العائلة' : 'Family Khatmah'), W / 2, 112)

  if (state.dedication) {
    ctx.fillStyle = '#52605A'
    ctx.font = '400 24px "IBM Plex Sans Arabic", system-ui, sans-serif'
    ctx.fillText(state.dedication.slice(0, 65), W / 2, 156)
  }

  // Progress bar
  const todayIso = new Date().toISOString().slice(0, 10)
  const stats = summarizeKhatmah(state, todayIso)
  const barX = 90
  const barY = 188
  const barW = W - 180
  const barH = 14
  ctx.fillStyle = '#E5E0D5'
  ctx.fillRect(barX, barY, barW, barH)
  ctx.fillStyle = '#1B6B53'
  ctx.fillRect(barX, barY, Math.round((barW * stats.done) / 30), barH)

  ctx.fillStyle = '#1E2924'
  ctx.font = '600 22px "IBM Plex Sans Arabic", system-ui, sans-serif'
  const summaryText =
    locale === 'ar'
      ? `اكتمل ${formatDigits(stats.done, digits)} · قيد القراءة ${formatDigits(stats.reading, digits)} · متاح ${formatDigits(stats.available, digits)}`
      : `Done ${stats.done} · Reading ${stats.reading} · Available ${stats.available}`
  ctx.fillText(summaryText, W / 2, 238)

  // 5 columns × 6 rows = 30 Juz tiles
  const cols = 5
  const padX = 72
  const startY = 272
  const gap = 16
  const tileW = Math.floor((W - padX * 2 - gap * (cols - 1)) / cols)
  const tileH = 114

  for (let i = 0; i < 30; i += 1) {
    const slot = state.slots[i]!
    const r = Math.floor(i / cols)
    const c = locale === 'ar' ? cols - 1 - (i % cols) : i % cols
    const x = padX + c * (tileW + gap)
    const y = startY + r * (tileH + gap)

    if (slot.status === 'done') {
      ctx.fillStyle = '#145341'
    } else if (slot.status === 'reading') {
      ctx.fillStyle = '#EFE3CE'
    } else {
      ctx.fillStyle = '#FFFFFF'
    }
    ctx.fillRect(x, y, tileW, tileH)
    ctx.strokeStyle =
      slot.status === 'done'
        ? '#145341'
        : slot.status === 'reading'
          ? '#B8894B'
          : '#DDD7CA'
    ctx.lineWidth = 2
    ctx.strokeRect(x, y, tileW, tileH)

    ctx.textAlign = 'center'
    ctx.fillStyle = slot.status === 'done' ? '#F7F4EC' : '#145341'
    ctx.font = '700 28px "IBM Plex Sans Arabic", system-ui, sans-serif'
    ctx.fillText(formatDigits(slot.juz, digits), x + tileW / 2, y + 42)

    ctx.fillStyle = slot.status === 'done' ? 'rgba(247,244,236,0.82)' : '#66716C'
    ctx.font = '400 17px "IBM Plex Sans Arabic", system-ui, sans-serif'
    ctx.fillText(JUZ_NAMES_AR[i] ?? '', x + tileW / 2, y + 68)

    if (slot.reader.trim()) {
      ctx.fillStyle = slot.status === 'done' ? '#D6ECE2' : '#2C3531'
      ctx.font = '600 17px "IBM Plex Sans Arabic", system-ui, sans-serif'
      ctx.fillText(slot.reader.trim().slice(0, 14), x + tileW / 2, y + 96)
    }
  }

  ctx.fillStyle = '#75807A'
  ctx.font = '400 18px "IBM Plex Sans Arabic", system-ui, sans-serif'
  ctx.fillText(
    locale === 'ar' ? 'صندوق أدوات وقف — منسّق الختمة العائلية (محلي بدون خادم)' : 'Waqf Toolkit — Family Khatmah Sheet (Local, zero-server)',
    W / 2,
    H - 54,
  )
}
