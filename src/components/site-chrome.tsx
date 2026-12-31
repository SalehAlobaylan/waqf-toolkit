import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '@/i18n'
import { REPO_URL } from '@/lib/github'
import { switchLocalePath } from '@/lib/locale-path'
import { getTool, localizedTool, STATUS_ORDER, TOOLS } from '@/data/tools'
import { isAppSurface, toolPathFor } from '@/lib/surface'
import { useSavedTools } from '@/lib/saved-tools'
import { filterNavTools } from '@/lib/tool-search'
import { SaveButton } from './tool-card'
import { GithubIcon } from './github-icon'
import { MarkKnockout, MarkTile } from './logo'
import { ToolGlyph, ToolNavDrawer } from './tool-nav-drawer'
import { GlobeIcon, CloseIcon, StarIcon, ChevronDownIcon, SearchIcon } from './icons'

export const GITHUB_REPO_URL = REPO_URL

/** Active tools ordered usable-first for menus (archived entries live in the directory). */
const ACTIVE_MENU_TOOLS = TOOLS.filter((tool) => tool.status !== 'archived').sort((a, b) => {
  const rank = (status: string) => STATUS_ORDER.indexOf(status as never)
  return rank(a.status) - rank(b.status) || b.updatedAt.localeCompare(a.updatedAt)
})

export function StatusDot({ status }: { status: 'available' | 'experimental' | 'planned' | 'archived' }) {
  const dots: Record<string, string> = {
    available: 'bg-accent',
    experimental: 'bg-clay',
    planned: 'bg-muted',
    archived: 'bg-muted/60',
  }
  return (
    <span
      aria-hidden="true"
      className={`h-1.5 w-1.5 shrink-0 rounded-full ${dots[status]}`}
    />
  )
}

export function LogoMark({ compact = false }: { compact?: boolean }) {
  const { locale, t } = useI18n()
  return (
    <Link
      to="/$locale"
      params={{ locale }}
      className="group flex shrink-0 items-center gap-3"
    >
      <MarkTile
        className={`shrink-0 transition-transform duration-300 group-hover:-rotate-6 ${
          compact ? 'h-7 w-7' : 'h-9 w-9'
        }`}
        aria-hidden="true"
      />
      {compact ? null : (
        <span className="font-display text-lg font-semibold tracking-[-0.03em]">
          {t.site.wordmark}{' '}
          <span className="font-sans font-normal text-muted">/ {t.site.wordmarkSuffix}</span>
        </span>
      )}
    </Link>
  )
}

/** Morphing 3-line trigger that smoothly transforms between ≡ and ×. */
function MorphMenuIcon({ open }: { open: boolean }) {
  return (
    <span aria-hidden="true" className="relative flex h-5 w-5 flex-col items-center justify-center">
      <span
        className={`block h-[1.75px] w-4 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'translate-y-[1.75px] rotate-45' : '-translate-y-[4.5px]'
        }`}
      />
      <span
        className={`ms-0.5 block h-[1.75px] w-3 self-start rounded-full bg-current transition-[transform,opacity] duration-200 ease-out ${
          open ? 'scale-x-0 opacity-0' : 'scale-x-100 opacity-100'
        }`}
      />
      <span
        className={`block h-[1.75px] w-4 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? '-translate-y-[1.75px] -rotate-45' : 'translate-y-[4.5px]'
        }`}
      />
    </span>
  )
}

/** Tools ▾ dropdown: every active tool one click away from any page, with light search. */
function ToolsMenu({ currentSlug }: { currentSlug?: string }) {
  const { locale, t } = useI18n()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)
  const filteredTools = useMemo(
    () => filterNavTools(ACTIVE_MENU_TOOLS, query),
    [query],
  )

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        setQuery('')
      }
    }
    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((value) => {
            if (value) setQuery('')
            return !value
          })
        }}
        aria-expanded={open}
        aria-haspopup="true"
        data-testid="button-tools-menu"
        className={`flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm transition-colors ${
          open
            ? 'bg-accent-soft font-semibold text-accent'
            : 'text-muted hover:bg-line/60 hover:text-ink'
        }`}
      >
        {t.site.navTools}
        <ChevronDownIcon
          className={`h-3.5 w-3.5 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={t.site.navTools}
          className="absolute end-0 top-full z-50 mt-2 w-72 origin-top-end animate-[rise_0.22s_cubic-bezier(0.22,1,0.36,1)_both]"
        >
          <div className="glass-panel rounded-2xl border border-line/80 p-2">
          <div className="relative z-10 mb-1.5 flex items-center">
            <SearchIcon className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && filteredTools[0]) {
                  event.preventDefault()
                  const slug = filteredTools[0].slug
                  setOpen(false)
                  setQuery('')
                  navigate({ to: '/$locale/tools/$slug', params: { locale, slug } })
                }
              }}
              placeholder={t.site.navSearchPlaceholder}
              aria-label={t.site.navSearchPlaceholder}
              className="w-full rounded-xl border border-line/80 bg-surface/85 py-1.5 pe-7 ps-8 text-xs text-ink placeholder:text-muted/80 focus:border-accent/55 focus:bg-surface"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t.site.navClearSearch}
                className="absolute end-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted hover:text-ink"
              >
                <CloseIcon className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="relative z-10 max-h-[65vh] space-y-1 overflow-y-auto pe-0.5">
            {filteredTools.length === 0 ? (
              <p className="px-3 py-3 text-center text-xs text-muted">
                {t.site.navSearchEmpty}
              </p>
            ) : (
              (() => {
                const published = filteredTools.filter((item) => item.status === 'available')
                const labs = filteredTools.filter((item) => item.status === 'experimental')
                const renderItem = (tool: (typeof filteredTools)[number]) => {
                  const text = localizedTool(tool, locale)
                  const isCurrent = tool.slug === currentSlug
                  const isLab = tool.status === 'experimental'
                  return (
                    <Link
                      key={tool.slug}
                      to="/$locale/tools/$slug"
                      params={{ locale, slug: tool.slug }}
                      role="menuitem"
                      onClick={() => {
                        setOpen(false)
                        setQuery('')
                      }}
                      data-testid={`menu-tool-${tool.slug}`}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors ${
                        isCurrent
                          ? 'bg-accent-soft/80 font-semibold text-accent-strong'
                          : 'text-muted hover:bg-surface/90 hover:text-ink'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                          isCurrent
                            ? 'border-accent/30 bg-accent text-brand-cream'
                            : isLab
                              ? 'border-clay/30 bg-clay-soft/60 text-clay-deep'
                              : 'border-line/70 bg-paper/80 text-accent'
                        }`}
                      >
                        <ToolGlyph slug={tool.slug} className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium">{text.name}</span>
                      {isCurrent ? (
                        <span className="shrink-0 rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold text-accent-strong">
                          {t.site.navCurrentTool}
                        </span>
                      ) : isLab ? (
                        <span className="shrink-0 rounded-full bg-clay-soft px-1.5 py-0.5 text-[9px] font-semibold text-clay-deep">
                          {t.site.labsBadge}
                        </span>
                      ) : null}
                    </Link>
                  )
                }
                return (
                  <>
                    {published.length > 0 && (
                      <div className="space-y-0.5">
                        {labs.length > 0 && (
                          <p className="px-2.5 pb-0.5 pt-1 text-[10px] font-semibold text-muted">
                            {t.site.navPublishedGroup}
                          </p>
                        )}
                        {published.map(renderItem)}
                      </div>
                    )}
                    {labs.length > 0 && (
                      <div className={published.length > 0 ? 'space-y-0.5 border-t border-line/60 pt-1.5' : 'space-y-0.5'}>
                        <p className="flex items-center gap-1.5 px-2.5 pb-0.5 pt-0.5 text-[10px] font-semibold text-clay-deep">
                          <span className="h-1.5 w-1.5 rounded-full bg-clay" aria-hidden="true" />
                          {t.site.navLabsGroup}
                        </p>
                        {labs.map(renderItem)}
                      </div>
                    )}
                  </>
                )
              })()
            )}
          </div>
          <Link
            to="/$locale/tools"
            params={{ locale }}
            onClick={() => {
              setOpen(false)
              setQuery('')
            }}
            className="relative z-10 mt-1.5 block border-t border-line/70 px-3 pb-1 pt-2.5 text-xs font-semibold text-accent hover:underline"
          >
            {t.home.seeAllCount.replace('{count}', String(TOOLS.length))}
          </Link>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Site header.
 *
 * `app` swaps the marketing nav for a contextual one: on a tool page the
 * header carries the tool's identity and status, and the chrome shrinks from
 * 72px to 56px so the workspace gets the height back. The logo, the tools
 * dropdown, the locale switch and the menu all stay — nothing becomes
 * unreachable — but the "Contribute" link drops out of a header you are
 * already inside a tool.
 */
export function SiteHeader() {
  const { locale, t } = useI18n()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const navigate = useNavigate()
  const otherLocale = locale === 'en' ? 'ar' : 'en'
  const saved = useSavedTools()
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null)
  const menuOpen = menuOpenPath === pathname
  const [scrolled, setScrolled] = useState(false)
  const app = isAppSurface(pathname)
  const toolPath = toolPathFor(pathname)
  const tool = toolPath ? getTool(toolPath.slug) : undefined
  const toolText = tool ? localizedTool(tool, locale) : undefined

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // On the locale home the header starts transparent over the dawn hero
  // panel and gains its paper surface as soon as the page scrolls.
  const transparent = !app && pathname === `/${locale}` && !scrolled
  const height = app ? 'h-[var(--header-h-app)]' : 'h-[var(--header-h)]'

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${
        transparent
          ? 'border-transparent bg-transparent'
          : 'border-line/80 bg-paper/90 backdrop-blur-xl'
      }`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-30 focus:rounded-md focus:bg-surface focus:px-3 focus:py-1.5 focus:text-sm focus:shadow-card"
      >
        {t.common.skipToContent}
      </a>
      <div
        className={`mx-auto flex ${height} max-w-[var(--shell-w)] items-center justify-between gap-3 px-4 sm:px-5 lg:px-6`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <LogoMark compact={app} />
          {app && tool && toolText && (
            <span className="flex min-w-0 items-center gap-2 border-s border-line/70 ps-3">
              <StatusDot status={tool.status} />
              {/* On the app template the header IS the page heading: there is
                  deliberately no large h1 above the workspace. */}
              <h1 className="truncate text-sm font-semibold text-ink">
                {toolText.name}
              </h1>
              {tool.status === 'experimental' && (
                <span className="hidden shrink-0 rounded-full bg-clay-soft px-2 py-0.5 text-[10px] font-semibold text-clay-deep sm:inline-flex">
                  {t.site.labsBadge}
                </span>
              )}
              <SaveButton
                saved={saved.isSaved(tool.slug)}
                onToggle={() => saved.toggle(tool.slug)}
                slug={tool.slug}
                compact
              />
            </span>
          )}
        </div>
        <nav className="hidden items-center gap-1 md:flex" aria-label={t.site.mainNavLabel}>
          <ToolsMenu currentSlug={tool?.slug} />
          {!app && (
            <Link
              to="/$locale/contribute"
              params={{ locale }}
              className="rounded-full px-4 py-2 text-sm transition-colors"
              activeOptions={{ exact: false }}
              activeProps={{ className: 'bg-accent-soft font-semibold text-accent!' }}
              inactiveProps={{ className: 'text-muted hover:bg-line/60 hover:text-ink' }}
            >
              {t.site.navContribute}
            </Link>
          )}
          <Link
            to="/$locale/tools"
            params={{ locale }}
            search={{ filter: 'saved' }}
            data-testid="link-saved"
            className="ms-3 flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-muted transition-colors hover:border-accent/40 hover:text-accent"
          >
            <StarIcon className="h-3.5 w-3.5" />
            {t.site.savedNav}
            {saved.savedSlugs.length > 0 && (
              <span className="font-mono-ui text-[10px] text-clay">
                {saved.savedSlugs.length}
              </span>
            )}
          </Link>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label={t.site.navGithub}
            className="ms-1 flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-line/60 hover:text-ink"
          >
            <GithubIcon className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={() =>
              navigate({ href: switchLocalePath(pathname, otherLocale) })
            }
            className="flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-line/60 hover:text-ink"
            aria-label={t.site.languageSwitchLabel}
          >
            <GlobeIcon className="h-3.5 w-3.5" />
            {t.site.languageSwitch}
          </button>
        </nav>
        <button
          type="button"
          onClick={() => setMenuOpenPath(menuOpen ? null : pathname)}
          className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-colors md:hidden ${
            menuOpen
              ? 'border-accent/35 bg-accent-soft text-accent'
              : 'border-transparent text-muted hover:bg-line/60 hover:text-ink'
          }`}
          aria-label={t.common.toggleNav}
          aria-expanded={menuOpen}
          data-testid="button-mobile-menu"
        >
          <MorphMenuIcon open={menuOpen} />
        </button>
      </div>

      <ToolNavDrawer
        open={menuOpen}
        onClose={() => setMenuOpenPath(null)}
        tools={ACTIVE_MENU_TOOLS}
        currentSlug={tool?.slug}
        pathname={pathname}
        savedSlugs={saved.savedSlugs}
      />
    </header>
  )
}

export function SiteFooter() {
  const { locale, t } = useI18n()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const navigate = useNavigate()

  // The footer is the one solid brand surface on the site, so it runs on the
  // logo's own green and carries the knockout mark. Everything inside it is
  // stepped down from cream so the block never fights the page above it.
  return (
    <footer className="relative z-10 bg-brand-forest text-brand-cream">
      <div className="mx-auto grid max-w-[var(--shell-w)] gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
        <div>
          <div className="flex items-center gap-3">
            <MarkKnockout className="h-10 w-10 shrink-0" aria-hidden="true" />
            <span className="font-display text-lg font-semibold tracking-[-0.03em]">
              {t.site.wordmark}
            </span>
          </div>
          <p className="mt-5 max-w-xs text-sm leading-6 text-brand-cream/70">
            {t.site.tagline}
          </p>
        </div>

        <nav aria-label={t.site.footerExploreTitle}>
          <p className="eyebrow text-brand-olive">{t.site.footerExploreTitle}</p>
          <div className="mt-4 grid gap-3 text-sm text-brand-cream/85">
            <Link
              to="/$locale/tools"
              params={{ locale }}
              className="transition-colors hover:text-brand-olive"
            >
              {t.directory.title}
            </Link>
            <Link
              to="/$locale/contribute"
              params={{ locale }}
              className="transition-colors hover:text-brand-olive"
            >
              {t.contribute.title}
            </Link>
          </div>
        </nav>

        <div>
          <p className="eyebrow text-brand-olive">{t.home.principlesTitle}</p>
          <div className="mt-4 grid gap-3 text-sm text-brand-cream/70">
            <span>{t.home.principle1Title}</span>
            <span>{t.home.principle3Title}</span>
            <span>{t.home.principle4Title}</span>
          </div>
        </div>

        <div>
          <p className="eyebrow text-brand-olive">{t.site.footerLanguagesTitle}</p>
          <div className="mt-4 flex items-center gap-2 text-sm text-brand-cream/85">
            <GlobeIcon className="h-4 w-4 text-brand-olive" />
            <button
              type="button"
              onClick={() => navigate({ href: switchLocalePath(pathname, 'en') })}
              aria-current={locale === 'en' ? 'true' : undefined}
              className={`cursor-pointer transition-colors hover:text-brand-olive ${
                locale === 'en'
                  ? 'font-semibold text-brand-cream underline underline-offset-4'
                  : 'text-brand-cream/75'
              }`}
            >
              English
            </button>
            <span className="text-brand-cream/50">/</span>
            <button
              type="button"
              onClick={() => navigate({ href: switchLocalePath(pathname, 'ar') })}
              aria-current={locale === 'ar' ? 'true' : undefined}
              className={`cursor-pointer transition-colors hover:text-brand-olive ${
                locale === 'ar'
                  ? 'font-semibold text-brand-cream underline underline-offset-4'
                  : 'text-brand-cream/75'
              }`}
            >
              العربية
            </button>
          </div>
        </div>
      </div>
      <div className="mx-auto flex max-w-[var(--shell-w)] flex-col gap-2 border-t border-brand-cream/12 px-5 py-5 text-xs text-brand-cream/55 sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <span>{t.site.footerNoteShort}</span>
        <span className="font-mono-ui">{t.site.footerTaglineShort}</span>
      </div>
    </footer>
  )
}
