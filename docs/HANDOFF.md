# Waqf Toolkit — Project Handoff

**Last updated:** 2026-12-31
**Active branch:** `card-studio-v2` (based on `main` @ `3e7623c`)
**Status:** Clean, verified green, ready to pause and resume seamlessly.

---

## 1. Where We Left Off

Everything completed on `card-studio-v2` is cleanly committed across logical milestones:

1. **Card Studio Overhaul (`a999a38` → `141efd9`)**
   - Comprehensive prophetic duas & categorized filtering, 23 visual templates, custom text, full lazy-loaded 114-surah Quran browser, canvas rendering optimization, and export/QR/print fixes.
2. **Labs Flag System + 6 Published Tools (`d37d359`)**
   - Promoted the 6 mature tools to `status: 'available'` (Published / منشورة) with `repoUrl`:
     `qibla-finder`, `prayer-times-widget`, `hijri-converter`, `zakat-calculator`, `adhkar-companion`, `card-studio`.
   - Added Published vs. Labs (`status: 'experimental'` / تحت التجربة) grouping and badges in the tools directory (`src/routes/$locale/tools.index.tsx`), nav drawer (`src/components/tool-nav-drawer.tsx`), and chrome (`src/components/site-chrome.tsx`).
   - Added shared browser utilities: `src/lib/arabic-normalize.ts`, `src/lib/ics.ts`, `src/lib/url-hash.ts`.
   - Master design & research plan saved at `docs/next-wave-tools-plan.md`.
3. **12 New Labs Tools Built Across 4 Waves (`d37d359`, `7d134c4`, `ec55e8b`, `adefb4f`, `bbd70ed`)**
   - **Wave 1 (Sacred Text & Community):**
     - `quran-verifier` — Paste Arabic drafts to audit & format verses verbatim against Tanzil Uthmani (114 lazy surahs).
     - `citation-studio` — Source-locked Hadith & scholar quote builder (WhatsApp, Markdown, PNG card, URL-hash share).
     - `family-khatmah` — Zero-login 30-Juz family/group coordinator with stale-claim alerts, PNG card, and `#` hash share.
   - **Wave 2 (Mosques, Imams & Hifz):**
     - `mosque-publisher` — 16:9 TV signage (1920×1080 + 5% overscan margin) & 1:1 WhatsApp notice builder + distance readability audit.
     - `khutbah-studio` — Dual-cadence Arabic oratory + Quran tartil timer, pulpit read mode, and congregation WhatsApp summary.
     - `murajaah-planner` — Al-Husun al-Khamsah / Classic / Pure Review schedule with rest days, burnout cap, and `.ics` export.
   - **Wave 3 (Private Family & Finance — RAM-only default):**
     - `wasiyyah-builder` — Estate priority order, 1/3 cap with -50% stress test, `لا وصية لوارث` check, 2-layer print (formal + confidential digital annex), optional Web Crypto `AES-256-GCM` local backup.
     - `faraid-explainer` — Exact `BigInt` rational inheritance engine, SVG share waterfall, Awl / Radd / Umariyyatan / Hajb al-Nuqsan, Quranic proof cards, and judicial red-flag warnings.
     - `purification-ledger` — `decimal.js` portfolio purification across Dividend %, Saudi per-share, and AAOIFI No. 21, CSV import/export, AAOIFI 30/30/5 scratchpad, and charity tracker (`Purification ≠ Zakat`).
   - **Wave 4 (Seasons, Travel & Printables):**
     - `khatmah-blueprint` — Exact 604-page Madani Mushaf boundaries, Fri–Sat / Sat–Sun weekend weighting, 29-day Ramadan preset, 3-mode zero-guilt rebalancer, A5 pocket print, and `.ics` export.
     - `traveler-companion` — Multi-madhhab Qasr & Jam‘ matrix (Majority / Hanafi / ‘Urf / indefinite stay), route distance, destination Qibla bearing, and authentic travel duas.
     - `ibadah-printables` — Strictly aniconic (zero faces) Wudu & Salah educational studio (A3 poster, A5 flashcards, A4 cut-out game, Fard vs. Sunnah badges, 5-prayer Rakat matrix, ink-saver B&W mode).
4. **Project Skill Setup (`6e96a71`)**
   - Installed `.agents/skills/system-visual-handbook/SKILL.md` and `.agents/skills/system-visual-handbook/references/ibadah-printables-art-direction.md`, linked from `AGENTS.md`, ready to generate flat-vector editorial assets (starting with `ibadah-printables`) and living A4 visual handbooks.

---

## 2. Verified Baseline Health

All checks are passing on `card-studio-v2`:

- `pnpm typecheck` (`npx tsc --noEmit`): **0 errors**
- `pnpm lint` (`npx eslint src`): **0 errors, 0 warnings**
- `npx vitest run`: **39/39 test files passed (271/271 tests)**
- `pnpm build` + `node scripts/check-bundle-budget.mjs`: **36.2 kB gzip / 140 kB budget** (114 lazy Quran chunks intact)
- SSR smoke test (`dist/server/server.js`): **26/26 routes returned `200 OK`** (`/ar/tools`, `/en/tools`, and `/ar` + `/en` for all 12 Labs tools)

---

## 3. Incomplete / Pending Items Before Merging to `main` or Promoting Tools

These items are intentionally left for when you resume — nothing is broken, and every new tool is safely quarantined under `status: 'experimental'`:

1. **Push `card-studio-v2` to GitHub (Recommended before pausing)**
   - `card-studio-v2` is currently **ahead of `origin/card-studio-v2`** (local-only commits). Run `git push origin card-studio-v2` so all work is safely backed up remotely without touching `main`.
2. **Untracked local note**
   - `docs/shamela-link-integration-analysis.md` is intentionally untracked. Decide later whether to commit it, move it to Obsidian, or delete it.
3. **Per-tool promotion checklist (when moving any Labs tool from `experimental` → `available`)**
   - Add `src/tools/<dir>/METHODOLOGY.md` (currently only the 6 published tools have `METHODOLOGY.md`; `TOOL_LAYOUTS[slug].dir` links to it).
   - Migrate inline `isAr ? '...' : '...'` strings in that tool into `src/i18n/en.ts` and `src/i18n/ar.ts` per `AGENTS.md`.
   - Add `repoUrl: REPO_URL` and optional `trackingIssue` in `src/data/tools.ts`.
   - Perform domain-knowledgeable review for sensitive-domain tools (`faraid-explainer`, `wasiyyah-builder`, `purification-ledger`, `traveler-companion`, `quran-verifier`, `citation-studio`).
4. **Visual asset upgrade for `ibadah-printables`**
   - Currently uses clean inline geometric SVGs. When ready, use `.agents/skills/system-visual-handbook/references/ibadah-printables-art-direction.md` to generate the 13 aniconic step plates + 2 poster headers into `public/assets/ibadah-printables/` and wire them into `ibadah-printables-try.tsx`.

---

## 4. Quick Resume Commands

```sh
# 1. Start dev server on :3000 and review Labs tools at /ar/tools or /en/tools
pnpm dev

# 2. Full verification gate before any commit or PR
pnpm typecheck && pnpm lint && npx vitest run && pnpm build && node scripts/check-bundle-budget.mjs
```

### Key Reference Files to Read First on Resume
- `AGENTS.md` — Repo rules, container-query invariant (`@sm:`/`@lg:`), and project skills pointer.
- `docs/next-wave-tools-plan.md` — Full research notes and design decisions behind all 12 Labs tools.
- `.agents/skills/system-visual-handbook/SKILL.md` — Visual handbook & tool-asset workflow.
- `.agents/skills/system-visual-handbook/references/ibadah-printables-art-direction.md` — Prompt recipes for `ibadah-printables` assets.
