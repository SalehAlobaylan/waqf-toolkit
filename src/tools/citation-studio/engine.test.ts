import { describe, expect, it } from 'vitest'
import {
  buildProvenanceLine,
  formatWhatsAppCitation,
  STARTER_CITATIONS,
  validateCitation,
} from './engine'

describe('citation-studio engine', () => {
  it('flags missing grader on non-Sahihayn hadith and daif warning', () => {
    const warnings = validateCitation({
      id: 'manual-1',
      kind: 'hadith',
      packVerified: false,
      textAr: 'حديث للتجربة',
      collection: 'سنن أبي داود',
      number: '100',
      numberingSystem: 'darussalam',
      grade: 'daif',
    })
    expect(warnings).toContain('missing-grader')
    expect(warnings).toContain('daif-warning')
  })

  it('preserves full provenance envelope in WhatsApp output', () => {
    const item = STARTER_CITATIONS[0]!
    const out = formatWhatsAppCitation(item, 'ar', 'arab')
    expect(out).toContain('صحيح البخاري')
    expect(out).toContain('١')
    expect(out).toContain('متفق عليه')
    expect(buildProvenanceLine(item, 'en', 'latn')).toContain('#1')
  })
})
