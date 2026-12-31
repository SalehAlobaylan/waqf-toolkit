import { Link, useNavigate } from '@tanstack/react-router'
import { createPortal } from 'react-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { TouchEvent } from 'react'
import { useI18n } from '@/i18n'
import { REPO_URL } from '@/lib/github'
import { switchLocalePath } from '@/lib/locale-path'
import { localizedTool, TOOLS, type Tool } from '@/data/tools'
import { filterNavTools } from '@/lib/tool-search'
import { GithubIcon } from './github-icon'
import { MarkTile } from './logo'
import {
  ArrowRightIcon,
  BookOpenIcon,
  CalendarCrescentIcon,
  CardFrameIcon,
  CloseIcon,
  CompassIcon,
  GlobeIcon,
  LayersIcon,
  ScaleIcon,
  SearchIcon,
  SparklesIcon,
  StarIcon,
  SunHorizonIcon,
} from './icons'

/** Semantic icon for each runnable tool so scanning the switcher is instant. */
export function ToolGlyph({ slug, className = 'h-4 w-4' }: { slug: string; className?: string }) {
  switch (slug) {
    case 'prayer-times-widget':
      return <SunHorizonIcon className={className} />
    case 'qibla-finder':
      return <CompassIcon className={className} />
    case 'hijri-converter':
      return <CalendarCrescentIcon className={className} />
    case 'zakat-calculator':
      return <ScaleIcon className={className} />
    case 'adhkar-companion':
      return <BookOpenIcon className={className} />
    case 'card-studio':
      return <CardFrameIcon className={className} />
    default:
      return <SparklesIcon className={className} />
  }
}

type ToolNavDrawerProps = {
  open: boolean
  onClose: () => void
  tools: Tool[]
  currentSlug?: string
  pathname: string
  savedSlugs: string[]
}

/**
 * Floating liquid-glass tool switcher drawer anchored to the menu-button edge
 * (left in RTL Arabic, right in LTR English). Supports choreographed spring
 * enter/exit motion, staggered tool cards, touch swipe-to-dismiss, saved
 * quick-hop pills, and lightweight bilingual instant search.
 */
export function ToolNavDrawer({
  open,
  onClose,
  tools,
  currentSlug,
  pathname,
  savedSlugs,
}: ToolNavDrawerProps) {
  const { locale, t } = useI18n()
  const navigate = useNavigate()
  const otherLocale = locale === 'en' ? 'ar' : 'en'

  const [rendered, setRendered] = useState(open)
  const [entered, setEntered] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)

  if (open && !rendered) {
    setRendered(true)
  }

  const visible = open && entered

  const searchInputRef = useRef<HTMLInputElement>(null)
  const touchStartRef = useRef<{ x: number; y: number; locked: 'x' | 'y' | null } | null>(null)

  // Manage enter/exit animation frames so open & close transitions run cleanly.
  useEffect(() => {
    if (open) {
      let raf2 = 0
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setEntered(true))
      })
      return () => {
        cancelAnimationFrame(raf1)
        if (raf2) cancelAnimationFrame(raf2)
      }
    }
    const timer = window.setTimeout(() => {
      setRendered(false)
      setEntered(false)
      setQuery('')
      setActiveIndex(0)
      setDragX(0)
      setDragging(false)
    }, 280)
    return () => window.clearTimeout(timer)
  }, [open])

  // Lock page scroll while the floating drawer is open.
  useEffect(() => {
    if (!rendered) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [rendered])

  const filteredTools = useMemo(() => filterNavTools(tools, query), [tools, query])

  const savedTools = useMemo(
    () => tools.filter((tool) => savedSlugs.includes(tool.slug)),
    [tools, savedSlugs],
  )

  const clampedIndex =
    filteredTools.length === 0 ? -1 : Math.min(activeIndex, filteredTools.length - 1)

  // Global Escape handling when drawer is open.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (query) {
          setQuery('')
          setActiveIndex(0)
        } else {
          onClose()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, query, onClose])

  if (!rendered || typeof document === 'undefined') return null

  const isRtl = locale === 'ar'

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0]
    if (!touch) return
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, locked: null }
    setDragging(false)
  }

  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current
    const touch = event.touches[0]
    if (!start || !touch) return

    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y

    if (!start.locked) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      start.locked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
    }
    if (start.locked !== 'x') return

    // Only allow dragging toward the closing edge (left in RTL, right in LTR).
    const directed = isRtl ? Math.min(0, dx) : Math.max(0, dx)
    if (directed !== 0) {
      setDragging(true)
      setDragX(directed)
    }
  }

  const handleTouchEnd = () => {
    touchStartRef.current = null
    if (Math.abs(dragX) > 68) {
      setDragging(false)
      setDragX(0)
      onClose()
      return
    }
    setDragging(false)
    setDragX(0)
  }

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && filteredTools.length > 0) {
      event.preventDefault()
      setActiveIndex((prev) => (prev + 1) % filteredTools.length)
    } else if (event.key === 'ArrowUp' && filteredTools.length > 0) {
      event.preventDefault()
      setActiveIndex((prev) => (prev - 1 + filteredTools.length) % filteredTools.length)
    } else if (event.key === 'Enter' && clampedIndex >= 0) {
      const target = filteredTools[clampedIndex]
      if (!target) return
      event.preventDefault()
      onClose()
      navigate({
        to: '/$locale/tools/$slug',
        params: { locale, slug: target.slug },
      })
    }
  }

  const hasQuery = query.trim().length > 0

  return createPortal(
    <div
      className="fixed inset-0 z-50 md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t.site.mainNavLabel}
      data-testid="mobile-nav-drawer"
    >
      {/* Dimmed, softly blurred backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 bg-ink/25 backdrop-blur-[6px] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Floating liquid-glass drawer anchored to the menu-button edge (left in RTL, right in LTR).
          Outer wrapper owns `position: absolute` so `.glass-panel { position: relative }` cannot override it. */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={
          dragging
            ? { transform: `translate3d(${dragX}px, 0, 0)`, transition: 'none' }
            : undefined
        }
        className={`absolute inset-y-3 end-3 w-[min(336px,calc(100vw-24px))] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible
            ? 'translate-x-0 scale-100 opacity-100'
            : 'scale-[0.97] opacity-0 ltr:translate-x-[calc(100%+18px)] rtl:-translate-x-[calc(100%+18px)]'
        }`}
      >
        <div className="glass-panel flex h-full w-full flex-col overflow-hidden rounded-[28px] border border-line/85">
        {/* Top brand bar */}
        <div className="relative z-10 flex items-center justify-between gap-2 border-b border-line/65 px-4 pb-3 pt-3.5">
          <Link
            to="/$locale"
            params={{ locale }}
            onClick={onClose}
            className="flex min-w-0 items-center gap-2.5"
          >
            <MarkTile className="h-7 w-7 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <span className="block truncate font-display text-sm font-semibold tracking-[-0.02em] text-ink rtl:tracking-normal">
                {t.site.wordmark}{' '}
                <span className="font-sans font-normal text-muted">/ {t.site.wordmarkSuffix}</span>
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line/80 bg-surface/75 text-muted transition-colors hover:border-accent/40 hover:text-ink active:scale-95"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Light instant search */}
        <div className="relative z-10 px-3.5 pt-3">
          <div className="relative flex items-center">
            <SearchIcon className="pointer-events-none absolute start-3.5 h-4 w-4 text-muted" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder={t.site.navSearchPlaceholder}
              aria-label={t.site.navSearchPlaceholder}
              data-testid="mobile-nav-search"
              className="w-full rounded-2xl border border-line/85 bg-surface/85 py-2.5 pe-9 ps-10 text-sm text-ink placeholder:text-muted/80 transition-colors focus:border-accent/55 focus:bg-surface"
            />
            {hasQuery && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setActiveIndex(0)
                  searchInputRef.current?.focus()
                }}
                aria-label={t.site.navClearSearch}
                className="absolute end-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-line/60 hover:text-ink"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Saved quick-hop chips (when user has starred tools and isn't searching) */}
          {!hasQuery && savedTools.length > 0 && (
            <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-clay-soft/80 px-2 py-1 text-[10px] font-semibold text-clay-deep">
                <StarIcon filled className="h-3 w-3" />
                {t.site.savedNav}
              </span>
              {savedTools.map((tool) => {
                const text = localizedTool(tool, locale)
                const isCurrent = tool.slug === currentSlug
                return (
                  <Link
                    key={`saved-${tool.slug}`}
                    to="/$locale/tools/$slug"
                    params={{ locale, slug: tool.slug }}
                    onClick={onClose}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors active:scale-95 ${
                      isCurrent
                        ? 'border-accent/40 bg-accent-soft text-accent'
                        : 'border-line/80 bg-surface/80 text-ink hover:border-accent/35'
                    }`}
                  >
                    <ToolGlyph slug={tool.slug} className="h-3 w-3 text-accent" />
                    <span>{text.name}</span>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Scrollable staggered tool switcher */}
        <nav
          aria-label={t.site.navQuickSwitch}
          className="relative z-10 flex-1 overflow-y-auto px-3.5 py-3"
        >
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="eyebrow text-muted">{t.site.navQuickSwitch}</span>
            <span className="font-mono-ui text-[10px] text-muted">
              {hasQuery ? `${filteredTools.length}/${tools.length}` : tools.length}
            </span>
          </div>

          {filteredTools.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line/85 bg-surface/55 px-4 py-6 text-center">
              <p className="text-sm font-medium text-ink">{t.site.navSearchEmpty}</p>
              <Link
                to="/$locale/tools"
                params={{ locale }}
                onClick={onClose}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
              >
                {t.home.seeAllCount.replace('{count}', String(TOOLS.length))}
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            (() => {
              const published = filteredTools.filter((item) => item.status === 'available')
              const labs = filteredTools.filter((item) => item.status === 'experimental')
              const renderItem = (tool: Tool, index: number) => {
                const text = localizedTool(tool, locale)
                const isCurrent = tool.slug === currentSlug
                const isSaved = savedSlugs.includes(tool.slug)
                const isLab = tool.status === 'experimental'
                const isHighlighted = hasQuery && index === clampedIndex
                return (
                  <li
                    key={tool.slug}
                    style={{
                      transitionDelay: visible ? `${45 + Math.min(index, 6) * 28}ms` : '0ms',
                    }}
                    className={`transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                    }`}
                  >
                    <Link
                      to="/$locale/tools/$slug"
                      params={{ locale, slug: tool.slug }}
                      onClick={onClose}
                      data-testid={`mobile-menu-tool-${tool.slug}`}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`group flex items-center gap-3 rounded-2xl border px-3 py-2.5 transition-all duration-200 active:scale-[0.98] ${
                        isCurrent
                          ? 'border-accent/40 bg-accent-soft/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]'
                          : isHighlighted
                            ? 'border-accent/35 bg-surface shadow-card'
                            : 'border-transparent bg-surface/65 hover:border-line/90 hover:bg-surface'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${
                          isCurrent
                            ? 'border-accent/30 bg-accent text-brand-cream'
                            : isLab
                              ? 'border-clay/30 bg-clay-soft/60 text-clay-deep'
                              : 'border-line/80 bg-paper/90 text-accent'
                        }`}
                      >
                        <ToolGlyph slug={tool.slug} className="h-[18px] w-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`truncate text-sm font-semibold ${
                              isCurrent ? 'text-accent-strong' : 'text-ink'
                            }`}
                          >
                            {text.name}
                          </span>
                          {isSaved && (
                            <StarIcon
                              filled
                              className="h-3 w-3 shrink-0 text-clay"
                            />
                          )}
                          {isLab && !isCurrent && (
                            <span className="shrink-0 rounded-full bg-clay-soft px-1.5 py-0.5 text-[9px] font-semibold text-clay-deep">
                              {t.site.labsBadge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[11px] leading-4 text-muted">
                          {text.shortDescription}
                        </p>
                      </div>
                      {isCurrent ? (
                        <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent-strong">
                          {t.site.navCurrentTool}
                        </span>
                      ) : (
                        <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-muted/60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-accent rtl:group-hover:-translate-x-0.5" />
                      )}
                    </Link>
                  </li>
                )
              }
              return (
                <div className="space-y-3">
                  {published.length > 0 && (
                    <div>
                      {labs.length > 0 && (
                        <p className="mb-1.5 px-1 text-[10px] font-semibold text-muted">
                          {t.site.navPublishedGroup} ({published.length})
                        </p>
                      )}
                      <ul className="space-y-1.5">
                        {published.map((tool, i) => renderItem(tool, i))}
                      </ul>
                    </div>
                  )}
                  {labs.length > 0 && (
                    <div className={published.length > 0 ? 'border-t border-line/60 pt-2.5' : ''}>
                      <p className="mb-1.5 flex items-center gap-1.5 px-1 text-[10px] font-semibold text-clay-deep">
                        <span className="h-1.5 w-1.5 rounded-full bg-clay" aria-hidden="true" />
                        {t.site.navLabsGroup} ({labs.length})
                      </p>
                      <ul className="space-y-1.5">
                        {labs.map((tool, i) => renderItem(tool, published.length + i))}
                      </ul>
                    </div>
                  )}
                </div>
              )
            })()
          )}
        </nav>

        {/* Pinned bottom utility dock */}
        <div className="relative z-10 border-t border-line/65 bg-surface/65 px-3.5 py-3">
          <div className="grid grid-cols-2 gap-1.5">
            <Link
              to="/$locale/tools"
              params={{ locale }}
              onClick={onClose}
              className="flex items-center justify-center gap-2 rounded-xl border border-line/80 bg-surface/85 px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent/40 hover:text-accent"
            >
              <LayersIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span className="truncate">{t.site.navTools}</span>
              <span className="font-mono-ui text-[10px] text-muted">{TOOLS.length}</span>
            </Link>
            <Link
              to="/$locale/tools"
              params={{ locale }}
              search={{ filter: 'saved' }}
              onClick={onClose}
              data-testid="link-saved-mobile"
              className="flex items-center justify-center gap-2 rounded-xl border border-line/80 bg-surface/85 px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent/40 hover:text-accent"
            >
              <StarIcon className="h-3.5 w-3.5 shrink-0 text-clay" />
              <span className="truncate">{t.site.savedNav}</span>
              {savedSlugs.length > 0 && (
                <span className="font-mono-ui text-[10px] text-clay">{savedSlugs.length}</span>
              )}
            </Link>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Link
                to="/$locale/contribute"
                params={{ locale }}
                onClick={onClose}
                className="rounded-full px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-line/50 hover:text-ink"
              >
                {t.site.navContribute}
              </Link>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                onClick={onClose}
                aria-label={t.site.navGithub}
                className="flex h-7 w-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-line/50 hover:text-ink"
              >
                <GithubIcon className="h-3.5 w-3.5" />
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose()
                navigate({ href: switchLocalePath(pathname, otherLocale) })
              }}
              aria-label={t.site.languageSwitchLabel}
              className="flex cursor-pointer items-center gap-1.5 rounded-full border border-line/80 bg-surface/90 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-accent/40 hover:text-accent"
            >
              <GlobeIcon className="h-3.5 w-3.5 text-accent" />
              {t.site.languageSwitch}
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
