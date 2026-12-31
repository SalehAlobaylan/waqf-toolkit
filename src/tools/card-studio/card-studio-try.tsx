import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '@/i18n'
import { useSearch } from '@tanstack/react-router'
import { Button, Workspace, inputClasses } from '@/components/ui'
import { TextPicker } from './picker'
import { ToolAppBar } from '@/components/tool-app'
import { TOOL_LAYOUTS } from '@/lib/panes'
import { formatNumber } from '../hijri-converter/format'
import { HISN_DUAS } from './data/duas'
import { CURATED_QUOTES } from './data/quotes'
import { SURAHS, loadSurah, type SurahText } from './data/quran'
import { getDataset, type ReviewState } from '@/data/datasets'
import {
  canAddBlock,
  canRedo,
  canUndo,
  type Action,
  type CardDoc,
} from './engine/blocks'
import {
  TEMPLATES,
  VISIBLE_TEMPLATES,
  type FrameId,
  type TemplateFamily,
} from './engine/templates'
import {
  buildCardFooter,
  resolveBlocks,
  usedDatasetIds,
} from './engine/resolve'
import {
  PROJECT_FILE_EXT,
  buildProjectFile,
  buildTextExport,
  decodeDeepLink,
  encodeDeepLink,
  parseProjectFile,
  shareUrl,
  verifyPayload,
} from './engine/export'
import {
  FORMAT_EXT,
  downloadBlob,
  fitQrPayload,
  formatBytes,
  renderCard,
  renderFilename,
  renderPreview,
  renderThumbnail,
  disposeMirror,
} from './render/canvas'
import { createZip } from './render/zip'
import { sanitizeBlocks, useCardStudioProject } from './storage'
import { printModel, printStyles, type PrintPaper } from './print'
import {
  MAX_BLOCKS,
  type CardBlock,
  type Digits,
  type FontOverride,
  type FontScale,
  type ImageFormat,
  type ImageResolution,
  type ResolvedBlock,
} from './types'

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

let blockSequence = 0
function newBlockId(kind: string): string {
  blockSequence += 1
  return `${kind}-${Date.now().toString(36)}-${blockSequence}`
}

type StatusKey =
  | 'limit'
  | 'duplicate'
  | 'slotFull'
  | 'invalidQuote'
  | 'ayahInvalid'
  | 'copied'
  | 'imageCopied'
  | 'copyFailed'
  | 'projectImported'
  | 'projectBad'
  | 'noQr'

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string; hint?: string }[]
  onChange: (value: T) => void
}) {
  return (
    <div>
      <span className="block text-[11px] font-semibold text-muted">{label}</span>
      <div
        className="mt-1 flex flex-wrap items-center gap-1 rounded-full border border-line/80 p-1"
        role="group"
        aria-label={label}
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition-colors ${FOCUS_RING} ${
              value === option.value ? 'bg-accent text-paper' : 'text-muted hover:text-accent'
            }`}
          >
            {option.label}
            {option.hint && (
              <span
                dir="ltr"
                className={`ms-1 font-mono-ui text-[10px] font-normal ${
                  value === option.value ? 'text-paper/80' : 'text-muted'
                }`}
              >
                {option.hint}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function CardStudioTry() {
  const { t, locale } = useI18n()
  const c = t.cardStudio
  const { b: shareParam } = useSearch({ from: '/$locale/tools/$slug' })
  const project = useCardStudioProject({ skipStoredProject: Boolean(shareParam) })
  const {
    state: history,
    dispatch,
    style,
    setStyle,
    blocks,
    autosave,
    setAutosave,
    clearProject,
    hydrated,
  } = project

  const send = useCallback((action: Action) => dispatch(action), [dispatch])

  const [tplFamily, setTplFamily] = useState<'all' | TemplateFamily>('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [editAttr, setEditAttr] = useState('')

  const [quran, setQuran] = useState<Record<number, SurahText>>({})
  const [quranErrors, setQuranErrors] = useState<Record<number, boolean>>({})
  const loadingSurahs = useRef<Set<number>>(new Set())

  const [status, setStatus] = useState<StatusKey | null>(null)
  const [preview, setPreview] = useState<{ url: string; size: number } | null>(null)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [previewError, setPreviewError] = useState<'overflow' | 'failed' | null>(null)
  const [illegible, setIllegible] = useState(false)
  const [tightBlocks, setTightBlocks] = useState<string[]>([])
  const [previewOpen, setPreviewOpen] = useState(false)
  const expandRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = expandRef.current
    if (!dialog) return
    if (previewOpen && !dialog.open) dialog.showModal()
    if (!previewOpen && dialog.open) dialog.close()
  }, [previewOpen])

  const [downloading, setDownloading] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [copyingImage, setCopyingImage] = useState(false)
  const [includeQr, setIncludeQr] = useState(false)
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({})
  const [batchBusy, setBatchBusy] = useState(false)
  const [printPaper, setPrintPaper] = useState<PrintPaper>('a5')
  const [printImage, setPrintImage] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  const statusTimer = useRef<number | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const printImageRef = useRef<string | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)

  const num = (value: number) => formatNumber(value, style.digits, locale)
  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  const canCopyImage =
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.write === 'function' &&
    typeof ClipboardItem !== 'undefined'

  // ---- Instant starter card on first open (zero blank-canvas friction) ----
  const starterSeeded = useRef(false)
  useEffect(() => {
    if (!hydrated || starterSeeded.current || shareParam) return
    starterSeeded.current = true
    if (blocks.length === 0) {
      dispatch({
        type: 'replace',
        doc: {
          blocks: [{ id: 'starter-1', kind: 'dua', duaId: 'huda-tuqa-afaf' }],
          style: { ...style, template: style.template === 'parchment-classic' ? 'editorial-ivory' : style.template },
        },
      })
    }
  }, [hydrated, shareParam, blocks.length, dispatch, style])

  // ---- Quran loading ----
  const neededSurahs = useMemo(() => {
    const ids = new Set<number>()
    for (const block of blocks) if (block.kind === 'ayah') ids.add(block.surah)
    return [...ids]
  }, [blocks])

  const ensureSurah = useCallback(
    (id: number) => {
      if (quran[id] || loadingSurahs.current.has(id)) return
      loadingSurahs.current.add(id)
      loadSurah(id)
        .then((text) => setQuran((prev) => (prev[id] ? prev : { ...prev, [id]: text })))
        .catch(() => setQuranErrors((prev) => ({ ...prev, [id]: true })))
        .finally(() => loadingSurahs.current.delete(id))
    },
    [quran],
  )

  useEffect(() => {
    for (const id of neededSurahs) ensureSurah(id)
  }, [neededSurahs, ensureSurah])

  const resolved = useMemo(
    () => resolveBlocks(blocks, { locale, digits: style.digits, quran }),
    [blocks, locale, style.digits, quran],
  )

  const sourceFooter = useMemo(
    () => (resolved ? buildCardFooter(resolved, locale) : ''),
    [resolved, locale],
  )

  const showFooter = style.showFooter ?? true
  const signature = (style.signature ?? '').trim()
  const renderedFooter = useMemo(() => {
    const parts: string[] = []
    if (signature) parts.push(signature)
    if (showFooter && sourceFooter) parts.push(sourceFooter)
    return parts.join(' · ')
  }, [signature, showFooter, sourceFooter])

  const doc: CardDoc = useMemo(() => ({ blocks, style }), [blocks, style])
  const linkPayload = useMemo(() => verifyPayload(doc), [doc])
  const qrPayload = useMemo(
    () => (includeQr ? fitQrPayload(shareUrl(locale, doc), linkPayload) : null),
    [includeQr, locale, doc, linkPayload],
  )

  // ---- live preview (only re-renders on visual inputs, never on format/resolution) ----
  useEffect(() => {
    if (!resolved || resolved.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clear preview when empty
      setPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return null
      })
      setPreviewError(null)
      return
    }
    let cancelled = false
    const timer = window.setTimeout(() => {
      setPreviewBusy(true)
      renderPreview({
        blocks: resolved,
        templateId: style.template,
        frame: style.frame,
        layout: style.layout,
        fontScale: style.fontScale,
        fontOverride: style.fontOverride,
        locale,
        footer: renderedFooter,
        qrPayload,
      })
        .then(({ blob, layout }) => {
          if (cancelled) return
          setPreview((prev) => {
            if (prev) URL.revokeObjectURL(prev.url)
            return { url: URL.createObjectURL(blob), size: blob.size }
          })
          setPreviewError(null)
          setIllegible(!layout.legible)
          setTightBlocks(
            layout.blocks.filter((block) => !block.legible).map((block) => block.key),
          )
        })
        .catch((error: unknown) => {
          if (cancelled) return
          setPreviewError(
            error instanceof Error && error.message === 'layout-overflow' ? 'overflow' : 'failed',
          )
        })
        .finally(() => {
          if (!cancelled) setPreviewBusy(false)
        })
    }, 120)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [
    resolved,
    style.template,
    style.frame,
    style.layout,
    style.fontScale,
    style.fontOverride,
    locale,
    renderedFooter,
    qrPayload,
  ])

  useEffect(() => {
    previewUrlRef.current = preview?.url ?? null
  }, [preview])

  useEffect(() => {
    printImageRef.current = printImage
  }, [printImage])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only portal guard
    setMounted(true)
  }, [])

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
      if (printImageRef.current) URL.revokeObjectURL(printImageRef.current)
      if (statusTimer.current) window.clearTimeout(statusTimer.current)
      disposeMirror()
    }
  }, [])

  function flash(next: StatusKey) {
    setStatus(next)
    if (statusTimer.current) window.clearTimeout(statusTimer.current)
    statusTimer.current = window.setTimeout(() => setStatus(null), 2200)
  }

  function offer(block: CardBlock) {
    const result = canAddBlock(blocks, block)
    if (!result.ok) {
      flash(result.reason)
      return
    }
    send({ type: 'add', block })
  }

  // ---- deep-link bootstrap (once) ----
  const bootstrapped = useRef(false)
  useEffect(() => {
    if (bootstrapped.current || typeof window === 'undefined') return
    bootstrapped.current = true
    const param = shareParam
    if (!param) return
    const link = decodeDeepLink(param)
    if (!link) return
    const hydratedBlocks = sanitizeBlocks(link.blocks).map((block, index) => ({
      ...block,
      id: `link-${index}`,
    }))
    if (hydratedBlocks.length === 0) return
    const styleOverride: CardDoc['style'] = {
      ...style,
      template: link.template,
      layout: link.layout,
      frame: link.frame,
      digits: link.digits,
    }
    dispatch({ type: 'replace', doc: { blocks: hydratedBlocks, style: styleOverride } })
  }, [style, dispatch, shareParam])

  // ---- template thumbnails (rendered once per locale in small non-blocking chunks) ----
  useEffect(() => {
    if (typeof document === 'undefined') return
    let cancelled = false
    const starterDua = HISN_DUAS.find((d) => d.id === 'huda-tuqa-afaf') ?? HISN_DUAS[0]
    const sample: ResolvedBlock = {
      key: `sample-${locale}`,
      label: c.labelDua,
      arabic: starterDua?.arabic ?? '',
      basmala: null,
      citation: starterDua
        ? `${locale === 'ar' ? starterDua.titleAr : starterDua.titleEn} — ${starterDua.source}`
        : '',
      unverified: false,
      provenance: { kind: 'dua', id: 'sample', source: '', hisnRef: '' },
    }
    ;(async () => {
      const CHUNK = 4
      for (let i = 0; i < VISIBLE_TEMPLATES.length; i += CHUNK) {
        if (cancelled) return
        const batch: Record<string, string> = {}
        const slice = VISIBLE_TEMPLATES.slice(i, i + CHUNK)
        for (const template of slice) {
          if (cancelled) return
          const dataUrl = await renderThumbnail(template, sample, '', locale)
          if (dataUrl) batch[template.id] = dataUrl
        }
        if (cancelled) return
        setThumbnails((prev) => ({ ...prev, ...batch }))
        await new Promise((resolve) => window.requestAnimationFrame(() => resolve(undefined)))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [locale, c.labelDua])

  // ---- exports ----
  async function renderCurrent(formatOverride?: ImageFormat) {
    if (!resolved || resolved.length === 0) throw new Error('layout-overflow')
    return renderCard({
      blocks: resolved,
      templateId: style.template,
      frame: style.frame,
      layout: style.layout,
      fontScale: style.fontScale,
      fontOverride: style.fontOverride,
      locale,
      footer: renderedFooter,
      format: formatOverride ?? style.format,
      scale: style.resolution === 'full' ? 2 : 1,
      metadata: { Description: sourceFooter || renderedFooter, Software: 'Card Studio v2' },
      qrPayload,
    })
  }

  async function download() {
    setDownloading(true)
    try {
      const { blob, actualFormat } = await renderCurrent()
      downloadBlob(blob, renderFilename(style.template, style.frame, FORMAT_EXT[actualFormat]))
    } catch (error) {
      setPreviewError(
        error instanceof Error && error.message === 'layout-overflow' ? 'overflow' : 'failed',
      )
    } finally {
      setDownloading(false)
    }
  }

  async function shareCardImage() {
    setSharing(true)
    try {
      const { blob, actualFormat } = await renderCurrent('png')
      const filename = renderFilename(style.template, style.frame, FORMAT_EXT[actualFormat])
      const file = new File([blob], filename, { type: blob.type || 'image/png' })
      if (canShareFiles && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: t.site.name,
        })
      } else {
        downloadBlob(blob, filename)
      }
    } catch (error) {
      // Ignore user-cancelled share sheets
      if (error instanceof DOMException && error.name === 'AbortError') return
      setPreviewError(
        error instanceof Error && error.message === 'layout-overflow' ? 'overflow' : 'failed',
      )
    } finally {
      setSharing(false)
    }
  }

  async function copyCardImage() {
    if (!canCopyImage) return
    setCopyingImage(true)
    try {
      const { blob } = await renderCurrent('png')
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      flash('imageCopied')
    } catch {
      flash('copyFailed')
    } finally {
      setCopyingImage(false)
    }
  }

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      flash('copied')
    } catch {
      flash('copyFailed')
    }
  }

  async function runBatch() {
    if (!resolved || resolved.length === 0) return
    setBatchBusy(true)
    try {
      const entries: { name: string; data: Uint8Array }[] = []
      const scale: 1 | 2 = style.resolution === 'full' ? 2 : 1
      for (const block of resolved) {
        const spec: CardBlock =
          block.provenance.kind === 'ayah'
            ? {
                id: 'b',
                kind: 'ayah',
                surah: block.provenance.surah,
                ayahStart: block.provenance.ayahStart,
                ayahEnd: block.provenance.ayahEnd,
              }
            : block.provenance.kind === 'dua'
              ? { id: 'b', kind: 'dua', duaId: block.provenance.id }
              : block.provenance.kind === 'custom'
                ? {
                    id: 'b',
                    kind: 'custom',
                    text: block.arabic,
                    attribution: block.provenance.attribution,
                  }
                : block.provenance.id
                  ? { id: 'b', kind: 'quote', quoteId: block.provenance.id }
                  : {
                      id: 'b',
                      kind: 'quote',
                      manual: {
                        text: block.arabic,
                        author: block.provenance.author,
                        work: block.provenance.work,
                        locator: block.provenance.locator,
                      },
                    }
        const singleDoc: CardDoc = { blocks: [spec], style }
        const blockSourceFooter = buildCardFooter([block], locale)
        const blockFooter = [signature, showFooter ? blockSourceFooter : '']
          .filter(Boolean)
          .join(' · ')
        const single = await renderCard({
          blocks: [block],
          templateId: style.template,
          frame: style.frame,
          layout: style.layout,
          fontScale: style.fontScale,
          fontOverride: style.fontOverride,
          locale,
          footer: blockFooter,
          format: style.format,
          scale,
          metadata: { Description: blockSourceFooter || blockFooter, Software: 'Card Studio v2' },
          qrPayload: includeQr
            ? fitQrPayload(shareUrl(locale, singleDoc), encodeDeepLink(singleDoc))
            : null,
        })
        entries.push({
          name: `card-${String(entries.length + 1).padStart(2, '0')}.${FORMAT_EXT[single.actualFormat]}`,
          data: new Uint8Array(await single.blob.arrayBuffer()),
        })
      }
      const zip = createZip(entries)
      downloadBlob(
        new Blob([zip as unknown as BlobPart], { type: 'application/zip' }),
        'card-studio-series.zip',
      )
    } catch {
      setPreviewError('failed')
    } finally {
      setBatchBusy(false)
    }
  }

  async function printSheet() {
    if (!resolved || resolved.length === 0) return
    try {
      const { blob } = await renderCard({
        blocks: resolved,
        templateId: style.template,
        frame: style.frame,
        layout: style.layout,
        fontScale: style.fontScale,
        fontOverride: style.fontOverride,
        locale,
        footer: renderedFooter,
        format: 'png',
        scale: 2,
        metadata: { Description: sourceFooter || renderedFooter, Software: 'Card Studio v2' },
        qrPayload: null,
      })
      setPrintImage((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return URL.createObjectURL(blob)
      })
      const paperClass = `cs-paper-${printPaper}`
      document.body.classList.add('printing-card-studio', paperClass)
      let cleaned = false
      const cleanup = () => {
        if (cleaned) return
        cleaned = true
        document.body.classList.remove('printing-card-studio', paperClass)
        window.removeEventListener('afterprint', cleanup)
      }
      window.addEventListener('afterprint', cleanup, { once: true })
      window.setTimeout(() => {
        window.print()
        window.setTimeout(cleanup, 60_000)
      }, 80)
    } catch {
      setPreviewError('failed')
    }
  }

  function saveProject() {
    const file = buildProjectFile(doc, new Date().toISOString())
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
    downloadBlob(blob, `design${PROJECT_FILE_EXT}`)
  }

  async function openProject(file: File) {
    try {
      const parsed = parseProjectFile(JSON.parse(await file.text()))
      if ('error' in parsed) {
        flash('projectBad')
        return
      }
      dispatch({ type: 'replace', doc: parsed.doc })
      flash('projectImported')
    } catch {
      flash('projectBad')
    }
  }

  // ---- helpers ----
  const statusText: string | null = status
    ? {
        limit: c.blockLimit,
        slotFull: c.slotFull,
        duplicate: c.blockDuplicate,
        invalidQuote: c.quoteInvalid,
        ayahInvalid: c.ayahRangeInvalid,
        copied: c.copied,
        imageCopied: c.imageCopied,
        copyFailed: c.copyFailed,
        projectImported: c.projectImported,
        projectBad: c.projectBad,
        noQr: c.previewFailed,
      }[status]
    : null

  const kindLabels: Record<CardBlock['kind'], string> = {
    ayah: c.tabAyah,
    dua: c.tabDua,
    custom: c.tabCustom,
    quote: c.tabQuote,
  }

  const usedDatasets = resolved
    ? usedDatasetIds(resolved)
        .map((id) => getDataset(id))
        .filter(Boolean)
    : []

  const filteredTemplates = useMemo(
    () =>
      tplFamily === 'all'
        ? VISIBLE_TEMPLATES
        : VISIBLE_TEMPLATES.filter((tpl) => tpl.family === tplFamily),
    [tplFamily],
  )

  const currentTemplate = TEMPLATES.find((tpl) => tpl.id === style.template)

  function blockBody(block: CardBlock): string {
    if (block.kind === 'ayah') {
      const text = quran[block.surah]
      if (!text) return '…'
      const start = Math.max(1, Math.min(block.ayahStart, block.ayahEnd))
      const end = Math.min(text.ayat.length, Math.max(block.ayahStart, block.ayahEnd))
      return text.ayat.slice(start - 1, end).join(' ')
    }
    if (block.kind === 'dua') return HISN_DUAS.find((d) => d.id === block.duaId)?.arabic ?? ''
    if (block.kind === 'custom') return block.text
    if ('quoteId' in block) return CURATED_QUOTES.find((q) => q.id === block.quoteId)?.arabic ?? ''
    return block.manual.text
  }

  function blockSummary(block: CardBlock): string {
    if (block.kind === 'ayah') {
      const meta = SURAHS[block.surah - 1]
      return meta ? `${locale === 'ar' ? meta.nameAr : meta.nameEn}` : ''
    }
    if (block.kind === 'dua') {
      const dua = HISN_DUAS.find((d) => d.id === block.duaId)
      return dua ? (locale === 'ar' ? dua.titleAr : dua.titleEn) : ''
    }
    if (block.kind === 'custom') {
      return block.attribution.trim() || c.tabCustom
    }
    if ('quoteId' in block) {
      const q = CURATED_QUOTES.find((x) => x.id === block.quoteId)
      return q ? (locale === 'ar' ? q.authorAr : q.authorEn) : ''
    }
    return block.manual.author
  }

  const reviewLabel = (state: ReviewState) =>
    state === 'verified'
      ? c.reviewVerified
      : state === 'in-review'
        ? c.reviewInReview
        : c.reviewCandidate

  const layout = TOOL_LAYOUTS['card-studio']
  const canExport = Boolean(resolved && resolved.length > 0 && previewError === null)

  return (
    <>
      <Workspace
        layout={layout}
        bleed={layout.bleed}
        bar={
          <ToolAppBar>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                onClick={() => send({ type: 'undo' })}
                disabled={!canUndo(history)}
                className="px-3 py-1.5 text-xs"
                aria-label={c.undo}
              >
                ↶ {c.undo}
              </Button>
              <Button
                variant="ghost"
                onClick={() => send({ type: 'redo' })}
                disabled={!canRedo(history)}
                className="px-3 py-1.5 text-xs"
                aria-label={c.redo}
              >
                ↷ {c.redo}
              </Button>
            </div>
            <span className="ms-auto flex flex-wrap items-center gap-2">
              {statusText && (
                <span
                  role="status"
                  className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent"
                >
                  {statusText}
                </span>
              )}
              <Button
                variant="ghost"
                onClick={() => {
                  setEditingId(null)
                  clearProject()
                }}
                disabled={blocks.length === 0}
                className="px-3 py-1.5 text-xs"
              >
                {c.newCard}
              </Button>
            </span>
          </ToolAppBar>
        }
      >
        {/* Panel — Selected blocks (with inline edit for custom text) + Quick Customize */}
        <Workspace.Pane id="panel" className="space-y-5">
          <section aria-labelledby="card-studio-blocks">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="card-studio-blocks" className="text-sm font-semibold text-ink">
                {c.blocksTitle}
              </h2>
              <span dir="ltr" className="font-mono-ui text-xs text-muted">
                {num(blocks.length)}/{num(MAX_BLOCKS)}
              </span>
            </div>
            <p className="mt-1 text-xs leading-5 text-muted">
              {c.blocksHint.replace('{max}', num(MAX_BLOCKS))}
            </p>

            {blocks.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-line/80 px-4 py-6 text-center text-xs text-muted">
                {c.blocksEmpty}
              </p>
            ) : (
              <ol className="mt-3 flex flex-col gap-2">
                {blocks.map((block, index) => {
                  const isEditing = editingId === block.id && block.kind === 'custom'
                  return (
                    <li
                      key={block.id}
                      className="rounded-xl border border-line/70 bg-surface/40 px-3 py-2.5"
                    >
                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            dir="auto"
                            rows={3}
                            className={`${inputClasses} resize-y font-display text-sm`}
                          />
                          <input
                            value={editAttr}
                            onChange={(e) => setEditAttr(e.target.value)}
                            placeholder={c.customAttrPlaceholder}
                            dir="auto"
                            className={inputClasses}
                          />
                          <div className="flex gap-2">
                            <Button
                              variant="primary"
                              disabled={!editText.trim()}
                              onClick={() => {
                                if (!editText.trim()) return
                                send({
                                  type: 'update',
                                  block: {
                                    id: block.id,
                                    kind: 'custom',
                                    text: editText.trim(),
                                    attribution: editAttr.trim(),
                                  },
                                })
                                setEditingId(null)
                              }}
                              className="px-3 py-1 text-xs"
                            >
                              {c.blockSave}
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={() => setEditingId(null)}
                              className="px-3 py-1 text-xs"
                            >
                              {c.blockCancel}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-accent rtl:tracking-normal">
                            {kindLabels[block.kind]}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="truncate text-sm font-semibold text-ink">
                                {blockSummary(block)}
                              </span>
                              {tightBlocks.includes(block.id) && (
                                <span
                                  className="shrink-0 rounded-full bg-clay-soft px-2 py-0.5 text-[10px] font-bold text-clay-deep"
                                  title={c.tightFit}
                                >
                                  {c.tightFit}
                                </span>
                              )}
                            </p>
                            <p
                              dir="rtl"
                              lang="ar"
                              translate="no"
                              spellCheck={false}
                              className="mt-0.5 line-clamp-2 font-display text-sm leading-6 text-muted"
                            >
                              {blockBody(block)}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col gap-1">
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => send({ type: 'move', id: block.id, delta: -1 })}
                                disabled={index === 0}
                                aria-label={c.blockMoveUp}
                                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-line/80 text-xs text-muted hover:text-accent disabled:opacity-35 ${FOCUS_RING}`}
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                onClick={() => send({ type: 'move', id: block.id, delta: 1 })}
                                disabled={index === blocks.length - 1}
                                aria-label={c.blockMoveDown}
                                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-line/80 text-xs text-muted hover:text-accent disabled:opacity-35 ${FOCUS_RING}`}
                              >
                                ↓
                              </button>
                            </div>
                            <div className="flex gap-1">
                              {block.kind === 'custom' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingId(block.id)
                                    setEditText(block.text)
                                    setEditAttr(block.attribution)
                                  }}
                                  aria-label={c.blockEdit}
                                  className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-line/80 text-[11px] text-muted hover:text-accent ${FOCUS_RING}`}
                                >
                                  ✎
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => send({ type: 'remove', id: block.id })}
                                aria-label={c.blockRemove}
                                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-line/80 text-xs text-muted hover:text-red-700 ${FOCUS_RING}`}
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ol>
            )}
          </section>

          {/* Quick Customize — lightweight high-value controls */}
          <section
            aria-labelledby="card-studio-customize"
            className="space-y-3 rounded-2xl border border-line/70 bg-surface/35 p-4"
          >
            <h2 id="card-studio-customize" className="text-xs font-semibold text-ink">
              {c.customizeTitle}
            </h2>
            <div className="flex flex-wrap gap-3">
              <Segmented
                label={c.fontSizeLabel}
                value={(style.fontScale ?? 'md') as FontScale}
                onChange={(fontScale) => setStyle({ ...style, fontScale })}
                options={[
                  { value: 'sm', label: c.fontSizeSm },
                  { value: 'md', label: c.fontSizeMd },
                  { value: 'lg', label: c.fontSizeLg },
                ]}
              />
              <Segmented
                label={c.fontStyleLabel}
                value={(style.fontOverride ?? 'template') as FontOverride}
                onChange={(fontOverride) => setStyle({ ...style, fontOverride })}
                options={[
                  { value: 'template', label: c.fontStyleTemplate },
                  { value: 'body', label: c.fontStyleNaskh },
                  { value: 'display', label: c.fontStyleDisplay },
                ]}
              />
            </div>

            <label className="block text-[11px] font-semibold text-muted">
              {c.signatureLabel}
              <input
                value={style.signature ?? ''}
                onChange={(event) =>
                  setStyle({ ...style, signature: event.target.value.slice(0, 80) })
                }
                placeholder={c.signaturePlaceholder}
                dir="auto"
                className={`${inputClasses} mt-1`}
              />
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={showFooter}
                onChange={(e) => setStyle({ ...style, showFooter: e.target.checked })}
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
              <span>{c.showFooterLabel}</span>
            </label>
          </section>
        </Workspace.Pane>

        {/* Stage — Text Picker */}
        <Workspace.Pane id="stage">
          <TextPicker
            blocks={blocks}
            digits={style.digits}
            quran={quran}
            quranErrors={quranErrors}
            ensureSurah={ensureSurah}
            onOffer={offer}
            onRemove={(id) => send({ type: 'remove', id })}
            onStatus={flash}
            newBlockId={newBlockId}
          />
        </Workspace.Pane>

        {/* Inspector — Live Preview + Size + Share-First Actions + Visual Template Strip + Folded Advanced */}
        <Workspace.Pane id="inspector" className="space-y-4">
          {/* 1. Hero Live Preview */}
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="card-studio-preview" className="text-sm font-semibold text-ink">
                {c.previewTitle}
                {currentTemplate && (
                  <span className="ms-2 text-xs font-normal text-muted">
                    {locale === 'ar' ? currentTemplate.nameAr : currentTemplate.nameEn}
                  </span>
                )}
              </h2>
              <div className="flex items-center gap-2">
                {preview && (
                  <span dir="ltr" className="font-mono-ui text-[10px] text-muted">
                    {formatBytes(preview.size)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  disabled={!preview}
                  data-testid="button-expand-preview"
                  aria-label={c.expandPreview}
                  className={`shrink-0 cursor-pointer rounded-full border border-line/80 px-2.5 py-1 text-[10px] font-bold text-muted hover:border-accent/40 hover:text-accent disabled:opacity-40 ${FOCUS_RING}`}
                >
                  ⤢
                </button>
              </div>
            </div>

            <div className="relative mt-2 flex min-h-[220px] max-h-[44vh] items-center justify-center rounded-2xl bg-surface/40 p-2">
              {previewBusy && !preview && (
                <p className="py-10 text-center text-sm text-muted" role="status">
                  {c.previewRendering}
                </p>
              )}
              {previewError && (
                <p
                  className="rounded-xl border border-clay/50 bg-clay-soft/60 px-4 py-3 text-center text-xs leading-5 text-clay-deep"
                  role="alert"
                >
                  {previewError === 'overflow' ? c.previewOverflow : c.previewFailed}
                </p>
              )}
              {!previewBusy && !previewError && !preview && (
                <p className="rounded-xl border border-dashed border-line/80 px-4 py-8 text-center text-xs text-muted">
                  {c.previewEmpty}
                </p>
              )}
              {!previewError && preview && (
                <div className="relative flex max-h-full min-w-0 flex-col items-center">
                  {illegible && (
                    <p
                      className="mb-2 rounded-xl border border-clay/50 bg-clay-soft/60 px-3 py-1.5 text-[11px] leading-5 text-clay-deep"
                      role="note"
                    >
                      {c.previewIllegible}
                    </p>
                  )}
                  <div className="relative flex max-h-[40vh] min-w-0 items-center justify-center">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      aria-label={c.expandPreview}
                      className={`max-h-[40vh] max-w-full cursor-zoom-in rounded-xl border-0 bg-transparent p-0 ${FOCUS_RING}`}
                    >
                      <img
                        src={preview.url}
                        alt={resolved?.map((b) => b.citation).join(' · ') ?? ''}
                        className={`max-h-[40vh] w-auto max-w-full rounded-xl border border-line/70 object-contain shadow-card transition-opacity duration-150 ${
                          previewBusy ? 'opacity-65' : 'opacity-100'
                        }`}
                      />
                    </button>
                    {previewBusy && (
                      <span
                        role="status"
                        className="pointer-events-none absolute rounded-full border border-line/80 bg-paper/90 px-3 py-1 text-[11px] font-semibold text-ink shadow-card backdrop-blur-sm"
                      >
                        {c.previewRendering}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 2. Frame Size Pills + Share-First Actions */}
          <div className="space-y-3">
            <Segmented
              label={c.frameLabel}
              value={style.frame}
              onChange={(frame) => setStyle({ ...style, frame })}
              options={[
                { value: 'square' as FrameId, label: c.frameSquare, hint: c.frameSquareHint },
                { value: 'portrait' as FrameId, label: c.framePortrait, hint: c.framePortraitHint },
                { value: 'story' as FrameId, label: c.frameStory, hint: c.frameStoryHint },
              ]}
            />

            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                onClick={() => void download()}
                disabled={!canExport || downloading}
                className="flex-1 px-4 py-2.5 text-xs"
              >
                {downloading ? c.previewRendering : c.downloadImage}
              </Button>
              {canShareFiles && (
                <Button
                  variant="outline"
                  onClick={() => void shareCardImage()}
                  disabled={!canExport || sharing}
                  className="px-4 py-2.5 text-xs"
                >
                  {sharing ? c.previewRendering : c.shareImage}
                </Button>
              )}
              {canCopyImage && (
                <Button
                  variant="outline"
                  onClick={() => void copyCardImage()}
                  disabled={!canExport || copyingImage}
                  className="px-3.5 py-2.5 text-xs"
                >
                  {copyingImage ? c.previewRendering : c.copyImage}
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() =>
                  resolved && void copyText(buildTextExport(resolved, renderedFooter))
                }
                disabled={!resolved || resolved.length === 0}
                className="px-3.5 py-2.5 text-xs"
              >
                {c.copyText}
              </Button>
            </div>
          </div>

          {/* 3. Visual Template Strip (right under the preview!) */}
          <section aria-labelledby="card-studio-design" className="border-t border-line/60 pt-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="card-studio-design" className="text-xs font-semibold text-ink">
                {c.designTitle}
              </h2>
            </div>

            <div
              role="group"
              aria-label={c.templateLabel}
              className="mt-2 flex gap-1.5 overflow-x-auto pb-1"
            >
              {(
                [
                  ['all', c.tplFamilyAll],
                  ['minimal', c.tplFamilyMinimal],
                  ['night', c.tplFamilyNight],
                  ['parchment', c.tplFamilyParchment],
                  ['calligraphic', c.tplFamilyCalligraphic],
                ] as const
              ).map(([fam, label]) => (
                <button
                  key={fam}
                  type="button"
                  aria-pressed={tplFamily === fam}
                  onClick={() => setTplFamily(fam)}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${FOCUS_RING} ${
                    tplFamily === fam
                      ? 'border-accent bg-accent text-paper'
                      : 'border-line/80 bg-surface/70 text-muted hover:border-accent/40 hover:text-accent'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div
              className="mt-2.5 grid max-h-[260px] grid-cols-3 gap-2 overflow-y-auto pe-1"
              role="group"
              aria-label={c.templateLabel}
            >
              {filteredTemplates.map((template) => {
                const active = style.template === template.id
                return (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => setStyle({ ...style, template: template.id })}
                    aria-pressed={active}
                    className={`cursor-pointer overflow-hidden rounded-xl border text-start transition-all ${FOCUS_RING} ${
                      active
                        ? 'border-accent ring-2 ring-accent/30'
                        : 'border-line/70 hover:border-accent/40'
                    }`}
                  >
                    {thumbnails[template.id] ? (
                      <img
                        src={thumbnails[template.id]}
                        alt=""
                        aria-hidden="true"
                        className="aspect-square w-full object-cover"
                      />
                    ) : (
                      <span className="flex aspect-square w-full items-center justify-center bg-surface/60 text-[10px] text-muted">
                        …
                      </span>
                    )}
                    <span className="block truncate px-1.5 py-1 text-[10px] font-semibold text-ink">
                      {locale === 'ar' ? template.nameAr : template.nameEn}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* 4. Folded Advanced, Print, Batch, Project & Provenance */}
          <details
            className="group rounded-2xl border border-line/70"
            data-testid="details-advanced"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-xs font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              <span>{c.advancedOptions}</span>
              <span
                aria-hidden="true"
                className="shrink-0 text-xs text-muted transition-transform group-open:rotate-180"
              >
                ▾
              </span>
            </summary>

            <div className="space-y-4 border-t border-line/60 px-4 py-4">
              {/* Format, Quality, Layout, Digits */}
              <div className="flex flex-wrap gap-3">
                <Segmented
                  label={c.formatLabel}
                  value={style.format}
                  onChange={(format) => setStyle({ ...style, format: format as ImageFormat })}
                  options={[
                    { value: 'png', label: c.formatPng },
                    { value: 'jpeg', label: c.formatJpeg },
                    { value: 'webp', label: c.formatWebp },
                  ]}
                />
                <Segmented
                  label={c.resolutionLabel}
                  value={style.resolution}
                  onChange={(resolution) =>
                    setStyle({ ...style, resolution: resolution as ImageResolution })
                  }
                  options={[
                    { value: 'full', label: c.resFull },
                    { value: 'compact', label: c.resCompact },
                  ]}
                />
                <Segmented
                  label={c.layoutLabel}
                  value={style.layout ?? 'template'}
                  onChange={(value) =>
                    setStyle({
                      ...style,
                      layout: value === 'template' ? null : (value as 'classic' | 'feature'),
                    })
                  }
                  options={[
                    { value: 'template', label: c.layoutFollow },
                    { value: 'classic', label: c.layoutEven },
                    { value: 'feature', label: c.layoutFeatured },
                  ]}
                />
                <Segmented
                  label={c.digitsLabel}
                  value={style.digits}
                  onChange={(digits) => setStyle({ ...style, digits: digits as Digits })}
                  options={[
                    { value: 'latn', label: c.digitsLatn },
                    { value: 'arab', label: c.digitsArab },
                  ]}
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={includeQr}
                  onChange={(e) => setIncludeQr(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-accent)]"
                />
                <span>
                  {c.verifyQr}
                  <span className="block text-[10px] text-muted">{c.verifyQrHint}</span>
                </span>
              </label>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={() => void copyText(shareUrl(locale, doc))}
                  disabled={!resolved || resolved.length === 0}
                  className="px-3.5 py-2 text-xs"
                >
                  {c.copyLink}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void runBatch()}
                  disabled={!resolved || resolved.length < 1 || batchBusy}
                  className="px-3.5 py-2 text-xs"
                >
                  {batchBusy ? c.previewRendering : c.batchRun}
                </Button>
              </div>

              {/* Print */}
              <div className="border-t border-line/60 pt-3">
                <h3 className="text-xs font-semibold text-ink">{c.printTitle}</h3>
                <div className="mt-2 flex flex-wrap items-end gap-3">
                  <Segmented
                    label={c.printPaper}
                    value={printPaper}
                    onChange={(paper) => setPrintPaper(paper)}
                    options={[
                      { value: 'a5', label: c.paperA5 },
                      { value: 'a4', label: c.paperA4 },
                    ]}
                  />
                  <Button
                    variant="outline"
                    onClick={() => void printSheet()}
                    disabled={!resolved || resolved.length === 0}
                    className="px-3.5 py-2 text-xs"
                  >
                    {c.printRun}
                  </Button>
                </div>
              </div>

              {/* Project Save / Open & Local Storage Opt-in */}
              <div className="space-y-2.5 border-t border-line/60 pt-3">
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={saveProject} className="px-3 py-1.5 text-xs">
                    {c.projectSave}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => fileRef.current?.click()}
                    className="px-3 py-1.5 text-xs"
                  >
                    {c.projectOpen}
                  </Button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) void openProject(file)
                      event.target.value = ''
                    }}
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
                  <input
                    id="card-studio-autosave"
                    type="checkbox"
                    checked={autosave}
                    onChange={(e) => setAutosave(e.target.checked)}
                    className="h-4 w-4 accent-[var(--color-accent)]"
                  />
                  <span>{c.saveOnDevice}</span>
                </label>
              </div>

              {/* Provenance */}
              <div className="border-t border-line/60 pt-3">
                <h3 className="text-xs font-semibold text-ink">{c.provenanceTitle}</h3>
                <p className="mt-1 text-[11px] leading-5 text-muted">{c.provenanceNote}</p>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {usedDatasets.length === 0 && (
                    <li className="text-xs text-muted">{c.previewEmpty}</li>
                  )}
                  {usedDatasets.map(
                    (dataset) =>
                      dataset && (
                        <li
                          key={dataset.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-ink">
                            {locale === 'ar' ? dataset.nameAr : dataset.name}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span dir="ltr" className="font-mono-ui text-[10px] text-muted">
                              {dataset.version}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                dataset.review.state === 'verified'
                                  ? 'bg-accent-soft text-accent'
                                  : 'bg-clay-soft text-clay-deep'
                              }`}
                            >
                              {reviewLabel(dataset.review.state)}
                            </span>
                          </span>
                        </li>
                      ),
                  )}
                </ul>
              </div>
            </div>
          </details>
        </Workspace.Pane>
      </Workspace>

      {mounted && printImage
        ? createPortal(
            <div id="card-studio-print-portal">
              <style>{printStyles(printModel(printPaper))}</style>
              <div className="cs-print-sheet">
                <img className="cs-print-image" src={printImage} alt="" />
                {renderedFooter && <p className="cs-print-note">{renderedFooter}</p>}
                <p className="cs-print-note">{c.printVerifyNote}</p>
              </div>
            </div>,
            document.body,
          )
        : null}

      <dialog
        ref={expandRef}
        onClose={() => setPreviewOpen(false)}
        aria-label={c.previewTitle}
        className="m-auto max-h-[92vh] w-[min(920px,94vw)] rounded-3xl border border-line/70 bg-paper p-5 backdrop:bg-ink/40"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">{c.previewTitle}</h2>
          <button
            type="button"
            onClick={() => setPreviewOpen(false)}
            data-testid="button-close-preview"
            className={`cursor-pointer rounded-full border border-line/80 px-3 py-1 text-xs font-bold text-muted hover:text-accent ${FOCUS_RING}`}
          >
            ✕
          </button>
        </div>
        <div className="mt-3 flex h-[78vh] items-center justify-center">
          {preview && (
            <img
              src={preview.url}
              alt={resolved?.map((b) => b.citation).join(' · ') ?? ''}
              className="max-h-full w-auto max-w-full rounded-2xl border border-line/70 object-contain shadow-float"
            />
          )}
        </div>
      </dialog>
    </>
  )
}
