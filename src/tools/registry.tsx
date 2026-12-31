import { lazy, type ComponentType } from 'react'

/**
 * Runnable tool components, keyed by catalog slug.
 *
 * Each tool is lazily loaded so visiting one tool never pulls the bundle of
 * the other five (e.g. Card Studio's canvas renderer or Adhkar's dataset).
 *
 * Components only. *Shape* — template, panes, source directory — lives in
 * `@/lib/panes` (`TOOL_LAYOUTS`), which each tool also reads, so a tool can
 * render its own `Workspace` and action bar without importing this module and
 * creating a cycle.
 *
 * A slug appears here only when its interface is usable end-to-end on this
 * site. Tools absent from this map render the document template instead.
 * `data/tools.test.ts` keeps the two maps in step.
 */
export const TOOL_COMPONENTS: Record<string, ComponentType> = {
  'adhkar-companion': lazy(() => import('./adhkar-companion/adhkar-try')),
  'qibla-finder': lazy(() => import('./qibla-finder/qibla-try')),
  'prayer-times-widget': lazy(() => import('./prayer-times/prayer-times-try')),
  'hijri-converter': lazy(() => import('./hijri-converter/hijri-converter-try')),
  'zakat-calculator': lazy(() => import('./zakat-calculator/zakat-calculator-try')),
  'card-studio': lazy(() => import('./card-studio/card-studio-try')),
  'quran-verifier': lazy(() => import('./quran-verifier/quran-verifier-try')),
  'citation-studio': lazy(() => import('./citation-studio/citation-studio-try')),
  'family-khatmah': lazy(() => import('./family-khatmah/family-khatmah-try')),
  'mosque-publisher': lazy(() => import('./mosque-publisher/mosque-publisher-try')),
  'khutbah-studio': lazy(() => import('./khutbah-studio/khutbah-studio-try')),
  'murajaah-planner': lazy(() => import('./murajaah-planner/murajaah-planner-try')),
  'wasiyyah-builder': lazy(() => import('./wasiyyah-builder/wasiyyah-builder-try')),
  'faraid-explainer': lazy(() => import('./faraid-explainer/faraid-explainer-try')),
  'purification-ledger': lazy(() => import('./purification-ledger/purification-ledger-try')),
  'khatmah-blueprint': lazy(() => import('./khatmah-blueprint/khatmah-blueprint-try')),
  'traveler-companion': lazy(() => import('./traveler-companion/traveler-companion-try')),
  'ibadah-printables': lazy(() => import('./ibadah-printables/ibadah-printables-try')),
}

