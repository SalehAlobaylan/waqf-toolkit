import { Link } from '@tanstack/react-router'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { useI18n } from '@/i18n'
import type { PaneId, ToolLayout as WorkspaceLayout } from '@/lib/panes'
import { CloseIcon, SlidersIcon } from './icons'

export type ButtonVariant = 'primary' | 'outline' | 'muted' | 'ghost'

const buttonStyles: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-paper shadow-card hover:bg-accent-strong hover:-translate-y-0.5',
  outline:
    'border border-line/80 bg-surface/60 text-ink backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] hover:border-accent/40 hover:text-accent',
  muted: 'bg-[hsl(42_20%_89%)] text-ink hover:brightness-95',
  ghost: 'bg-transparent text-muted hover:bg-line/40 hover:text-ink',
}

export const buttonShape =
  'inline-flex items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-45'

export function Button({
  children,
  variant = 'primary',
  className = '',
  ...rest
}: {
  children: ReactNode
  variant?: ButtonVariant
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={`${buttonShape} ${buttonStyles[variant]} ${className}`} {...rest}>
      {children}
    </button>
  )
}

export function ButtonLink({
  children,
  href,
  variant = 'primary',
  className = '',
  external = false,
  ...rest
}: {
  children: ReactNode
  href: string
  variant?: ButtonVariant
  className?: string
  external?: boolean
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const styles = `${buttonShape} ${buttonStyles[variant]} ${className}`
  if (external || href.startsWith('#') || href.startsWith('http')) {
    return (
      <a
        href={href}
        className={styles}
        {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
        {...rest}
      >
        {children}
      </a>
    )
  }
  return (
    <Link to={href} className={styles} {...rest}>
      {children}
    </Link>
  )
}

export function Card({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`glass-card rounded-2xl border border-line/70 ${className}`}>
      {children}
    </div>
  )
}

/** Mono micro-label in the primary green — no decoration. */
export function Eyebrow({
  children,
  tone = 'accent',
  className = '',
}: {
  children: ReactNode
  tone?: 'accent' | 'olive' | 'muted'
  className?: string
}) {
  const tones = {
    accent: 'text-accent',
    olive: 'text-olive',
    muted: 'text-muted',
  }
  return <p className={`eyebrow ${tones[tone]} ${className}`}>{children}</p>
}

/**
 * Small bordered info tile with an icon, a title, and a line of body copy.
 * `dark` renders it on forest-green surfaces.
 */
export function InfoCard({
  icon,
  title,
  body,
  dark = false,
  className = '',
}: {
  icon: ReactNode
  title: ReactNode
  body: ReactNode
  dark?: boolean
  className?: string
}) {
  return (
    <div
      className={`rounded-2xl border p-5 ${
        dark
          ? 'border-forest-border bg-forest-accent/45'
          : 'glass-card border-line/70'
      } ${className}`}
    >
      <div className={dark ? 'text-olive' : 'text-accent'}>{icon}</div>
      <h3 className="mt-6 text-sm font-semibold">{title}</h3>
      <p
        className={`mt-2 text-xs leading-5 ${
          dark ? 'text-paper/60' : 'text-muted'
        }`}
      >
        {body}
      </p>
    </div>
  )
}

export const inputClasses =
  'w-full rounded-xl border border-line/80 bg-surface/70 px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-accent focus:ring-4 focus:ring-accent/10'

/* ---------------------------------------------------------------------------
   Workspace — the pane frame for the app template.

   The shell owns *space* (width, height, scroll ownership). A tool owns
   *arrangement* (which regions it has, and what goes in them). That split is
   the whole design: before it, the shell implicitly owned arrangement too, by
   refusing the tool any horizontal room.

   Below `lg` the panes simply stack in DOM source order and the window scrolls.
   At `lg` (`1024px–1279px`), when a 3-pane workspace defers one rail until `xl`,
   an accessible slide-over drawer lets laptop users reach that pane without
   squishing the primary stage.

   Each pane is a `@container`. Without that, every `sm:grid-cols-3` inside a
   tool fires on the VIEWPORT and lands in a 300px rail: 90px-wide fields and
   65px-wide thumbnails. Internal grids must use `@lg:`/`@2xl:` style
   container variants so they respond to the pane.

   The grid tracks are derived from the `panes` array, which is also the DOM
   order a tool must render in. Deriving both from one list is what keeps
   auto-placement from quietly disagreeing with the declaration.
--------------------------------------------------------------------------- */

const paneSurface = 'min-w-0 min-h-0 bg-[var(--surface-pane)]'

/**
 * Trailing-edge divider per pane, in LOGICAL properties so `dir="rtl"`
 * mirrors for free. `grid-cols-*` is physical, so a tool's first pane lands
 * on the right in Arabic — which is the start side, and the correct
 * convention. Never use `left-`/`right-` inside a workspace.
 */
const paneDivider: Record<PaneId, string> = {
  panel: 'border-b border-line/70 lg:border-b-0 lg:border-e',
  stage: 'border-b border-line/70',
  inspector: 'border-b border-line/70 xl:border-s',
}

/**
 * Grid templates per pane combination, keyed by declared order plus the
 * `wide`/`defer` choices.
 *
 * These are written out in full rather than assembled from fragments on
 * purpose: Tailwind extracts class names by scanning source text, so a
 * template literal like `lg:grid-cols-[${tracks}]` produces NO css at all —
 * the workspace would silently collapse to one column at every width. Any new
 * combination must be added here as a literal, and `lib/panes.test.ts` fails
 * the build if a declared layout has no entry.
 *
 * The middle pane takes the slack (`minmax(0,1fr)`); the other two take fixed
 * tracks, `wide` picking the larger of the two. Only three panes get a third
 * column, and `defer` decides which one waits for `xl` — deferring the wrong
 * pane is how you end up hiding the artifact on a 1024px screen.
 */
const WORKSPACE_GRID: Record<string, string> = {
  'stage,panel|-|-':
    'lg:grid-cols-[minmax(0,1fr)_var(--pane-w)]',
  'panel,stage|-|-':
    'lg:grid-cols-[var(--pane-w)_minmax(0,1fr)]',
  'stage,panel,inspector|-|inspector':
    'lg:grid-cols-[minmax(0,1fr)_var(--pane-w)] xl:grid-cols-[minmax(0,1fr)_var(--pane-w)_var(--pane-inspector-w)]',
  'panel,stage,inspector|-|inspector':
    'lg:grid-cols-[var(--pane-w)_minmax(0,1fr)] xl:grid-cols-[var(--pane-w)_minmax(0,1fr)_var(--pane-inspector-w)]',
  // Card Studio: the picker is the work, so it keeps the slack at every width
  // and the preview keeps a column. At `lg` the assembly rail is what gives way.
  'panel,stage,inspector|inspector|panel':
    'lg:grid-cols-[minmax(0,1fr)_var(--pane-preview-w)] xl:grid-cols-[var(--pane-w)_minmax(0,1fr)_var(--pane-preview-w)]',
}

/** Which pane waits for `xl` when the workspace has three. */
export function deferredPane(panes: readonly PaneId[], defer?: PaneId): PaneId | undefined {
  return panes.length > 2 ? (defer ?? 'inspector') : undefined
}

export function workspaceGridClasses(layout: WorkspaceLayout, bleed = false) {
  const { panes, wide } = layout
  const defer = deferredPane(panes, layout.defer)
  const key = `${panes.join(',')}|${wide ?? '-'}|${defer ?? '-'}`
  const grid =
    WORKSPACE_GRID[key] ??
    // Unreachable while every combination is a literal; a single column still
    // stacks correctly rather than rendering an unstyled grid.
    ''
  return [
    'tool-workspace grid min-h-0 grid-cols-1',
    grid,
    'lg:h-[var(--app-h)] lg:overflow-hidden',
    bleed ? 'w-full' : 'mx-auto w-full max-w-[var(--shell-w)]',
  ]
    .filter(Boolean)
    .join(' ')
}

type WorkspaceContextValue = {
  layout: WorkspaceLayout
  deferredOpen: boolean
  setDeferredOpen: (open: boolean) => void
  openDeferred: () => void
  deferredLabel: string | undefined
  registerDeferredLabel: (label: string) => void
}

const WorkspaceContext = createContext<WorkspaceContextValue>({
  layout: {
    template: 'app',
    panes: ['panel', 'stage', 'inspector'],
    dir: '',
  },
  deferredOpen: false,
  setDeferredOpen: () => {},
  openDeferred: () => {},
  deferredLabel: undefined,
  registerDeferredLabel: () => {},
})

/** Allows a tool to programmatically open its deferred `lg` slide-over pane. */
export function useWorkspaceDeferred() {
  const { deferredOpen, setDeferredOpen, openDeferred } = useContext(WorkspaceContext)
  return { deferredOpen, setDeferredOpen, openDeferred }
}

export function Workspace({
  layout,
  bleed = false,
  bar,
  className = '',
  children,
}: {
  layout: WorkspaceLayout
  bleed?: boolean
  /** Full-width action row above the grid, outside the height budget. */
  bar?: ReactNode
  className?: string
  children: ReactNode
}) {
  const { t } = useI18n()
  const [deferredOpen, setDeferredOpen] = useState(false)
  const [deferredLabel, setDeferredLabel] = useState<string | undefined>(undefined)
  const deferId = deferredPane(layout.panes, layout.defer)

  const openDeferred = useCallback(() => setDeferredOpen(true), [])
  const registerDeferredLabel = useCallback((label: string) => {
    setDeferredLabel((prev) => (prev === label ? prev : label))
  }, [])

  useEffect(() => {
    if (!deferredOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDeferredOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [deferredOpen])

  const defaultDeferLabel =
    deferId === 'panel'
      ? t.common.panePanel
      : deferId === 'stage'
        ? t.common.paneStage
        : t.common.paneInspector

  return (
    <div className={bar ? 'tool-workspace-frame' : undefined}>
      {bar}
      {deferId && (
        <div
          className={`hidden border-b border-line/70 bg-surface/60 px-4 py-1.5 lg:flex lg:items-center lg:justify-end xl:hidden ${
            bleed ? 'w-full' : 'mx-auto w-full max-w-[var(--shell-w)]'
          }`}
        >
          <button
            type="button"
            onClick={() => setDeferredOpen((v) => !v)}
            aria-expanded={deferredOpen}
            data-testid="button-toggle-deferred"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-accent/40 hover:text-accent"
          >
            <SlidersIcon className="h-3.5 w-3.5 text-accent" />
            {deferredLabel ?? defaultDeferLabel}
          </button>
        </div>
      )}
      <WorkspaceContext.Provider
        value={{
          layout,
          deferredOpen,
          setDeferredOpen,
          openDeferred,
          deferredLabel,
          registerDeferredLabel,
        }}
      >
        {deferId && deferredOpen && (
          <div
            aria-hidden="true"
            onClick={() => setDeferredOpen(false)}
            className="fixed inset-x-0 top-16 bottom-0 z-40 hidden bg-ink/20 backdrop-blur-[1px] lg:block xl:hidden"
          />
        )}
        <div className={`${workspaceGridClasses(layout, bleed)} ${className}`}>
          {children}
        </div>
      </WorkspaceContext.Provider>
    </div>
  )
}

Workspace.Pane = function WorkspacePane({
  id,
  label,
  fill = false,
  className = '',
  children,
}: {
  id: PaneId
  label?: string
  /**
   * The artifact pane: fills its cell with tight padding and still allows
   * vertical scrolling on desktop heights so action bars never clip.
   */
  fill?: boolean
  className?: string
  children: ReactNode
}) {
  const { t } = useI18n()
  const { layout, deferredOpen, setDeferredOpen, registerDeferredLabel } =
    useContext(WorkspaceContext)
  const deferred = id === deferredPane(layout.panes, layout.defer)

  const defaultLabel =
    id === 'panel'
      ? t.common.panePanel
      : id === 'stage'
        ? t.common.paneStage
        : t.common.paneInspector
  const resolvedLabel = label ?? defaultLabel

  useEffect(() => {
    if (deferred) registerDeferredLabel(resolvedLabel)
  }, [deferred, resolvedLabel, registerDeferredLabel])

  const deferredClasses = deferred
    ? deferredOpen
      ? `lg:fixed lg:top-16 lg:bottom-0 lg:z-50 lg:block lg:w-[min(24rem,90vw)] lg:overflow-y-auto lg:overscroll-contain lg:border-line lg:shadow-xl ${
          id === 'panel' ? 'lg:start-0 lg:border-e' : 'lg:end-0 lg:border-s'
        } xl:static xl:inset-auto xl:z-auto xl:w-auto xl:shadow-none`
      : 'lg:hidden xl:block'
    : ''

  return (
    <section
      aria-label={resolvedLabel}
      data-pane={id}
      className={`tool-pane @container ${paneSurface} ${paneDivider[id]} ${deferredClasses} ${
        fill
          ? 'lg:overflow-y-auto lg:overscroll-contain p-3 sm:p-4 lg:p-5'
          : 'lg:overflow-y-auto lg:overscroll-contain p-4 sm:p-5'
      } ${className}`}
    >
      {deferred && deferredOpen && (
        <div className="mb-4 hidden items-center justify-between border-b border-line/70 pb-3 lg:flex xl:hidden">
          <span className="text-xs font-semibold text-ink">{resolvedLabel}</span>
          <button
            type="button"
            onClick={() => setDeferredOpen(false)}
            aria-label={t.common.close}
            data-testid="button-close-deferred"
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-line px-2.5 py-1 text-xs text-muted transition-colors hover:border-accent/40 hover:text-ink"
          >
            <CloseIcon className="h-3.5 w-3.5" />
            {t.common.close}
          </button>
        </div>
      )}
      {children}
    </section>
  )
}
