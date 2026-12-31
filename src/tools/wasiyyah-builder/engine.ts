export type BequestKind = 'percentage' | 'fixed'

export type BequestItem = {
  id: string
  beneficiary: string
  isQuranicHeir: boolean
  kind: BequestKind
  /** Percentage of net estate (0..100) when kind === 'percentage', or currency amount when 'fixed' */
  value: number
  purpose: string
}

export type DebtItem = {
  id: string
  creditor: string
  amount: number
  category: 'debt' | 'mahr' | 'zakat' | 'amanah'
  note: string
}

export type DigitalAssetItem = {
  id: string
  label: string
  custodianHint: string
  instruction: string
}

export type WasiyyahState = {
  testatorName: string
  city: string
  currency: string
  estimatedGrossEstate: number
  estimatedFuneralCost: number
  executorName: string
  witness1: string
  witness2: string
  debts: DebtItem[]
  bequests: BequestItem[]
  digitalAssets: DigitalAssetItem[]
  personalMessage: string
}

export type WasiyyahAudit = {
  grossEstate: number
  totalDebts: number
  netEstate: number
  maxThirdAmount: number
  bequestTotalAtCurrent: number
  bequestPctAtCurrent: number
  exceedsThirdNow: boolean
  /** Stress test: what if estate shrinks by 50%? */
  netEstateAtMinus50: number
  bequestPctAtMinus50: number
  exceedsThirdAtMinus50: boolean
  heirConflicts: BequestItem[]
}

export function createDefaultWasiyyah(locale: 'ar' | 'en'): WasiyyahState {
  if (locale === 'en') {
    return {
      testatorName: '',
      city: 'Riyadh',
      currency: 'SAR',
      estimatedGrossEstate: 300000,
      estimatedFuneralCost: 5000,
      executorName: '',
      witness1: '',
      witness2: '',
      debts: [
        {
          id: 'd1',
          creditor: 'Unpaid Zakat / Personal debt',
          amount: 10000,
          category: 'zakat',
          note: 'Settle before estate distribution',
        },
      ],
      bequests: [
        {
          id: 'b1',
          beneficiary: 'Local Waqf / Water Charity',
          isQuranicHeir: false,
          kind: 'percentage',
          value: 10,
          purpose: 'Ongoing charity (Sadaqah Jariyah)',
        },
      ],
      digitalAssets: [
        {
          id: 'a1',
          label: 'Password manager / Recovery sheet',
          custodianHint: 'Sealed envelope in home safe',
          instruction: 'Close accounts and settle cloud subscriptions',
        },
      ],
      personalMessage: 'I advise my family to hold fast to prayer, unity, and settling all trusts promptly.',
    }
  }
  return {
    testatorName: '',
    city: 'الرياض',
    currency: 'ر.س',
    estimatedGrossEstate: 300000,
    estimatedFuneralCost: 5000,
    executorName: '',
    witness1: '',
    witness2: '',
    debts: [
      {
        id: 'd1',
        creditor: 'زكاة مستحقة أو دين شخصي',
        amount: 10000,
        category: 'zakat',
        note: 'تُسدَّد أولاً قبل قسمة التركة',
      },
    ],
    bequests: [
      {
        id: 'b1',
        beneficiary: 'وقف خيري / سقيا ماء',
        isQuranicHeir: false,
        kind: 'percentage',
        value: 10,
        purpose: 'صدقة جارية',
      },
    ],
    digitalAssets: [
      {
        id: 'a1',
        label: 'مفاتيح الحسابات الرقمية والأمانات',
        custodianHint: 'ظرف مغلق في الخزنة المنزلية',
        instruction: 'إغلاق الاشتراكات وحفظ الوثائق العائلية',
      },
    ],
    personalMessage: 'أوصي أهلي بتقوى الله، وصلة الرحم، والمبادرة بسداد الديون ورد الأمانات.',
  }
}

export function auditWasiyyah(state: WasiyyahState): WasiyyahAudit {
  const grossEstate = Math.max(0, state.estimatedGrossEstate)
  const funeral = Math.max(0, state.estimatedFuneralCost)
  const totalDebts = state.debts.reduce((sum, d) => sum + Math.max(0, d.amount), 0)
  const netEstate = Math.max(0, grossEstate - funeral - totalDebts)
  const maxThirdAmount = netEstate / 3

  const calcTotal = (net: number) =>
    state.bequests.reduce((sum, b) => {
      if (b.kind === 'percentage') return sum + (Math.max(0, b.value) / 100) * net
      return sum + Math.max(0, b.value)
    }, 0)

  const bequestTotalAtCurrent = calcTotal(netEstate)
  const bequestPctAtCurrent = netEstate > 0 ? (bequestTotalAtCurrent / netEstate) * 100 : 0
  const exceedsThirdNow = bequestPctAtCurrent > 33.3334

  const netEstateAtMinus50 = netEstate * 0.5
  const bequestAtMinus50 = calcTotal(netEstateAtMinus50)
  const bequestPctAtMinus50 =
    netEstateAtMinus50 > 0 ? (bequestAtMinus50 / netEstateAtMinus50) * 100 : 0
  const exceedsThirdAtMinus50 = bequestPctAtMinus50 > 33.3334

  const heirConflicts = state.bequests.filter((b) => b.isQuranicHeir)

  return {
    grossEstate,
    totalDebts,
    netEstate,
    maxThirdAmount,
    bequestTotalAtCurrent,
    bequestPctAtCurrent,
    exceedsThirdNow,
    netEstateAtMinus50,
    bequestPctAtMinus50,
    exceedsThirdAtMinus50,
    heirConflicts,
  }
}

/** Optional Web Crypto AES-GCM local encryption for zero-server backup */
export async function encryptWasiyyahPayload(
  state: WasiyyahState,
  passphrase: string,
): Promise<string> {
  const enc = new TextEncoder()
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  )
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(JSON.stringify(state)),
  )
  const toB64 = (buf: Uint8Array) => btoa(String.fromCharCode(...buf))
  return JSON.stringify(
    {
      format: 'waqf-wasiyyah-aes-gcm-v1',
      salt: toB64(salt),
      iv: toB64(iv),
      data: toB64(new Uint8Array(cipher)),
    },
    null,
    2,
  )
}

export async function decryptWasiyyahPayload(
  jsonText: string,
  passphrase: string,
): Promise<WasiyyahState> {
  const parsed = JSON.parse(jsonText) as {
    format?: string
    salt: string
    iv: string
    data: string
  }
  if (parsed.format !== 'waqf-wasiyyah-aes-gcm-v1') {
    throw new Error('Unsupported encrypted file format')
  }
  const fromB64 = (b64: string) =>
    Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
  const enc = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromB64(parsed.salt), iterations: 120000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  )
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromB64(parsed.iv) },
    key,
    fromB64(parsed.data),
  )
  return JSON.parse(new TextDecoder().decode(plain)) as WasiyyahState
}
