export type Rational = { num: bigint; den: bigint }

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a
  let y = b < 0n ? -b : b
  while (y !== 0n) {
    const t = x % y
    x = y
    y = t
  }
  return x === 0n ? 1n : x
}

function lcm(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n
  return (a / gcd(a, b)) * b
}

export function rat(num: bigint, den = 1n): Rational {
  if (den === 0n) throw new Error('Division by zero')
  const sign = den < 0n ? -1n : 1n
  const g = gcd(num, den)
  return { num: (num * sign) / g, den: (den * sign) / g }
}

export function addRat(a: Rational, b: Rational): Rational {
  return rat(a.num * b.den + b.num * a.den, a.den * b.den)
}

export function subRat(a: Rational, b: Rational): Rational {
  return rat(a.num * b.den - b.num * a.den, a.den * b.den)
}

export function mulRat(a: Rational, b: Rational): Rational {
  return rat(a.num * b.num, a.den * b.den)
}

export function divRat(a: Rational, b: Rational): Rational {
  return rat(a.num * b.den, a.den * b.num)
}

export type FaraidInput = {
  netEstate: number
  currency: string
  deceasedGender: 'male' | 'female'
  /** Wife count (0..4) when deceased is male; husband (0..1) when deceased is female */
  spouseCount: number
  sons: number
  daughters: number
  father: boolean
  mother: boolean
  paternalGrandfather: boolean
  fullBrothers: number
  fullSisters: number
  grandfatherSchool: 'hanafi' | 'majority'
  /** Non-computable edge flags */
  hasUnbornChild: boolean
  hasMissingHeir: boolean
  hasImpediment: boolean
}

export type HeirShareRow = {
  id: string
  labelAr: string
  labelEn: string
  count: number
  category: 'fard' | 'asabah' | 'fard+asabah' | 'blocked'
  share: Rational
  perPerson: Rational
  amount: number
  perPersonAmount: number
  percent: number
  proofRef: string
  reasonAr: string
  reasonEn: string
}

export type FaraidResult = {
  rows: HeirShareRow[]
  baseDenominator: bigint
  finalDenominator: bigint
  adjustment: 'exact' | 'awl' | 'radd' | 'umariyyatan'
  hasRedFlags: boolean
  notesAr: string[]
  notesEn: string[]
}

export function createDefaultFaraid(): FaraidInput {
  return {
    netEstate: 240000,
    currency: 'SAR',
    deceasedGender: 'male',
    spouseCount: 1,
    sons: 1,
    daughters: 2,
    father: true,
    mother: true,
    paternalGrandfather: false,
    fullBrothers: 0,
    fullSisters: 0,
    grandfatherSchool: 'majority',
    hasUnbornChild: false,
    hasMissingHeir: false,
    hasImpediment: false,
  }
}

export function calculateFaraid(input: FaraidInput): FaraidResult {
  const hasRedFlags = input.hasUnbornChild || input.hasMissingHeir || input.hasImpediment
  const hasChildren = input.sons > 0 || input.daughters > 0
  const hasMaleDescendant = input.sons > 0
  const siblingTotal = input.fullBrothers + input.fullSisters
  const notesAr: string[] = []
  const notesEn: string[] = []

  type DraftRow = {
    id: string
    labelAr: string
    labelEn: string
    count: number
    category: HeirShareRow['category']
    share: Rational
    proofRef: string
    reasonAr: string
    reasonEn: string
    eligibleForRadd: boolean
  }

  const drafts: DraftRow[] = []
  const spousePresent = input.spouseCount > 0

  // 1. Spouse
  let spouseShare = rat(0n)
  if (spousePresent) {
    if (input.deceasedGender === 'female') {
      spouseShare = hasChildren ? rat(1n, 4n) : rat(1n, 2n)
      drafts.push({
        id: 'husband',
        labelAr: 'الزوج',
        labelEn: 'Husband',
        count: 1,
        category: 'fard',
        share: spouseShare,
        proofRef: 'النساء: ١٢ (4:12)',
        reasonAr: hasChildren ? 'الربع لوجود الفرع الوارث' : 'النصف لعدم وجود الفرع الوارث',
        reasonEn: hasChildren ? '1/4 due to surviving children' : '1/2 with no surviving children',
        eligibleForRadd: false,
      })
    } else {
      const wives = Math.min(4, Math.max(1, input.spouseCount))
      spouseShare = hasChildren ? rat(1n, 8n) : rat(1n, 4n)
      drafts.push({
        id: 'wife',
        labelAr: wives > 1 ? `الزوجات (${wives})` : 'الزوجة',
        labelEn: wives > 1 ? `Wives (${wives})` : 'Wife',
        count: wives,
        category: 'fard',
        share: spouseShare,
        proofRef: 'النساء: ١٢ (4:12)',
        reasonAr: hasChildren ? 'الثمن لوجود الفرع الوارث' : 'الربع لعدم وجود الفرع الوارث',
        reasonEn: hasChildren ? '1/8 due to surviving children' : '1/4 with no surviving children',
        eligibleForRadd: false,
      })
    }
  }

  // Check Umariyyatan (Spouse + Mother + Father only, no children, <2 siblings)
  const isUmariyyatan =
    spousePresent &&
    input.father &&
    input.mother &&
    !hasChildren &&
    siblingTotal < 2

  // 2. Mother
  if (input.mother) {
    let mShare: Rational
    let rAr: string
    let rEn: string
    if (isUmariyyatan) {
      mShare = mulRat(subRat(rat(1n), spouseShare), rat(1n, 3n))
      rAr = 'ثُلث الباقي بعد نصيب الزوج/الزوجة (المسألة العمرية)'
      rEn = '1/3 of remainder after spouse (Al-Umariyyatan case)'
      notesAr.push('طُبّقت المسألة العمرية: تأخذ الأم ثلث الباقي بعد فرض أحد الزوجين.')
      notesEn.push('Al-Umariyyatan applied: Mother receives 1/3 of the remainder after the spouse.')
    } else if (hasChildren || siblingTotal >= 2) {
      mShare = rat(1n, 6n)
      rAr =
        !hasChildren && siblingTotal >= 2
          ? 'السدس لحجب النقصان بوجود جمع من الإخوة (حتى لو حُجب الإخوة بالأب)'
          : 'السدس لوجود الفرع الوارث'
      rEn =
        !hasChildren && siblingTotal >= 2
          ? '1/6 (Hajb al-Nuqsan by 2+ siblings, even if blocked by Father)'
          : '1/6 due to surviving children'
    } else {
      mShare = rat(1n, 3n)
      rAr = 'الثلث لعدم وجود الفرع الوارث ولا جمع من الإخوة'
      rEn = '1/3 with no children and fewer than 2 siblings'
    }
    drafts.push({
      id: 'mother',
      labelAr: 'الأم',
      labelEn: 'Mother',
      count: 1,
      category: 'fard',
      share: mShare,
      proofRef: 'النساء: ١١ (4:11)',
      reasonAr: rAr,
      reasonEn: rEn,
      eligibleForRadd: true,
    })
  }

  // 3. Daughters (when no sons -> Fard)
  if (input.daughters > 0 && input.sons === 0) {
    const dShare = input.daughters === 1 ? rat(1n, 2n) : rat(2n, 3n)
    drafts.push({
      id: 'daughters',
      labelAr: input.daughters === 1 ? 'البنت' : `البنات (${input.daughters})`,
      labelEn: input.daughters === 1 ? 'Daughter' : `Daughters (${input.daughters})`,
      count: input.daughters,
      category: 'fard',
      share: dShare,
      proofRef: 'النساء: ١١ (4:11)',
      reasonAr: input.daughters === 1 ? 'النصف لانفرادها وعدم المعصّب' : 'الثلثان لتعدّدهن وعدم المعصّب',
      reasonEn: input.daughters === 1 ? '1/2 as sole daughter without sons' : '2/3 shared equally without sons',
      eligibleForRadd: true,
    })
  }

  // 4. Father (Fard 1/6 if children exist; Asabah otherwise or Fard+Asabah if daughters only)
  if (input.father) {
    if (hasMaleDescendant) {
      drafts.push({
        id: 'father',
        labelAr: 'الأب',
        labelEn: 'Father',
        count: 1,
        category: 'fard',
        share: rat(1n, 6n),
        proofRef: 'النساء: ١١ (4:11)',
        reasonAr: 'السدس فرضاً لوجود الابن',
        reasonEn: '1/6 fixed share due to surviving son',
        eligibleForRadd: false,
      })
    } else if (input.daughters > 0) {
      drafts.push({
        id: 'father',
        labelAr: 'الأب',
        labelEn: 'Father',
        count: 1,
        category: 'fard+asabah',
        share: rat(1n, 6n),
        proofRef: 'النساء: ١١ (4:11)',
        reasonAr: 'السدس فرضاً + الباقي تعصيباً لوجود البنت دون الابن',
        reasonEn: '1/6 fixed + residuary (Asabah) with daughters only',
        eligibleForRadd: false,
      })
    } else {
      drafts.push({
        id: 'father',
        labelAr: 'الأب',
        labelEn: 'Father',
        count: 1,
        category: 'asabah',
        share: rat(0n),
        proofRef: 'النساء: ١١ (4:11)',
        reasonAr: 'الباقي تعصيباً لعدم وجود الفرع الوارث',
        reasonEn: 'Residuary (Asabah) with no surviving children',
        eligibleForRadd: false,
      })
    }
  }

  // 5. Paternal Grandfather (blocked by Father)
  if (input.paternalGrandfather) {
    if (input.father) {
      drafts.push({
        id: 'grandfather',
        labelAr: 'الجد (أب الأب)',
        labelEn: 'Paternal Grandfather',
        count: 1,
        category: 'blocked',
        share: rat(0n),
        proofRef: 'إجماع (حجب حرمان)',
        reasonAr: 'محجوب حجب حرمان بالأب',
        reasonEn: 'Blocked (Hajb) by surviving Father',
        eligibleForRadd: false,
      })
    } else if (hasMaleDescendant) {
      drafts.push({
        id: 'grandfather',
        labelAr: 'الجد (أب الأب)',
        labelEn: 'Paternal Grandfather',
        count: 1,
        category: 'fard',
        share: rat(1n, 6n),
        proofRef: 'قياس على الأب',
        reasonAr: 'السدس فرضاً لوجود الابن وعدم الأب',
        reasonEn: '1/6 fixed share with son and no Father',
        eligibleForRadd: false,
      })
    } else {
      drafts.push({
        id: 'grandfather',
        labelAr: 'الجد (أب الأب)',
        labelEn: 'Paternal Grandfather',
        count: 1,
        category: input.daughters > 0 ? 'fard+asabah' : 'asabah',
        share: input.daughters > 0 ? rat(1n, 6n) : rat(0n),
        proofRef: input.grandfatherSchool === 'hanafi' ? 'مذهب الحنفية' : 'مذهب الجمهور',
        reasonAr:
          siblingTotal > 0 && input.grandfatherSchool === 'majority'
            ? 'يقاسم الإخوة أو يأخذ الأحظ له (خلاف معتبر بين الحنفية والجمهور)'
            : 'يقوم مقام الأب عند عدمه',
        reasonEn:
          siblingTotal > 0 && input.grandfatherSchool === 'majority'
            ? 'Shares with siblings (Majority school vs. Hanafi blocking)'
            : 'Takes Father position in his absence',
        eligibleForRadd: false,
      })
    }
  }

  // 6. Full siblings (blocked by Son or Father, or Grandfather in Hanafi)
  const siblingsBlockedBy = hasMaleDescendant
    ? { ar: 'الابن', en: 'Son' }
    : input.father
      ? { ar: 'الأب', en: 'Father' }
      : input.paternalGrandfather && input.grandfatherSchool === 'hanafi'
        ? { ar: 'الجد (على مذهب الحنفية)', en: 'Grandfather (Hanafi school)' }
        : null

  if (siblingTotal > 0) {
    if (siblingsBlockedBy) {
      if (input.fullBrothers > 0) {
        drafts.push({
          id: 'brothers',
          labelAr: `الإخوة الأشقاء (${input.fullBrothers})`,
          labelEn: `Full Brothers (${input.fullBrothers})`,
          count: input.fullBrothers,
          category: 'blocked',
          share: rat(0n),
          proofRef: 'حجب حرمان',
          reasonAr: `محجوبون بوجود ${siblingsBlockedBy.ar}`,
          reasonEn: `Blocked by ${siblingsBlockedBy.en}`,
          eligibleForRadd: false,
        })
      }
      if (input.fullSisters > 0) {
        drafts.push({
          id: 'sisters',
          labelAr: `الأخوات الشقيقات (${input.fullSisters})`,
          labelEn: `Full Sisters (${input.fullSisters})`,
          count: input.fullSisters,
          category: 'blocked',
          share: rat(0n),
          proofRef: 'حجب حرمان',
          reasonAr: `محجوبات بوجود ${siblingsBlockedBy.ar}`,
          reasonEn: `Blocked by ${siblingsBlockedBy.en}`,
          eligibleForRadd: false,
        })
      }
    } else if (input.fullBrothers === 0 && input.fullSisters > 0 && !hasChildren) {
      const sisShare = input.fullSisters === 1 ? rat(1n, 2n) : rat(2n, 3n)
      drafts.push({
        id: 'sisters',
        labelAr: input.fullSisters === 1 ? 'الأخت الشقيقة' : `الأخوات الشقيقات (${input.fullSisters})`,
        labelEn: input.fullSisters === 1 ? 'Full Sister' : `Full Sisters (${input.fullSisters})`,
        count: input.fullSisters,
        category: 'fard',
        share: sisShare,
        proofRef: 'النساء: ١٧٦ (4:176)',
        reasonAr: input.fullSisters === 1 ? 'النصف في الكلالة' : 'الثلثان في الكلالة',
        reasonEn: input.fullSisters === 1 ? '1/2 in Kalalah' : '2/3 in Kalalah',
        eligibleForRadd: true,
      })
    } else {
      // Asabah siblings (either with brothers, or sisters asabah ma'a al-ghayr with daughters)
      if (input.fullBrothers > 0) {
        drafts.push({
          id: 'brothers',
          labelAr: `الإخوة الأشقاء (${input.fullBrothers})`,
          labelEn: `Full Brothers (${input.fullBrothers})`,
          count: input.fullBrothers,
          category: 'asabah',
          share: rat(0n),
          proofRef: 'النساء: ١٧٦ (4:176)',
          reasonAr: 'عصبة بالباقي (للذكر مثل حظ الأنثيين إن وجدت أخوات)',
          reasonEn: 'Residuary (Asabah) — 2:1 ratio with full sisters',
          eligibleForRadd: false,
        })
      }
      if (input.fullSisters > 0) {
        drafts.push({
          id: 'sisters',
          labelAr: `الأخوات الشقيقات (${input.fullSisters})`,
          labelEn: `Full Sisters (${input.fullSisters})`,
          count: input.fullSisters,
          category: 'asabah',
          share: rat(0n),
          proofRef: 'النساء: ١٧٦ (4:176)',
          reasonAr:
            input.fullBrothers > 0
              ? 'عصبة بالغير مع الإخوة الأشقاء'
              : 'عصبة مع الغير لوجود البنات',
          reasonEn:
            input.fullBrothers > 0
              ? 'Residuary with Full Brothers'
              : 'Residuary alongside Daughters',
          eligibleForRadd: false,
        })
      }
    }
  }

  // 7. Sons & Daughters together (Asabah)
  if (input.sons > 0) {
    drafts.push({
      id: 'sons',
      labelAr: input.sons === 1 ? 'الابن' : `الأبناء (${input.sons})`,
      labelEn: input.sons === 1 ? 'Son' : `Sons (${input.sons})`,
      count: input.sons,
      category: 'asabah',
      share: rat(0n),
      proofRef: 'النساء: ١١ (4:11)',
      reasonAr: 'عصبة بالباقي — للذكر مثل حظ الأنثيين',
      reasonEn: 'Residuary (Asabah) — 2:1 ratio with daughters',
      eligibleForRadd: false,
    })
    if (input.daughters > 0) {
      drafts.push({
        id: 'daughters',
        labelAr: input.daughters === 1 ? 'البنت' : `البنات (${input.daughters})`,
        labelEn: input.daughters === 1 ? 'Daughter' : `Daughters (${input.daughters})`,
        count: input.daughters,
        category: 'asabah',
        share: rat(0n),
        proofRef: 'النساء: ١١ (4:11)',
        reasonAr: 'عصبة بالغير مع الابن — للذكر مثل حظ الأنثيين',
        reasonEn: 'Residuary with Son — 2:1 ratio',
        eligibleForRadd: false,
      })
    }
  }

  // Compute Base Denominator (أصل المسألة) from fixed shares
  const fixedRows = drafts.filter((d) => d.share.num > 0n)
  let baseDenominator = 1n
  for (const r of fixedRows) {
    baseDenominator = lcm(baseDenominator, r.share.den)
  }

  const fixedSum = fixedRows.reduce((acc, r) => addRat(acc, r.share), rat(0n))
  let adjustment: FaraidResult['adjustment'] = isUmariyyatan ? 'umariyyatan' : 'exact'
  let finalDenominator = baseDenominator

  // Case A: AWL (fixed shares > 1)
  if (fixedSum.num > fixedSum.den) {
    adjustment = 'awl'
    finalDenominator = (fixedSum.num * baseDenominator) / fixedSum.den
    for (const r of fixedRows) {
      r.share = divRat(r.share, fixedSum)
    }
    notesAr.push(
      `حدث عول في المسألة: ارتفع أصل المسألة من ${baseDenominator} إلى ${finalDenominator} فنقصت الأنصبة بالتناسب.`,
    )
    notesEn.push(
      `Awl (proportional reduction) applied: denominator scaled from ${baseDenominator} to ${finalDenominator}.`,
    )
  } else {
    // Remaining residuary share
    const remainder = subRat(rat(1n), fixedSum)
    if (remainder.num > 0n) {
      // Priority 1: Sons (+ daughters)
      if (input.sons > 0) {
        const units = BigInt(input.sons * 2 + input.daughters)
        const sonsRow = drafts.find((d) => d.id === 'sons')
        const daughtersRow = drafts.find((d) => d.id === 'daughters')
        if (sonsRow) sonsRow.share = mulRat(remainder, rat(BigInt(input.sons * 2), units))
        if (daughtersRow) daughtersRow.share = mulRat(remainder, rat(BigInt(input.daughters), units))
      } else {
        // Priority 2: Father
        const fatherRow = drafts.find((d) => d.id === 'father' && d.category !== 'blocked')
        const gfRow = drafts.find((d) => d.id === 'grandfather' && d.category !== 'blocked')
        const broRow = drafts.find((d) => d.id === 'brothers' && d.category === 'asabah')
        const sisRow = drafts.find((d) => d.id === 'sisters' && d.category === 'asabah')

        if (fatherRow) {
          fatherRow.share = addRat(fatherRow.share, remainder)
        } else if (gfRow && (!broRow && !sisRow)) {
          gfRow.share = addRat(gfRow.share, remainder)
        } else if (gfRow && (broRow || sisRow) && input.grandfatherSchool === 'majority') {
          // Majority: Grandfather shares with siblings (simplified 1/3 of remainder vs muqasamah, picking better for grandfather)
          const gfUnits = 2n
          const broUnits = BigInt((broRow?.count ?? 0) * 2)
          const sisUnits = BigInt(sisRow?.count ?? 0)
          const totalU = gfUnits + broUnits + sisUnits
          const muqasamah = rat(gfUnits, totalU)
          const third = rat(1n, 3n)
          const gfRatio = muqasamah.num * third.den >= third.num * muqasamah.den ? muqasamah : third
          const gfTake = mulRat(remainder, gfRatio)
          gfRow.share = addRat(gfRow.share, gfTake)
          const sibRem = subRat(remainder, gfTake)
          const sibU = broUnits + sisUnits
          if (sibU > 0n) {
            if (broRow) broRow.share = mulRat(sibRem, rat(broUnits, sibU))
            if (sisRow) sisRow.share = mulRat(sibRem, rat(sisUnits, sibU))
          }
          notesAr.push('مذهب الجمهور (جد مع إخوة): أُعطي الجد الأحظ من المقاسمة أو ثلث الباقي.')
          notesEn.push('Majority school (Grandfather + siblings): Grandfather receives the better of sharing or 1/3 of remainder.')
        } else if (broRow || sisRow) {
          const broU = BigInt((broRow?.count ?? 0) * 2)
          const sisU = BigInt(sisRow?.count ?? 0)
          const totalU = broU + sisU
          if (broRow) broRow.share = mulRat(remainder, rat(broU, totalU))
          if (sisRow) sisRow.share = mulRat(remainder, rat(sisU, totalU))
        } else {
          // RADD to eligible non-spouse Quranic heirs
          const raddHeirs = drafts.filter((d) => d.eligibleForRadd && d.share.num > 0n)
          if (raddHeirs.length > 0) {
            adjustment = 'radd'
            const raddSum = raddHeirs.reduce((acc, r) => addRat(acc, r.share), rat(0n))
            for (const r of raddHeirs) {
              const bonus = mulRat(remainder, divRat(r.share, raddSum))
              r.share = addRat(r.share, bonus)
            }
            notesAr.push('حدث ردّ في المسألة: أُعيد الفائض على أصحاب الفروض (غير الزوجين) بنسبة فروضهم.')
            notesEn.push('Radd (proportional return) applied: surplus returned to non-spouse Quranic heirs.')
          }
        }
      }
    }
  }

  const estate = Math.max(0, input.netEstate)
  const rows: HeirShareRow[] = drafts.map((d) => {
    const perPerson = d.count > 0 ? divRat(d.share, rat(BigInt(d.count))) : rat(0n)
    const ratio = Number(d.share.num) / Number(d.share.den)
    const amount = Math.round(estate * ratio * 100) / 100
    const perPersonAmount = d.count > 0 ? Math.round((amount / d.count) * 100) / 100 : 0
    return {
      id: d.id,
      labelAr: d.labelAr,
      labelEn: d.labelEn,
      count: d.count,
      category: d.category,
      share: d.share,
      perPerson,
      amount,
      perPersonAmount,
      percent: Math.round(ratio * 10000) / 100,
      proofRef: d.proofRef,
      reasonAr: d.reasonAr,
      reasonEn: d.reasonEn,
    }
  })

  return {
    rows,
    baseDenominator,
    finalDenominator,
    adjustment,
    hasRedFlags,
    notesAr,
    notesEn,
  }
}

export function formatFraction(r: Rational): string {
  if (r.num === 0n) return '0'
  if (r.den === 1n) return `${r.num}`
  return `${r.num}/${r.den}`
}
