---
name: system-visual-handbook
description: Creates and appends to living, magazine-style A4 PDF visual guidebooks and reusable flat-vector editorial visual assets for Waqf Toolkit — explaining complex systems, fiqh workflows, or educational guides (especially Printable Wudu & Salah / مطبوعات الوضوء والصلاة التعليمية) in clear plain language with consistent aniconic illustrations, structured tables, and a scalable A-Z Topic and Module Index.
---

# System Visual Handbook (Waqf Toolkit Edition)

Build and maintain two tightly aligned visual outputs using one unified flat-vector editorial taste:

1. **Living A4 PDF Visual Guidebooks:** Magazine-grade multi-page handbooks that explain `waqf-toolkit` architectures, tools, and methodologies in clear plain language backed by a Front Contents page and an alphabetical A-Z Topic & Module Index.
2. **Reusable Educational Tool Assets (especially `ibadah-printables`):** Cohesive, print-ready flat-vector editorial illustrations, step plates, flashcards, and posters that plug directly into `waqf-toolkit` tools (`src/tools/ibadah-printables/`, `faraid-explainer`, `traveler-companion`, `khatmah-blueprint`, etc.).

## When to Use

- Documenting or simplifying `waqf-toolkit` subsystems, tools, or calculation methodologies as a visual guidebook or living handbook.
- Appending new chapters to an existing handbook and keeping Contents + A-Z Index page numbers verified.
- Designing or generating cohesive flat-vector educational visual assets for tools — especially **مطبوعات الوضوء والصلاة التعليمية (`src/tools/ibadah-printables/`)** (A3 wall posters, A5 flashcards, A4 4-up cut-out sequence games).

## Design System & Visual Language

### A. System Handbook Palette (Technical & Architecture Guidebooks)

- **Paper & surfaces:** Warm editorial off-white (`#faf9f5`), light slate surface (`#f1f4f8`), subtle borders (`#d5dde6`), charcoal body text (`#1e293b`).
- **Accents:** Deep slate navy (`#1b2e46`), crisp teal (`#0f766e`), warm amber (`#d97706`).
- **Typography:** Serif display headings (`Georgia`, `Liberation Serif`, `serif`) + clean sans body (`Inter`, `DejaVu Sans`, `sans-serif`) at `11pt` body / `10pt` tables / `9pt` captions + monospace (`DejaVu Sans Mono`) for real file paths and symbols.

### B. Waqf Toolkit Tool-Asset Palette (In-App & Printable Assets)

When generating visual assets meant to live inside `waqf-toolkit` tools (such as `ibadah-printables`, `faraid-explainer`, or `traveler-companion`), harmonize the exact same flat-vector editorial style with `DESIGN.md` tokens from `src/styles/app.css`:

- **Paper & card ground:** Warm parchment `#f7f3e8` (`--color-paper`) / soft ivory `#faf8f2` (`--color-surface`) so assets blend seamlessly onto tool cards and print cleanly on home printers.
- **Primary accent:** Deep Waqf forest green `#145341` / `#2f6652` (`--color-accent` / `--color-brand-forest`).
- **Secondary highlights:** Warm terracotta clay `#c98a4b` (`--color-clay`) and soft olive `#b8d178` (`--color-olive`).
- **Ink & hairlines:** Deep forest charcoal `#23332d` (`--color-ink`), warm stone hairline `#ddd6c7` (`--color-line`).
- **Typography:** `Thmanyah Display` / `Thmanyah Sans` for Arabic UI & headings, `Amiri` (`--font-quran`) for Quranic verses & tashkeel adhkar, `DM Sans` + `Bricolage Grotesque` for English.

### C. Mandatory Sacred & Printable Asset Guardrails

- **Strict Aniconic Rule (Zero Faces / Zero Human Figures):** For `ibadah-printables` and all religious educational assets, NEVER draw human faces, eyes, or anthropomorphic characters. Communicate steps cleanly through flat-vector architectural, geometric, and symbolic motifs (water droplets, stylized vessels/ewers, geometric prayer-rug silhouettes, directional compass arcs, abstract posture geometry, numbered badges).
- **One Language at a Time (per `AGENTS.md`):** Keep Arabic-mode posters/cards purely Arabic (except proper-noun citations) unless the user explicitly toggles English or transliteration layers inside `ibadah-printables`.
- **Ink-Saver Parity:** Every flat-vector illustration must remain legible when CSS `grayscale` / black-and-white ink-saver mode is toggled on — rely on crisp outlines (`2px`–`2.5px` stroke weight) and clear value contrast rather than color alone.
- **Zero Auto-Correction of Sacred Text:** Copy Quranic verses verbatim from Tanzil Uthmani (`src/tools/card-studio/data/quran/`) and authentic adhkar verbatim with source attribution.

## Workflow 1: Creating or Appending a Living A4 Visual Handbook

1. **Scope & Verify Codebase Facts:** Read real paths, filenames, and exports directly from `src/` before authoring — never guess identifiers. Focus each chapter on one clear mental model graspable in under two minutes.
2. **Generate Matching 16:9 Flat-Vector Diagrams:** One bespoke 16:9 diagram per chapter on `#faf9f5` (or `#f7f3e8` for Waqf-branded guides) with short, high-contrast labels. Choose the layout that fits the concept: left-to-right data flow, layered stack, governance split, or 3-column comparison.
3. **Author Plain-English Chapters:**
   - Eyebrow (`Chapter NN · Domain Tag`) + Serif `<h2>` + 2-sentence plain-English lead.
   - Centered hero figure (`width: 80%–90%`) with italic `Figure N.1` caption.
   - Concise bullets, compact 3-column tables (identifier column `36%–39%` width at `9.2pt` monospace to prevent mid-word wrapping), and at most one `.callout` box per page.
4. **Maintain Front Contents & Back-of-Book A-Z Index:**
   - Front Contents lists every chapter with `#ch-N` anchor and verified right-aligned page number, ending with `IX` (Topic Index).
   - Back-of-book two-column A-Z Topic & Module Index indexes every concept, acronym, and source filename with `#ch-N` links and exact page numbers.
5. **Compile & Visually Audit:** Render to A4 PDF, inspect every page on the contact sheet, verify zero 1-box spillover pages (trim figure width to `74%–80%` if needed rather than shrinking body text below `10.5pt`), and re-verify every page number in Contents and A-Z Index before finalizing.

## Workflow 2: Producing Reusable Visual Assets for Waqf Toolkit Tools

Use `references/ibadah-printables-art-direction.md` for the full prompt recipes and per-step art direction for **مطبوعات الوضوء والصلاة التعليمية**.

1. **Target Location:** Save generated static PNG/WebP/SVG educational plates under `public/assets/<tool-slug>/` (e.g., `public/assets/ibadah-printables/wudu-04-face.svg` or `.webp`) so they stay out of the main JS bundle and respect `scripts/check-bundle-budget.mjs`.
2. **Aspect Ratios & Sizing:**
   - Chapter / explainer hero diagrams: `16:9` (`1280×720` or vector SVG).
   - Flashcards (`A5`) & cut-out sequence cards (`A4 4-up`): `1:1` or `4:3` square-safe framing with generous `10%` outer margin.
   - Printable wall posters (`A3`): crisp vector SVG or `300 DPI`-equivalent high-res plates with zero edge clipping.
3. **Wire into Tool Surface:** Reference assets via relative `/assets/<tool-slug>/...` paths with descriptive `alt` text (or `aria-hidden="true"` when decorative beside a heading), test both `dir="rtl"` and `dir="ltr"`, and verify print preview in both full-color and Ink-Saver B&W mode.

## Gotchas

- **Never leave stale page numbers** when appending chapters to a handbook; always cross-check Contents and A-Z Index against the rendered contact sheet.
- **Protect the JS bundle budget:** Never inline large base64 PNGs inside `src/tools/*.ts` — store raster assets in `public/assets/<tool-slug>/` or use lightweight inline vector SVGs.
- **Preserve container queries:** Inside any tool workspace (`src/tools/`), always use `@sm:` / `@md:` / `@lg:` instead of viewport `sm:` / `md:` / `lg:` (enforced by `src/lib/panes.test.ts`).
