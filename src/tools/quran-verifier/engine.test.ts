import { describe, expect, it } from 'vitest'
import {
  applyVerifiedReplacements,
  buildSurahIndex,
  detectVersesInDraft,
  formatVerseCitation,
  summarizeAudit,
} from './engine'
import type { SurahText } from '@/tools/card-studio/data/quran'

const MOCK_SURAH_94: SurahText = {
  surah: 94,
  basmala: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ',
  ayat: [
    'أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ',
    'وَوَضَعْنَا عَنكَ وِزْرَكَ',
    'ٱلَّذِىٓ أَنقَضَ ظَهْرَكَ',
    'وَرَفَعْنَا لَكَ ذِكْرَكَ',
    'فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا',
    'إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا',
    'فَإِذَا فَرَغْتَ فَٱنصَبْ',
    'وَإِلَىٰ رَبِّكَ فَٱرْغَب',
  ],
}

describe('quran-verifier engine', () => {
  const index = buildSurahIndex([MOCK_SURAH_94])

  it('detects unvoweled Imla’ei Quran quote and maps to canonical Uthmani verbatim', () => {
    const draft = 'تذكر قوله تعالى: فان مع العسر يسرا ان مع العسر يسرا'
    const matches = detectVersesInDraft(draft, index)
    expect(matches).toHaveLength(1)
    expect(matches[0]!.surah).toBe(94)
    expect(matches[0]!.ayahStart).toBe(5)
    expect(matches[0]!.ayahEnd).toBe(6)
    expect(matches[0]!.canonicalUthmani).toContain('فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا')
    expect(matches[0]!.confidence).toBe('fixable')
  })

  it('formats WhatsApp and Markdown citations cleanly with Arabic-Indic digits', () => {
    const draft = 'قال تعالى: فان مع العسر يسرا'
    const matches = detectVersesInDraft(draft, index)
    expect(matches).toHaveLength(1)
    const wa = formatVerseCitation(matches[0]!, 'whatsapp', 'arab', 'ar')
    expect(wa).toContain('﴿فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا﴾')
    expect(wa).toContain('[سورة الشرح: ٥]')

    const replaced = applyVerifiedReplacements(
      draft,
      matches,
      new Set([matches[0]!.id]),
      'whatsapp',
      'latn',
      'ar',
    )
    expect(replaced).toContain('[سورة الشرح: 5]')
    expect(summarizeAudit(matches).totalMatches).toBe(1)
  })
})
