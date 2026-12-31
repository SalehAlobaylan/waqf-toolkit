import { describe, expect, it } from 'vitest'
import {
  createInitialKhatmah,
  formatWhatsAppList,
  isSlotStale,
  summarizeKhatmah,
} from './engine'

describe('family-khatmah engine', () => {
  it('tracks done, reading, available, and stale claims accurately', () => {
    const state = createInitialKhatmah('ختمة رمضان', 'عن الوالد رحمه الله')
    state.slots[0] = { juz: 1, status: 'done', reader: 'صالح' }
    state.slots[1] = { juz: 2, status: 'reading', reader: 'أحمد', claimedAt: '2026-12-25' }
    const stats = summarizeKhatmah(state, '2026-12-31')
    expect(stats.done).toBe(1)
    expect(stats.reading).toBe(1)
    expect(stats.available).toBe(28)
    expect(stats.stale).toBe(1)
    expect(isSlotStale(state.slots[1]!, 3, '2026-12-31')).toBe(true)
  })

  it('formats full and remaining-only WhatsApp lists', () => {
    const state = createInitialKhatmah('ختمة العائلة', '')
    state.slots[0] = { juz: 1, status: 'done', reader: 'صالح' }
    const full = formatWhatsAppList(state, 'ar', 'arab', false)
    expect(full).toContain('✅ الجزء ١ (الم) — صالح')
    const rem = formatWhatsAppList(state, 'ar', 'latn', true)
    expect(rem).not.toContain('الجزء 1 (الم)')
    expect(rem).toContain('⬜ الجزء 2 (سيقول)')
  })
})
