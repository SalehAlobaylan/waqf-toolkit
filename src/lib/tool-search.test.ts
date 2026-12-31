import { describe, expect, it } from 'vitest'
import { TOOLS } from '@/data/tools'
import { filterNavTools, normalizeSearchText } from './tool-search'

const ACTIVE = TOOLS.filter((tool) => tool.status !== 'archived')

describe('tool-search', () => {
  it('returns all tools for an empty or whitespace query', () => {
    expect(filterNavTools(ACTIVE, '')).toHaveLength(ACTIVE.length)
    expect(filterNavTools(ACTIVE, '   ')).toHaveLength(ACTIVE.length)
  })

  it('normalizes Arabic alef, teh marbuta, and diacritics', () => {
    expect(normalizeSearchText('أَذْكَارُ الصَّبَاحِ')).toBe('اذكار الصباح')
    expect(normalizeSearchText('صلاة')).toBe('صلاه')

    const adhkar = filterNavTools(ACTIVE, 'اذكار')
    expect(adhkar.map((t) => t.slug)).toContain('adhkar-companion')

    const prayer = filterNavTools(ACTIVE, 'صلاه')
    expect(prayer.map((t) => t.slug)).toContain('prayer-times-widget')
  })

  it('supports cross-language and everyday keyword queries', () => {
    expect(filterNavTools(ACTIVE, 'fajr').map((t) => t.slug)).toEqual([
      'prayer-times-widget',
    ])
    expect(filterNavTools(ACTIVE, 'قبلة').map((t) => t.slug)).toEqual([
      'qibla-finder',
    ])
    expect(filterNavTools(ACTIVE, 'ذهب').map((t) => t.slug)).toEqual([
      'zakat-calculator',
    ])
    expect(filterNavTools(ACTIVE, 'umm al qura').map((t) => t.slug)).toEqual([
      'hijri-converter',
    ])
  })

  it('returns empty when no tool matches', () => {
    expect(filterNavTools(ACTIVE, 'xyznonexistent')).toEqual([])
  })
})
