import { useMemo, useState } from 'react'
import { useI18n } from '@/i18n'
import { Workspace } from '@/components/ui'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import { downloadTextFile } from '@/lib/ics'
import {
  auditWasiyyah,
  createDefaultWasiyyah,
  decryptWasiyyahPayload,
  encryptWasiyyahPayload,
  type BequestKind,
  type WasiyyahState,
} from './engine'

export default function WasiyyahBuilderTry() {
  const { locale } = useI18n()
  const isAr = locale === 'ar'

  const [state, setState] = useState<WasiyyahState>(() => createDefaultWasiyyah(locale))
  const [viewLayer, setViewLayer] = useState<'formal' | 'confidential'>('formal')
  const [passphrase, setPassphrase] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  const audit = useMemo(() => auditWasiyyah(state), [state])

  const flash = (text: string) => {
    setMsg(text)
    window.setTimeout(() => setMsg(null), 2600)
  }

  const handleEncryptedBackup = async () => {
    if (passphrase.trim().length < 6) {
      flash(isAr ? 'أدخل عبارة مرور (6 أحرف على الأقل) للتشفير' : 'Enter a 6+ char passphrase first')
      return
    }
    const payload = await encryptWasiyyahPayload(state, passphrase)
    downloadTextFile('wasiyyah-encrypted.json', payload, 'application/json;charset=utf-8')
    flash(isAr ? 'تم تنزيل النسخة المشفّرة AES-256-GCM محلياً' : 'AES-256-GCM encrypted backup downloaded')
  }

  const handleEncryptedRestore = async (file: File) => {
    if (!passphrase.trim()) {
      flash(isAr ? 'أدخل عبارة المرور أولاً لفك التشفير' : 'Enter passphrase before restoring')
      return
    }
    try {
      const text = await file.text()
      const restored = await decryptWasiyyahPayload(text, passphrase)
      setState(restored)
      flash(isAr ? 'تمت استعادة مسودة الوصية بنجاح' : 'Encrypted worksheet restored')
    } catch {
      flash(isAr ? 'تعذّر فك التشفير — تحقق من عبارة المرور أو الملف' : 'Decryption failed — check passphrase')
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ToolAppBar>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-paper hover:bg-accent-strong"
          >
            {isAr ? 'طباعة الطبقة الحالية' : 'Print Active Sheet'}
          </button>
          <button
            type="button"
            onClick={() => setViewLayer(viewLayer === 'formal' ? 'confidential' : 'formal')}
            className="cursor-pointer rounded-full border border-accent/40 bg-accent-soft/70 px-3.5 py-1.5 text-xs font-semibold text-accent"
          >
            {viewLayer === 'formal'
              ? isAr
                ? 'التبديل لملحق الأمانات السري'
                : 'Switch to Confidential Annex'
              : isAr
                ? 'التبديل لورقة الوصية الرسمية'
                : 'Switch to Formal Witness Sheet'}
          </button>
          <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] text-muted">
            {isAr ? 'ذاكرة مؤقتة فقط (RAM)' : 'RAM-only (Zero storage)'}
          </span>
          {msg && (
            <span className="text-xs font-semibold text-accent" role="status">
              {msg}
            </span>
          )}
        </div>
      </ToolAppBar>

      <Workspace layout={TOOL_LAYOUTS['wasiyyah-builder']}>
        <Workspace.Pane id="stage">
          <div className="space-y-4">
            {/* Mandatory Legal & Fiqh Disclaimer */}
            <section className="rounded-2xl border border-clay/60 bg-clay-soft/50 p-3.5 text-xs text-ink">
              <p className="font-semibold text-clay-deep">
                {isAr
                  ? 'تنبيه شرعي ونظامي: هذه ورقة تحضيرية خاصة وليست فتوى ولا صكاً موثّقاً'
                  : 'Legal & Fiqh Notice: Private preparation worksheet — not a fatwa or notarized deed'}
              </p>
              <p className="mt-1 text-muted">
                {isAr
                  ? 'تُستخدم لترتيب الديون والأمانات وتجهيز البيانات قبل التوثيق الرسمي (مثل خدمة توثيق وصية عبر ناجز أو كاتب العدل) ومراجعة أهل العلم. لا يُحفظ أي حرف منها في المتصفح أو الخادم.'
                  : 'Use this worksheet to organize debts, trusts, and bequests before formal notarization (e.g., Najiz in Saudi Arabia or a licensed probate attorney) and scholarly review. Nothing is stored in browser storage or sent to any server.'}
              </p>
            </section>

            {/* Estate Order & 1/3 Stress Guardrail */}
            <section className="rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-accent">
                {isAr
                  ? 'ترتيب الحقوق الشرعية: ١) التجهيز ← ٢) الديون والمهر والزكاة ← ٣) الوصية (≤ الثلث) ← ٤) المواريث'
                  : 'Estate Priority: 1) Funeral → 2) Debts / Mahr / Zakat → 3) Wasiyyah (≤ 1/3) → 4) Faraid'}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5 @md:grid-cols-4">
                <div className="rounded-xl border border-line/70 bg-paper p-3">
                  <p className="text-[11px] text-muted">{isAr ? 'صافي التركة' : 'Net Estate'}</p>
                  <p className="font-mono-ui mt-1 text-base font-bold text-ink">
                    {audit.netEstate.toLocaleString()} {state.currency}
                  </p>
                </div>
                <div className="rounded-xl border border-line/70 bg-paper p-3">
                  <p className="text-[11px] text-muted">{isAr ? 'الحد الأعلى (الثلث)' : 'Max 1/3 Cap'}</p>
                  <p className="font-mono-ui mt-1 text-base font-bold text-accent">
                    {Math.round(audit.maxThirdAmount).toLocaleString()} {state.currency}
                  </p>
                </div>
                <div
                  className={`rounded-xl border p-3 ${
                    audit.exceedsThirdNow
                      ? 'border-clay bg-clay-soft/65'
                      : 'border-line/70 bg-paper'
                  }`}
                >
                  <p className="text-[11px] text-muted">{isAr ? 'مجموع الوصايا الآن' : 'Current Bequests'}</p>
                  <p className="font-mono-ui mt-1 text-base font-bold text-ink">
                    {audit.bequestPctAtCurrent.toFixed(1)}%
                  </p>
                </div>
                <div
                  className={`rounded-xl border p-3 ${
                    audit.exceedsThirdAtMinus50
                      ? 'border-clay bg-clay-soft/65'
                      : 'border-line/70 bg-paper'
                  }`}
                >
                  <p className="text-[11px] text-muted">
                    {isAr ? 'اختبار هبوط التركة 50%' : '-50% Stress Test'}
                  </p>
                  <p className="font-mono-ui mt-1 text-base font-bold text-ink">
                    {audit.bequestPctAtMinus50.toFixed(1)}%
                  </p>
                </div>
              </div>

              {(audit.exceedsThirdNow || audit.exceedsThirdAtMinus50) && (
                <p className="mt-3 text-xs font-semibold text-clay-deep">
                  {audit.exceedsThirdNow
                    ? isAr
                      ? 'تحذير: مجموع الوصايا يتجاوز ثلث صافي التركة (33.3%) — ما زاد عن الثلث موقوف على إجازة الورثة.'
                      : 'Warning: Total bequests exceed 1/3 of net estate — any excess requires heirs’ consent.'
                    : isAr
                      ? 'تنبيه اختبار الهبوط: لديك وصية بمبلغ ثابت ستتجاوز الثلث لو انخفضت التركة 50% — يُفضّل تحويلها إلى نسبة مئوية.'
                      : 'Stress-test alert: A fixed-amount bequest would exceed 1/3 if the estate drops 50% — consider switching to a percentage.'}
                </p>
              )}

              {audit.heirConflicts.length > 0 && (
                <p className="mt-2 rounded-xl border border-clay bg-clay-soft/75 p-2.5 text-xs font-semibold text-clay-deep">
                  {isAr
                    ? `تنبيه «لا وصية لوارث»: يوجد ${audit.heirConflicts.length} بند موصى به لوارث شرعي — لا تنفذ الوصية لوارث إلا بإجازة بقية الورثة البالغين بعد الوفاة.`
                    : `“No bequest to an heir” warning: ${audit.heirConflicts.length} item(s) target a Quranic heir — unenforceable without other heirs’ post-death consent.`}
                </p>
              )}
            </section>

            {/* 2-Layer Printable Document Preview */}
            <article className="space-y-4 rounded-2xl border border-line bg-paper p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-ink">
                    {viewLayer === 'formal'
                      ? isAr
                        ? 'الطبقة ١: ورقة الوصية والشهود (للتجهيز والتوثيق)'
                        : 'Layer 1: Formal Witness & Notarization Prep Sheet'
                      : isAr
                        ? 'الطبقة ٢: ملحق الأمانات والتركة الرقمية (سري للوصي)'
                        : 'Layer 2: Confidential Amanah & Digital Legacy Annex'}
                  </h2>
                  <p className="text-xs text-muted">
                    {state.testatorName || (isAr ? '[اسم الموصي]' : '[Testator Name]')} · {state.city}
                  </p>
                </div>
              </div>

              {viewLayer === 'formal' ? (
                <div className="space-y-4 text-xs leading-relaxed text-ink">
                  <div>
                    <h3 className="font-semibold text-accent">
                      {isAr ? '١. الديون والحقوق الواجب سدادها أولاً' : '1. Debts & Obligations (Paid First)'}
                    </h3>
                    <ul className="mt-1.5 list-disc space-y-1 ps-5">
                      {state.debts.map((d) => (
                        <li key={d.id}>
                          <span className="font-semibold">{d.creditor}</span> —{' '}
                          <span className="font-mono-ui">
                            {d.amount.toLocaleString()} {state.currency}
                          </span>{' '}
                          ({d.category}) {d.note ? `· ${d.note}` : ''}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-semibold text-accent">
                      {isAr ? '٢. الوصايا الاختيارية (ضمن الثلث الشرعي)' : '2. Voluntary Bequests (Within 1/3 Cap)'}
                    </h3>
                    <ul className="mt-1.5 list-disc space-y-1 ps-5">
                      {state.bequests.map((b) => (
                        <li key={b.id}>
                          <span className="font-semibold">{b.beneficiary}</span>:{' '}
                          {b.kind === 'percentage'
                            ? `${b.value}% ${isAr ? 'من صافي التركة' : 'of net estate'}`
                            : `${b.value.toLocaleString()} ${state.currency}`}{' '}
                          — {b.purpose}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-semibold text-accent">
                      {isAr ? '٣. كلمة الموصي والوصي والشهود' : '3. Personal Advice, Executor & Witnesses'}
                    </h3>
                    <p className="mt-1 whitespace-pre-wrap text-muted">{state.personalMessage}</p>
                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-[11px] text-muted">
                      <div>
                        {isAr ? 'الوصي المختار:' : 'Executor:'}{' '}
                        <span className="font-semibold text-ink">{state.executorName || '________'}</span>
                      </div>
                      <div>
                        {isAr ? 'الشاهد الأول:' : 'Witness 1:'}{' '}
                        <span className="font-semibold text-ink">{state.witness1 || '________'}</span>
                      </div>
                      <div>
                        {isAr ? 'الشاهد الثاني:' : 'Witness 2:'}{' '}
                        <span className="font-semibold text-ink">{state.witness2 || '________'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-xs leading-relaxed text-ink">
                  <p className="text-muted">
                    {isAr
                      ? 'لا تكتب كلمات المرور الحقيقية هنا؛ اكتب فقط أين يوجد الظرف المختوم أو مدير كلمات المرور وما التعليمات المطلوبة.'
                      : 'Never paste raw passwords here — record only where sealed recovery envelopes or password managers are kept.'}
                  </p>
                  {state.digitalAssets.map((a) => (
                    <div key={a.id} className="rounded-xl border border-line bg-surface p-3">
                      <p className="font-semibold text-ink">{a.label}</p>
                      <p className="mt-1 text-muted">
                        {isAr ? 'مكان الحفظ:' : 'Location hint:'} {a.custodianHint}
                      </p>
                      <p className="mt-0.5 text-muted">
                        {isAr ? 'التعليمات:' : 'Instruction:'} {a.instruction}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </div>
        </Workspace.Pane>

        <Workspace.Pane id="panel">
          <div className="space-y-4">
            {/* Core Estate Numbers */}
            <div className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">{isAr ? 'البيانات الأساسية' : 'Core Estate Details'}</p>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'الاسم' : 'Testator'}</span>
                  <input
                    type="text"
                    value={state.testatorName}
                    onChange={(e) => setState((p) => ({ ...p, testatorName: e.target.value }))}
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'المدينة' : 'City'}</span>
                  <input
                    type="text"
                    value={state.city}
                    onChange={(e) => setState((p) => ({ ...p, city: e.target.value }))}
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'إجمالي التركة التقديري' : 'Est. Gross Estate'}</span>
                  <input
                    type="number"
                    min={0}
                    value={state.estimatedGrossEstate}
                    onChange={(e) =>
                      setState((p) => ({ ...p, estimatedGrossEstate: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">{isAr ? 'مؤونة التجهيز' : 'Funeral Est.'}</span>
                  <input
                    type="number"
                    min={0}
                    value={state.estimatedFuneralCost}
                    onChange={(e) =>
                      setState((p) => ({ ...p, estimatedFuneralCost: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                  />
                </label>
              </div>
            </div>

            {/* Bequests Editor */}
            <div className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4">
              <div className="flex items-center justify-between">
                <p className="eyebrow text-muted">{isAr ? 'الوصايا (≤ الثلث)' : 'Bequests (≤ 1/3)'}</p>
                <button
                  type="button"
                  onClick={() =>
                    setState((p) => ({
                      ...p,
                      bequests: [
                        ...p.bequests,
                        {
                          id: `b-${Date.now()}`,
                          beneficiary: isAr ? 'جهة خيرية' : 'Charity',
                          isQuranicHeir: false,
                          kind: 'percentage',
                          value: 5,
                          purpose: isAr ? 'وقف' : 'Waqf',
                        },
                      ],
                    }))
                  }
                  className="cursor-pointer rounded-lg border border-accent/40 px-2 py-0.5 text-[11px] font-semibold text-accent"
                >
                  {isAr ? '+ وصية' : '+ Add'}
                </button>
              </div>
              {state.bequests.map((b) => (
                <div key={b.id} className="space-y-2 rounded-xl border border-line bg-paper p-2.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={b.beneficiary}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          bequests: p.bequests.map((x) =>
                            x.id === b.id ? { ...x, beneficiary: e.target.value } : x,
                          ),
                        }))
                      }
                      className="min-w-0 flex-1 rounded-lg border border-line px-2 py-1 text-xs text-ink"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setState((p) => ({
                          ...p,
                          bequests: p.bequests.filter((x) => x.id !== b.id),
                        }))
                      }
                      aria-label={isAr ? 'حذف الوصية' : 'Remove bequest'}
                      className="cursor-pointer rounded-lg border border-line px-2 py-1 text-[11px] text-muted hover:text-ink"
                    >
                      ×
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={b.kind}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          bequests: p.bequests.map((x) =>
                            x.id === b.id ? { ...x, kind: e.target.value as BequestKind } : x,
                          ),
                        }))
                      }
                      className="rounded-lg border border-line px-2 py-1 text-xs text-ink"
                    >
                      <option value="percentage">{isAr ? 'نسبة % (مُوصى به)' : '% of net (recommended)'}</option>
                      <option value="fixed">{isAr ? 'مبلغ ثابت' : 'Fixed amount'}</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={b.value}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          bequests: p.bequests.map((x) =>
                            x.id === b.id ? { ...x, value: Number(e.target.value) || 0 } : x,
                          ),
                        }))
                      }
                      className="rounded-lg border border-line px-2 py-1 text-xs text-ink"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-[11px] text-muted">
                    <input
                      type="checkbox"
                      checked={b.isQuranicHeir}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          bequests: p.bequests.map((x) =>
                            x.id === b.id ? { ...x, isQuranicHeir: e.target.checked } : x,
                          ),
                        }))
                      }
                    />
                    {isAr ? 'الموصى له من الورثة الشرعيين؟' : 'Is beneficiary a Quranic heir?'}
                  </label>
                </div>
              ))}
            </div>

            {/* Debts & Obligations Editor */}
            <div className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4">
              <div className="flex items-center justify-between">
                <p className="eyebrow text-muted">{isAr ? 'الديون والحقوق' : 'Debts & Obligations'}</p>
                <button
                  type="button"
                  onClick={() =>
                    setState((p) => ({
                      ...p,
                      debts: [
                        ...p.debts,
                        {
                          id: `d-${Date.now()}`,
                          creditor: isAr ? 'دائن / حق' : 'Creditor',
                          amount: 0,
                          category: 'debt',
                          note: '',
                        },
                      ],
                    }))
                  }
                  className="cursor-pointer rounded-lg border border-accent/40 px-2 py-0.5 text-[11px] font-semibold text-accent"
                >
                  {isAr ? '+ دين' : '+ Add'}
                </button>
              </div>
              {state.debts.map((d) => (
                <div key={d.id} className="space-y-1.5 rounded-xl border border-line bg-paper p-2.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={d.creditor}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          debts: p.debts.map((x) =>
                            x.id === d.id ? { ...x, creditor: e.target.value } : x,
                          ),
                        }))
                      }
                      className="min-w-0 flex-1 rounded-lg border border-line px-2 py-1 text-xs text-ink"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setState((p) => ({ ...p, debts: p.debts.filter((x) => x.id !== d.id) }))
                      }
                      aria-label={isAr ? 'حذف الدين' : 'Remove debt'}
                      className="cursor-pointer rounded-lg border border-line px-2 py-1 text-[11px] text-muted hover:text-ink"
                    >
                      ×
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      min={0}
                      value={d.amount}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          debts: p.debts.map((x) =>
                            x.id === d.id ? { ...x, amount: Number(e.target.value) || 0 } : x,
                          ),
                        }))
                      }
                      className="rounded-lg border border-line px-2 py-1 text-xs text-ink"
                    />
                    <select
                      value={d.category}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          debts: p.debts.map((x) =>
                            x.id === d.id
                              ? { ...x, category: e.target.value as 'debt' | 'mahr' | 'zakat' | 'amanah' }
                              : x,
                          ),
                        }))
                      }
                      className="rounded-lg border border-line px-2 py-1 text-xs text-ink"
                    >
                      <option value="debt">{isAr ? 'دين' : 'Debt'}</option>
                      <option value="zakat">{isAr ? 'زكاة' : 'Zakat'}</option>
                      <option value="mahr">{isAr ? 'مهر مؤخر' : 'Mahr'}</option>
                      <option value="amanah">{isAr ? 'أمانة' : 'Amanah'}</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>

            {/* Executor, Witnesses & Personal Message */}
            <div className="space-y-2 rounded-2xl border border-line/80 bg-surface p-4 text-xs">
              <p className="eyebrow text-muted">{isAr ? 'الوصي والشهود وكلمة الموصي' : 'Executor, Witnesses & Message'}</p>
              <input
                type="text"
                value={state.executorName}
                onChange={(e) => setState((p) => ({ ...p, executorName: e.target.value }))}
                placeholder={isAr ? 'اسم الوصي المختار...' : 'Executor name...'}
                className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={state.witness1}
                  onChange={(e) => setState((p) => ({ ...p, witness1: e.target.value }))}
                  placeholder={isAr ? 'الشاهد الأول' : 'Witness 1'}
                  className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                />
                <input
                  type="text"
                  value={state.witness2}
                  onChange={(e) => setState((p) => ({ ...p, witness2: e.target.value }))}
                  placeholder={isAr ? 'الشاهد الثاني' : 'Witness 2'}
                  className="w-full rounded-xl border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
                />
              </div>
              <textarea
                rows={2}
                value={state.personalMessage}
                onChange={(e) => setState((p) => ({ ...p, personalMessage: e.target.value }))}
                placeholder={isAr ? 'كلمة الموصي لأهله...' : 'Personal advice to family...'}
                className="w-full rounded-xl border border-line bg-paper p-2 text-xs text-ink"
              />
            </div>

            {/* Confidential Digital Assets Editor */}
            <div className="space-y-2 rounded-2xl border border-line/80 bg-surface p-4 text-xs">
              <div className="flex items-center justify-between">
                <p className="eyebrow text-muted">{isAr ? 'ملحق الأمانات الرقمية' : 'Digital Legacy Annex'}</p>
                <button
                  type="button"
                  onClick={() =>
                    setState((p) => ({
                      ...p,
                      digitalAssets: [
                        ...p.digitalAssets,
                        {
                          id: `a-${Date.now()}`,
                          label: isAr ? 'حساب أو وثيقة' : 'Account / Asset',
                          custodianHint: '',
                          instruction: '',
                        },
                      ],
                    }))
                  }
                  className="cursor-pointer rounded-lg border border-accent/40 px-2 py-0.5 text-[11px] font-semibold text-accent"
                >
                  {isAr ? '+ أمانة' : '+ Add'}
                </button>
              </div>
              {state.digitalAssets.map((a) => (
                <div key={a.id} className="space-y-1.5 rounded-xl border border-line bg-paper p-2.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={a.label}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          digitalAssets: p.digitalAssets.map((x) =>
                            x.id === a.id ? { ...x, label: e.target.value } : x,
                          ),
                        }))
                      }
                      className="min-w-0 flex-1 rounded-lg border border-line px-2 py-1 text-xs font-semibold text-ink"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setState((p) => ({
                          ...p,
                          digitalAssets: p.digitalAssets.filter((x) => x.id !== a.id),
                        }))
                      }
                      aria-label={isAr ? 'حذف الأمانة' : 'Remove asset'}
                      className="cursor-pointer rounded-lg border border-line px-2 py-1 text-[11px] text-muted hover:text-ink"
                    >
                      ×
                    </button>
                  </div>
                  <input
                    type="text"
                    value={a.custodianHint}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        digitalAssets: p.digitalAssets.map((x) =>
                          x.id === a.id ? { ...x, custodianHint: e.target.value } : x,
                        ),
                      }))
                    }
                    placeholder={isAr ? 'مكان الحفظ (بلا كلمات مرور)...' : 'Location hint (no passwords)...'}
                    className="w-full rounded-lg border border-line px-2 py-1 text-xs text-ink"
                  />
                  <input
                    type="text"
                    value={a.instruction}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        digitalAssets: p.digitalAssets.map((x) =>
                          x.id === a.id ? { ...x, instruction: e.target.value } : x,
                        ),
                      }))
                    }
                    placeholder={isAr ? 'التعليمات المطلوبة...' : 'Instructions...'}
                    className="w-full rounded-lg border border-line px-2 py-1 text-xs text-ink"
                  />
                </div>
              ))}
            </div>

            {/* AES-GCM Local Encrypted Backup */}
            <div className="space-y-2.5 rounded-2xl border border-line/80 bg-surface p-4">
              <p className="eyebrow text-muted">
                {isAr ? 'نسخ احتياطي مشفّر محلياً (AES-256)' : 'Local AES-256 Encrypted Backup'}
              </p>
              <input
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder={isAr ? 'عبارة المرور للتشفير أو الاستعادة...' : 'Passphrase to encrypt/decrypt...'}
                className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleEncryptedBackup}
                  className="cursor-pointer rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-paper"
                >
                  {isAr ? 'تصدير مشفّر' : 'Export Encrypted'}
                </button>
                <label className="flex cursor-pointer items-center justify-center rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink">
                  {isAr ? 'استعادة ملف' : 'Restore File'}
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) void handleEncryptedRestore(f)
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
        </Workspace.Pane>
      </Workspace>
    </div>
  )
}
