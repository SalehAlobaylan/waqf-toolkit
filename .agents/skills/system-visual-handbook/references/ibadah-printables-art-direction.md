# Art Direction & Asset Spec — مطبوعات الوضوء والصلاة التعليمية (`ibadah-printables`)

This reference bridges the `system-visual-handbook` flat-vector editorial aesthetic directly into reusable visual assets for `src/tools/ibadah-printables/`.

## Shared Visual Contract

- **Style:** Clean flat-vector editorial illustration with subtle architectural geometry, uniform line weight (`2px`–`2.5px`), generous breathing room (`≥ 12%` margin), and zero clutter.
- **Palette (locked to `DESIGN.md`):**
  - Ground: Warm parchment `#f7f3e8` (or transparent for inline SVG / sticker plates)
  - Primary ink & outlines: Deep Waqf forest `#145341`
  - Secondary accent: Warm terracotta clay `#c98a4b`
  - Supporting highlight: Soft olive `#b8d178` and pale sage `#dce7e1`
- **Strict Aniconic Standard:** Zero human faces, eyes, heads with facial features, or realistic anatomical figures. Represent every step through pure geometric symbols, water-flow motifs, directional arrows, architectural arches, and minimal abstract posture silhouettes.
- **Ink-Saver Compatibility:** Every plate must read cleanly in pure grayscale (`filter: grayscale(1)`) when printed on a black-and-white home or classroom printer.
- **Text Discipline:** Keep illustrations **text-free** (no baked-in Arabic or English words) so `ibadah-printables-try.tsx` can toggle Arabic tashkeel, transliteration, and English layers dynamically without duplicating image files!

## Asset Inventory & Prompt Recipes

Store finalized assets in `public/assets/ibadah-printables/` (lightweight `.svg` preferred, or compressed `.webp` ≤ 40 kB each).

### 1. Wudu Steps (7 Text-Free Aniconic Plates — `1:1` ratio)

| File | Step | Aniconic Flat-Vector Motif |
|---|---|---|
| `wudu-01-niyyah.svg` | 1. النية والتسمية | Eight-point Islamic geometric star (Rub el Hizb) over a serene rippling water ring |
| `wudu-02-hands.svg` | 2. غسل الكفين (3×) | Stylized minimal ewer (إبريق) pouring three crisp water droplets in a rhythmic arc |
| `wudu-03-rinse.svg` | 3. المضمضة والاستنشاق | Three concentric water wave arcs with subtle cleansing sparkle geometry |
| `wudu-04-face.svg` | 4. غسل الوجه (فرض — المائدة: 6) | Pointed arch frame with a gentle symmetrical waterfall curtain and Fard diamond mark |
| `wudu-05-arms.svg` | 5. غسل اليدين إلى المرفقين (فرض) | Twin parallel directional flow arrows framed by water droplets from fingertips to elbow line |
| `wudu-06-head.svg` | 6. مسح الرأس والأذنين (فرض) | Smooth single sweeping crescent arc (front-to-back-to-front) with minimalist moisture dots |
| `wudu-07-feet.svg` | 7. غسل الرجلين إلى الكعبين (فرض) | Clean stepping-stone geometric motif washed by three diagonal water streams |

### 2. Salah Steps (6 Text-Free Aniconic Plates — `1:1` ratio)

| File | Step | Aniconic Flat-Vector Motif |
|---|---|---|
| `salah-01-takbir.svg` | 1. القبلة وتكبيرة الإحرام | Minimalist mihrab arch aligned with a golden-clay compass needle pointing to Qibla |
| `salah-02-qiyam.svg` | 2. القيام وقراءة الفاتحة | Upright vertical pillar rising cleanly above a geometric prayer rug outline |
| `salah-03-ruku.svg` | 3. الركوع والاعتدال | Crisp 90-degree geometric right-angle posture line balanced above a horizontal prayer mat |
| `salah-04-sujud.svg` | 4. السجود والجلوس | Gentle grounded arch touching the prayer-mat horizon line with seven small geometric dots (الأعضاء السبعة) |
| `salah-05-tashahhud.svg` | 5. التشهد والصلاة الإبراهيمية | Calm seated geometric trapezoid resting on the prayer mat with an ascending olive light ray |
| `salah-06-taslim.svg` | 6. التسليم يميناً وشمالاً | Symmetrical twin olive-branch / peace arcs radiating right then left from a central arch |

### 3. Hero & Print Cover Plates (`16:9` ratio)

- `poster-header-wudu.webp`: Text-free flat-vector editorial banner showing a traditional minimalist brass/clay ewer, water ripples, and subtle geometric tile border on `#f7f3e8` parchment.
- `poster-header-salah.webp`: Text-free flat-vector editorial banner showing a serene geometric mihrab arch, woven prayer rug pattern, and gentle dawn light arc on `#f7f3e8` parchment.

## Master Image-Generation Prompt Template

When generating any plate above with an image generator, use this locked template and swap `[MOTIF]`:

> Flat-vector editorial illustration in a calm Islamic geometric book style on a warm parchment `#f7f3e8` background. Subject: `[MOTIF]`. Strictly aniconic — absolutely no human faces, no eyes, no people, no text, no letters, no numbers. Color palette strictly limited to deep forest green `#145341`, warm terracotta clay `#c98a4b`, soft olive `#b8d178`, and pale sage `#dce7e1`. Clean uniform `2px` vector linework, generous outer whitespace margin, high contrast so it prints crisply in both full color and black-and-white grayscale.
