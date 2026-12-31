# Waqf Toolkit — Next-Wave Non-Traditional Tools Plan (12 Micro-Studios)

> **Status**: Master Architecture & Product Plan (Researched & Audited)  
> **Branch**: `card-studio-v2` (baseline commit `141efd9`)  
> **Core Rule**: Every new tool ships under `status: 'experimental'` (**تحت التجربة / Labs**) in a dedicated review section, while the 6 existing polished tools (`card-studio`, `adhkar-companion`, `hijri-converter`, `zakat-calculator`, `qibla-finder`, `prayer-times-widget`) are promoted to `status: 'available'` (**منشورة / Published**).

---

## 0. Platform Foundation: Labs Flag & Shared Primitives

### A. Published vs. Labs (`تحت التجربة`) System
1. **Status Promotion (`src/data/tools.ts`)**:
   - Promote the 6 verified tools to `status: 'available'`.
   - Register all 12 new wave tools with `status: 'experimental'` (and `featured: false` until reviewed & promoted).
2. **Clear UI Separation**:
   - **Directory (`tools.index.tsx`)**: Quick top filter pill for **«تحت التجربة (للمراجعة)»** alongside status badges; default view groups **Published** tools cleanly above a distinct **«مختبر وقف — تحت التجربة»** shelf when `status === 'all'`.
   - **Desktop Dropdown (`site-chrome.tsx`) & Mobile Drawer (`tool-nav-drawer.tsx`)**: Split active tools into two clean headers: **«الأدوات المنشورة»** (6) and **«تحت التجربة»** (12) with an amber/clay badge so Saleh can jump between experimental tools for review effortlessly.
   - **Tool Page Header (`site-chrome.tsx`)**: Show a subtle **«تحت التجربة»** pill next to the tool name whenever `tool.status === 'experimental'`.
3. **Zero-Bloat Lazy Architecture**:
   - Every new tool lives in `src/tools/<slug>/` with pure-TS engine (`engine.ts` + `engine.test.ts`), lazy-loaded in `src/tools/registry.tsx`, and registered in `src/lib/panes.ts`.
   - Shared lightweight helpers extracted once (`src/lib/ics.ts` for RFC 5545 `.ics` calendar export, `src/lib/url-hash.ts` for deflate/base64url zero-server state sharing, `src/lib/print.ts` for A3/A4/A5 print sheets, `src/lib/arabic-normalize.ts` for safe normalization without mutating Uthmani output).
   - Preserves `scripts/check-bundle-budget.mjs` (`≤ 140 kB gzip` for tool route + Card Studio, 114 lazy surah chunks intact).

---

## 1. Direction 1 — Sacred-Text Verification & Provenance (التحقق وتنسيق النصوص الشرعية)

### Tool 1: Quran Paste & Citation Formatter (`quran-verifier` — مُدقّق ومُنسّق الآيات التلقائي)
- **Market Gap**: `QuranWord` is a Windows-only Word plugin; `RecitID` requires cloud/mobile upload; `QUL` is for font developers. No instant, zero-server browser tool audits raw Arabic drafts (articles, threads, WhatsApp messages), fixes Imla'ei/tashkeel drift against canonical Uthmani text, and formats citations in one click.
- **10x Micro-Studio Features**:
  1. **Dual-Layer Diff & Surgical Replace**: Detects verse spans with 3 confidence states (*Exact*, *Safe Tashkeel/Orthographic Fix*, *Needs Review / Ambiguous Mutashabihat*) and shows side-by-side diffs before replacing.
  2. **1-Click Multi-Target Citation Presets**: WhatsApp (`﴿...﴾ [البقرة: ٢٥٥]`), Markdown/Blog, Academic, and X/Thread.
  3. **Partial-Ayah & Elision Guard**: Handles partial verses with clean ellipses and warns on mid-clause truncation.
  4. **Local Audit Stamp**: Outputs a verifiable summary (`X ayat verified against Tanzil Uthmani v1.1; 0 unresolved`).
- **Domain Rules & Traps**:
  - Never mutate canonical Uthmani strings: run fuzzy token matching on a normalized search index (`أ/إ/آ/ٱ→ا`, `ى→ي`, `ة→ه`, strip diacritics/tatweel) and map offsets back to immutable Tanzil Uthmani strings.
  - Prevent false positives on common Arabic phrases (`الحمد لله`, `إن شاء الله`, `الله أكبر`) via minimum token length (`≥ 4` tokens, or `≥ 3` tokens when preceded by `"قال تعالى"` / `﴿`).
  - Handle multi-ayah consecutive spans and decorative Basmalahs outside `1:1`; visibly credit Tanzil CC BY 3.0.
- **Architecture**: Lazy-loads existing 114 Tanzil surah chunks on demand / builds compact normalized index in memory; pure-TS `engine.ts` + unit tests; exports formatted text, Markdown, `.txt`, `.json` audit log, and side-by-side proof print sheet.

### Tool 2: Verified Citation Builder (`citation-studio` — عدسة التوثيق والاقتباس)
- **Market Gap**: `Sunnah.com` dumps inconsistent copy-paste text; `Dorar.net` is server-bound and loses grading/attribution on WhatsApp forwarding; `Shamela` is desktop-heavy. Forwarding routinely strips book/chapter/number/grader metadata.
- **10x Micro-Studio Features**:
  1. **Unbreakable Forwarding Envelope**: Binds text + structured provenance (`المصدر · الكتاب · الباب · الرقم · الدرجة · المحقق`) into copied text and PNG cards with offline verification QR.
  2. **Authenticity & Source-Type Guardrail**: Distinct visual badges for Quran, Sahih/Agreed-Upon, Hasan, Da'if (blocks celebratory card styling & adds scholarly-warning label), and Classical Scholar Quotes (explicitly separated from revealed text).
  3. **Multi-Edition Numbering Crosswalk**: Displays numbering system explicitly (e.g., Darussalam vs. Al-Alamiyah / Sunnah.com / Al-Baqi) so readers don't confuse numbering differences with fabrication.
  4. **Honest Provenance Distinction**: Separates bundled curated verified entries (emerald badge) from manual user-entered quotes (`نص مدخل يدوياً — غير مدقق`) to prevent spoofing.
- **Domain Rules & Traps**: Require `grader` whenever grading is shown outside Bukhari/Muslim; never mix numbering systems silently; mark truncated *matn* with `[...]`.
- **Architecture**: Structured citation schema + curated starter packs (reusing verified duas + Nawawi/Bukhari/Muslim starters) + Canvas PNG card + WhatsApp/Markdown/Academic/BibTeX export + URL-hash QR.

---

## 2. Direction 2 — Mosques, Khatibs & Halaqat (المساجد، الخطباء، وحلقات التحفيظ)

### Tool 3: Mosque Notice & Screen Publisher (`mosque-publisher` — مطبعة المسجد الفورية)
- **Market Gap**: `MAWAQIT` is built for always-on connected TV hardware; `Masjidal` ($20–$90/mo) and `Masjidbox` (€29–€62/mo) paywall multi-slide decks, custom colors, and logos. Small mosques/musallas need a free, zero-account, 2-minute publisher for print + USB TV screens.
- **10x Micro-Studio Features**:
  1. **Simultaneous Print + 16:9 TV + WhatsApp Dual-Render**: One dataset renders live as A4/A3 Poster, 1920×1080 TV Slide (5% overscan safe zone), and WhatsApp Square announcement.
  2. **5-Meter TV Readability Linter**: Checks computed font height against signage math (`viewing distance ÷ 120`, targeting ~94px body on 55" 1080p at 5m) and 7:1 contrast.
  3. **Built-in Offline QR Suite**: Generates vector QR for Google Maps location, livestream URL, official waqf/donation link, or lecture `.ics`.
  4. **Eco / Toner-Saver Print Mode**: Crisp light-paper theme so mosques don't burn office laser toner on dark backgrounds.
- **Domain Rules & Traps**: Isolate times/dates with `dir="ltr"` / `unicode-bidi: isolate` to prevent RTL bidi glitches; clearly label iqamah times as mosque-entered (never silently override with astronomic estimates).
- **Architecture**: Templates (`إقامة الأسبوع`, `إعلان درس`, `خطبة الجمعة`, `جدول رمضان`, `تنبيه عام`), Canvas 1920×1080 PNG export + `@media print` A4/A3 PDF + JSON weekly reuse.

### Tool 4: Khutbah & Talk Studio (`khutbah-studio` — استوديو الخطبة والمحاضرة)
- **Market Gap**: `Alukah` is a passive archive; Word/Notion have zero khutbah structure, no Uthmani verse insertion, no Arabic oratory pacing, and produce tiny 12pt printouts unreadable on a wooden minbar.
- **10x Micro-Studio Features**:
  1. **Dual-Cadence Arabic Oratory + Quran Timer**: Separate WPM engines — MSA Arabic oratory (**~115–130 WPM** with 1.2× weight on 7+ letter words) vs. English (**140–150 WPM**) vs. slower Quranic *tartil* recitation, with live budget bar against **10 / 15 / 20 min** presets (aligned with concise Friday sermon guidelines).
  2. **1-Click Verbatim Sacred Blocks**: Inline drawer to insert Tanzil Uthmani ayat, *Khutbat al-Hajah*, salutations, and verified closing duas.
  3. **Pulpit-First Large-Print PDF Mode**: 18–22pt high-contrast print layout with `break-inside: avoid` so no ayah splits across pages, bold `[وقفة]` / `[جلسة الاستراحة]` cues, and cumulative time markers per page.
  4. **Instant Congregation WhatsApp Summary**: Auto-extracts main themes, quoted verses, and practical takeaways into a clean post-Jumu'ah WhatsApp broadcast.
- **Domain Rules & Traps**: Strip Arabic diacritics/waqf symbols before counting words; include a non-binding *arkan* reminder checklist noting madhhab differences.
- **Architecture**: Structured section editor (`الخطبة الأولى` / `جلسة` / `الخطبة الثانية` / `الدعاء`), pure-TS dual-cadence timer engine, Pulpit PDF + Cue-Card PDF + WhatsApp Summary + local JSON.

### Tool 5: Halaqah & Muraja'ah Planner (`murajaah-planner` — مُخطّط الحفظ والمراجعة التراكمية)
- **Market Gap**: `Tarteel` paywalls planning/analytics; `Murajaati` is Android-only, requires Google sign-in, and paywalls teacher PDF reports; static Excel sheets break the moment a student misses 2 days or pauses for exams.
- **10x Micro-Studio Features**:
  1. **Authentic Multi-Method Engine**: Supports **Al-Husun al-Khamsah (الحصون الخمسة)** (daily recitation/listening, weekly/nightly/pre-memorization prep, new memorization, near-past 20 pages, far-past cumulative cycle) alongside **Classic Near/Far Review** and **Pure Review (تثبيت المحفوظ)**.
  2. **Burnout & Load Guardrail**: Warns when new-memorization pace outruns cumulative review capacity and auto-scales review cycles cleanly.
  3. **Zero-Friction Rest Days & Shift Recalculation**: Configure rest days (e.g., Friday/exams) and shift the entire schedule with one click.
  4. **Printable Binder PDF + `.ics` Calendar Feed**: Checkbox tracker ready for halaqah folders plus daily calendar reminders.
- **Domain Rules & Traps**: Uses exact 604-page Madani Mushaf structure (with Juz/Surah checkpoints) and clear daily time estimates so students don't overcommit.
- **Architecture**: Pure-TS `Husun` & `Near/Far` schedule generator, Madani 604-page index, A4 printable tracker + `.ics` + CSV + JSON backup.

---

## 3. Direction 3 — High-Stakes Private Family & Financial Tools (القرارات العائلية والمالية بخصوصية 100%)

> **Strict Privacy Default**: Local autosave is **OFF by default** (ephemeral RAM-only session) across all 3 tools; zero server calls; optional local JSON export (with Web Crypto `AES-GCM` passphrase encryption for Wasiyyah).

### Tool 6: Wasiyyah & Amanah Builder (`wasiyyah-builder` — مُصمّم الوصية الشرعية ووثيقة الأمانات)
- **Market Gap**: `MyWassiyah` costs $160–$325, is US/English-only, and stores data on cloud servers; Saudi MOJ `Najiz` (`توثيق وصية`) is the official notarization registry, not a private drafting sandbox for sensitive debts, personal *amanat*, and digital legacy instructions.
- **10x Micro-Studio Features**:
  1. **Percentage-First "Drift-Proof" 1/3 Guardrail**: Defaults bequests to `% of net estate` with a live `±50%` stress-test slider showing whether fixed sums would breach the 1/3 limit after debts.
  2. **Two-Layer Sealed Export**: Separates (1) Witness/Notarization-ready formal *Wasiyyah* clause sheet (aligned with Najiz prep fields) from (2) Confidential *Amanah, Debts & Digital Legacy* annex (never encouraging plaintext passwords).
  3. **Heir-Overlap Conflict Detector (`لا وصية لوارث`)**: Flags named bequest beneficiaries who match potential Shar'i heirs and explains post-death heir consent rules.
  4. **Passphrase-Encrypted Local Backup**: Optional browser-native Web Crypto (`PBKDF2` + `AES-GCM-256`) encrypted `.json` file.
- **Domain Rules & Traps**: Strict estate order (Funeral → Debts/Mahr/Zakat → Wasiyyah ≤ 1/3 of *net* → Faraid); Saudi PSL Arts. 175, 179, 191, 196, 198 references; prominent disclaimer: *"Draft planning worksheet — not a fatwa, not legal advice, not a substitute for official notarization (e.g., Najiz `توثيق وصية`)."*

### Tool 7: Visual Faraid Explainer (`faraid-explainer` — شارح المواريث البصري)
- **Market Gap**: Official calculators (`Najiz`, `Infath`) return dry tables without teaching *why*; consumer apps audited in SSRN 3674913 fail on *Umariyyatan*, blocked siblings (*Hajb al-Nuqsan*), and sole-spouse *Radd*. Families in grief need visual clarity and consensus.
- **10x Micro-Studio Features**:
  1. **Interactive 4-Stage Estate Waterfall (`تدفّق التركة`)**: SVG visual flow from **Net Estate** → **Fixed Furud (`أصل المسألة`)** → **Hajb Blocking Arrows** → **Asabah / Awl / Radd Adjustment**.
  2. **"Why Did My Share Change?" Proof Cards**: Click any heir to see exact Quranic citation (`النساء 4:11 / 4:12 / 4:176`), condition met, and alternate share.
  3. **Side-by-Side Madhhab Diff Mode**: Compares Majority (Maliki/Shafi'i/Hanbali) vs. Hanafi on exact divergence cases (Grandfather + Siblings, *Mushtaraka*).
  4. **Built-in Scholarly Verification Drawer**: Ships classic test cases (*Umariyyatan*, *Awl* 12→15 & 24→27, *Mushtaraka*, *Hajb al-Nuqsan* by blocked siblings, *Radd*) verifiable right in the UI.
- **Domain Rules & Traps**: Exact `BigInt` rational arithmetic (zero floating point); explicit red advisory flags for non-computable cases (unborn child, missing person, homicide/non-Muslim impediment, *Dhawul Arham*); disclaimer: *"Educational visual explainer — not a fatwa or substitute for an official `صك حصر الورثة`."*

### Tool 8: Halal Purification Ledger (`purification-ledger` — دفتر تطهير المحافظ والأسهم)
- **Market Gap**: `Zoya` (~$15/mo), `Musaffa` ($90/yr), and `Islamicly` (~$13/mo) require paid subscriptions and cloud brokerage sync; Saudi tools (`Naqwa`, `Argaam` / Al-Osaimi tables) don't combine Tadawul per-share SAR amounts with global US/ETF `% revenue` holdings in one private ledger.
- **10x Micro-Studio Features**:
  1. **Tri-Method Purification Switcher**: Supports (1) **Dividend % Method**, (2) **Saudi Per-Share Fixed Amount (`مبلغ التطهير لكل سهم`)** with partial-year holding pro-rata, and (3) **AAOIFI Total-Exposure Per-Share Revenue Method**, plus optional Capital-Gains & 100% Cash Interest lines.
  2. **In-Browser CSV Statement Importer**: Local drag-and-drop column mapper for broker statements — zero API/OAuth/upload.
  3. **AAOIFI Standard No. 21 Ratio Scratchpad**: Optional visual threshold bars (`Debt < 30%`, `Interest-bearing assets < 30%`, `Impermissible income ≤ 5%`).
  4. **Charity Allocation & Receipt Tracker**: Tracks `Total Due` vs. `Donated` (explicitly noting purification ≠ Zakat and cannot offset Zakat) with annual CSV/PDF summary.
- **Domain Rules & Traps**: Exact decimal arithmetic (`decimal.js` already in `package.json`!); disclaimer: *"Arithmetic ledger — not a Shariah screening certification or fatwa."*

---

## 4. Direction 4 — Moments, Seasons & Offline Companions (لحظات الحاجة والمواسم)

### Tool 9: Smart Khatmah Blueprint (`khatmah-blueprint` — مُخطّط الختمة الواقعي)
- **Market Gap**: `Khatmah App` / `Golden Quran` / `BetterMuslim` use naive `604 ÷ N` splits that ignore workday vs. weekend capacity, cut mid-surah, force on-screen reading, and trigger guilt spirals when days are missed.
- **10x Micro-Studio Features**:
  1. **Weighted Weekday/Weekend & Prayer-Slot Scheduler**: Assigns realistic weights (e.g., `Fri–Sat` for Gulf vs. `Sat–Sun` global, `Fajr 2x`, `Asr 1x`, `Isha 1x`).
  2. **Boundary-Aware Snapping**: Snaps daily stops to nearest `Rub'` / `Hizb` / `Juz` / `Surah` end within ±2 pages.
  3. **Zero-Guilt One-Tap Rebalancer**: 3 instant recovery modes (*Redistribute*, *Slide End Date*, *Last-10-Nights Sprint*).
  4. **Physical-Mushaf Foldable A5 Pocket Card + `.ics` Calendar**: Prints exact `Page → Surah:Ayah` checkpoints for a real Madani 604-page Mushaf plus prayer-anchored calendar reminders.
- **Domain Rules & Traps**: Uses exact 604-page Madani Mushaf boundaries (Juz 1 = 21p, Juz 30 = 23p, mid-page Juz starts noted); 29-day Ramadan option to avoid Day-30 Eid orphan; realistic reading-time profiles (`Sprint` / `Standard` / `Tadabbur`).

### Tool 10: Traveler's Fiqh Companion (`traveler-companion` — حقيبة المسافر الفقهية)
- **Market Gap**: Mega-apps (`Muslim Pro`) suffer from ads, subscriptions, and location-privacy concerns; single-purpose Qasr calculators give a blind "Yes/No" hiding madhhab differences and force travelers to bounce across 3 apps for distance, destination prayers, Qibla, and duas.
- **10x Micro-Studio Features**:
  1. **Multi-Madhhab Eligibility Matrix**: Transparent side-by-side matrix (Hanafi ~78 km / 15 days, Jumhur ~80–89 km / 4 days, 'Urf, and Open/Indefinite stay), explicitly separating **Qasr** (shortening 4→2) from **Jam'** (combining — noting Hanafi *Jam' Suri*).
  2. **Pre-Boarding Offline "Trip Card" (PNG + A5 Print + QR)**: Reuses Waqf Toolkit's existing `cities`, `prayer-times`, and `qibla` engines to pack 5-day destination prayers (with Qasr badges), static Qibla dial, distance breakdown, and authentic travel duas into one offline card.
  3. **Straight-Line vs. Road Distance & City-Boundary Guardrail**: Computes great-circle distance, allows manual road-km override, and reminds travelers Qasr starts after leaving city limits (`عمران البلد`).
  4. **Curated Authentic Travel Duas Deck**: Verified from *Sahih Muslim 1342 / 2708*, *Sahih al-Bukhari 2993*, *Hisn al-Muslim 207*.

### Tool 11: Printable Wudu & Salah Studio (`ibadah-printables` — مطبعة التعليم البيتي)
- **Market Gap**: Static free PDFs are locked (can't toggle AR/EN/transliteration, often use cartoon faces disallowed in many mosques, waste color ink, and have poor Arabic typography).
- **10x Micro-Studio Features**:
  1. **Strict Aniconic Vector Line-Art**: Minimalist SVG icons (water, hands/feet silhouettes, prayer posture outlines — zero faces) crisp on B&W laser printers and laminated cards.
  2. **Multi-Format Print Composer**: Switch between **A3 Wall Poster**, **A5 Laminatable Flashcards**, and **A4 4-up Cut-Out Sequencing Game** (with crop marks & safe lamination margins).
  3. **Toggleable Linguistic & Audience Layers**: Independent toggles for `Arabic (full tashkeel)`, `English`, `Transliteration`, and `Kids` vs. `New Muslim / Mosque` density + `Ink-Saver B&W` theme.
  4. **Rakat Matrix & Madhhab Footnote Strip**: Visual 5-prayer chart (`Fajr 2`, `Dhuhr 4`, `Asr 4`, `Maghrib 3`, `Isha 4`, silent/audible icons) + Wudu Fard (Quran 5:6) vs. Sunnah badges + optional compact madhhab comparison for disputed nullifiers.

---

## 5. Direction 5 — Family & Community Sharing (المشاركة العائلية والمجتمعية)

### Tool 12: Family Khatmah Sheet (`family-khatmah` — منسّق الختمة العائلية)
- **Market Gap**: WhatsApp copy-paste 30-Juz lists break formatting and cause duplicate claims; server-backed apps (`Khitma.net`, Android apps) require trusting external servers with family/deceased names or tolerate ads.
- **10x Micro-Studio Features**:
  1. **Zero-Server URL-Hash State Sync**: Compresses title, dedication/intention note, deadline, and all 30 Juz slots (`Available` / `Reading` / `Completed` + reader name + claim date) into `#state=...` — never touches a server.
  2. **One-Tap Dual WhatsApp Broadcast**: Exports both (a) a dignified **30-Tile Visual Status PNG Card** (great for Ramadan or deceased-loved-one groups) and (b) RTL-safe formatted WhatsApp text + "Remaining Juz Only" quick nudge.
  3. **Stale Claim Detector**: Highlights Juz claimed longer than `N` days so the coordinator can gently follow up or reassign.
  4. **Multi-Khatmah Local Shelf**: Manage multiple family/group khatmahs locally via opt-in `localStorage` + JSON backup.

---

## 6. Phased Implementation Roadmap

| Wave | Scope | Deliverables |
|---|---|---|
| **Wave 0** | **Foundation & Labs System** | Promote 6 existing tools to `available`, add dedicated **«تحت التجربة / Labs»** sections/badges across Directory, Desktop Menu, Mobile Drawer & Tool Header, plus shared utilities (`ics.ts`, `url-hash.ts`, `arabic-normalize.ts`). |
| **Wave 1** | **Direction 1 + Direction 5 (3 Tools)** | `quran-verifier`, `citation-studio`, `family-khatmah` (highest leverage on existing Tanzil + Canvas + QR infrastructure). |
| **Wave 2** | **Direction 2 — Mosque & Halaqah (3 Tools)** | `mosque-publisher`, `khutbah-studio`, `murajaah-planner`. |
| **Wave 3** | **Direction 3 — Private Family & Finance (3 Tools)** | `wasiyyah-builder`, `faraid-explainer`, `purification-ledger`. |
| **Wave 4** | **Direction 4 — Seasons, Travel & Printables (3 Tools)** | `khatmah-blueprint`, `traveler-companion`, `ibadah-printables`. |

Every wave ends with full automated verification (`tsc --noEmit`, `eslint src`, `vitest run`, `vite build`, `check-bundle-budget.mjs`) and a clean Conventional Commit on `card-studio-v2` so Saleh can test and review each batch safely.
