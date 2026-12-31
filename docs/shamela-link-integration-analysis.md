# Shamela Link (`shamela.link`) — integration analysis

**Status:** analysis only, nothing implemented.
**Date:** 2026-09-29
**Scope:** how a Waqf Toolkit tool could legitimately use `shamela.link` as a source
for scholars' books and lectures, and what to build.

---

## 1. What this actually is (the part that changes the plan)

`shamela.link` is **not** the Shamela digital library and **not** a website to scrape. It is
**"وصلة الشاملة" (Shamela Link)** — an independent, unofficial **MCP server** that exposes a
*copy* of the library to AI assistants at:

```
https://shamela.link/mcp
```

Verified from the site's own pages:

| Property | Value |
| :-- | :-- |
| Type | MCP server (Model Context Protocol), read-only |
| Affiliation | **None.** "not affiliated with shamela.ws or with the people behind the Shamela application" |
| Scale | 8,598 books · 3,190 authors · 41 categories · 34 tools |
| Cost | Free. No payment, no ads, no tracking cookies, searches not used to train a model |
| Access | **Requires a user account** + a one-time OAuth-style approval |
| Intended caller | An AI assistant (Claude, ChatGPT dev mode, Hermes Agent) |
| Public API | **None.** `robots.txt` disallows `/api/`; third-party scraper services (Parse.bot, Anakin) exist *because* no public API exists |

Two things follow immediately, and both constrain everything below:

1. **Our site is not an assistant.** Shamela Link is built to be called by Claude or ChatGPT with
   a user's own credentials. A static, server-less, no-account website like this one is the wrong
   shape of caller, and forcing it into the right shape means proxying — which the terms forbid
   (see §3).
2. **There is nothing to scrape into a corpus.** No public API, `/api/` is off-limits to crawlers,
   and official API keys are granted by email (`mail@shamela.ws`) — not self-service.

> **Verification caveat:** everything above comes from Shamela Link's public pages. I could not
> perform an MCP handshake (it needs an account), so the 34 tool names and behaviours are as
> *documented by them*, not as observed. Treat the tool surface as unverified until someone
> connects a real account.

---

## 2. The thesis: the asset is the citation, not the corpus

Shamela Link is often discussed as "8,598 books of text." That framing is a trap for this repo,
for three independent reasons:

**Legal.** The terms are explicit that the texts belong to their authors and publishers, that the
project claims no ownership, and that a rights holder can ask for a text's removal. There is **no
redistribution licence**. Copying text into our dataset files would be redistribution of works we
have not individually cleared — and a large fraction of the library is modern scholarship under
active copyright, not public domain.

**Integrity.** This repo exists to prevent the exact failure of shipping sacred and scholarly
text that *looks* reviewed but isn't. Shamela has no per-passage review metadata, no editorial
sign-off record, and no way to tell us whether a given passage is sound. Ingesting it wholesale
would mean publishing tens of thousands of passages wearing our registry's `verified` costume.
That is worse than having no feature.

**Reliability.** "The service is provided as is, with no guarantee that it will keep running."
It is an unaffiliated volunteer project with no SLA. A Waqf card that depends on it at render
time is a card that breaks.

But look at what it is actually *good* at. From their own guide, the capability that matters to us
is the last one:

> **Citation** — Build a citation to book, author, volume, and page — and verify a quotation you
> already have.

That is precisely the hole in our current data model. `ManualQuote` today is:

```ts
export type ManualQuote = {
  text: string
  author: string
  work: string
  locator: string   // ← free text. "1/142" or "ص 55" or "من座谈会 ٣" — all equally valid
}
```

A free-text `locator` cannot be verified, cannot be rendered into a consistent citation, cannot be
machine-checked, and cannot tell a reader whether it refers to a printed page or a digital
pagination. Shamela's citation tool produces exactly the structured thing we lack.

**So the correct integration is citation-shaped, not corpus-shaped:** we make our own citations
structured and verifiable; Shamela Link becomes one high-quality *way for a user to obtain the
coordinates*, alongside a physical book, a PDF, or any other library. It is a source of
coordinates, never of authority.

---

## 3. Hard constraints (quote the source, don't paraphrase it)

From `shamela.link/en/terms` (last updated 29 Aug 2026):

| Constraint | Effect on this repo |
| :-- | :-- |
| "do not mirror the whole library through it" | **Prohibits** a server-side bulk index built on this service. A cached search corpus is a mirror. |
| "Use it for research and study" | Personal, non-commercial study. Not a foundation for a public product's backend. |
| "An account gets an allowance of its own… a daily total" | Any feature must degrade politely and never retry-loop. We have no retry infrastructure today. |
| "We may suspend an account that breaks these terms" | One shared server credential = one shared point of failure and a single ban taking out all users. |
| "no guarantee that it will keep running or that its results are free of error" | Never load-bearing for a core flow. |
| "check a text against its source before you quote it… these tools do not do your verifying for you" | **They state our exact philosophy.** Our tool must enforce it, not delegate it. |

Note the mismatch with this repo's architecture, which is deliberate: `AGENTS.md` forbids
"private API endpoints" and dependencies on private repos, and requires that any cloud provider
be named in `processingNote` and `providers`. A single shared Shamela credential behind our
server would violate all three.

---

## 4. Three integrity traps they documented — each becomes a design requirement

This is the most valuable part of their documentation, and Shamela independently found problems
of exactly the class this repo is built to prevent. Each should become a field in our schema.

### 4.1 Auto-pagination is not the printed edition

> "Some books carry Shamela's automatic pagination rather than the printed edition's, and the
> citation tool says so. Do not pass it off as the edition's numbering."

A card printing `البخاري 1/142` implies a printed page. If that number came from a digital
paginate and we render it as an edition reference, we have committed a quiet lie **inside the
image**, which is the one artefact that travels. → the citation must carry
`paginationKind: 'printed' | 'auto' | 'unknown'`, and `auto` must be disclosed on the card.

### 4.2 A footnote is not the author's voice

> "A footnote is the editor's or commentator's words, not the author's. Results keep them apart —
> do not attribute a footnote to the author of the book."

This is the classic hadith-tafsir attribution error ( attributing an editor's grading to the
author), and it is the single highest-frequency way a scholarly card becomes wrong. → any block
carrying scholarly text must keep **body and apparatus in separate fields**, and a test must fail
if an apparatus string is ever rendered under the author's name.

### 4.3 An empty result is not a silent tradition

> "Search reaches only the books installed on this server. An empty result does not mean the
> Shamela library is silent, let alone the scholarly tradition."

The same class of error as a checksum mismatch or an out-of-range Quran reference: absence of
evidence in *our* collection is not evidence of absence. This repo already has the vocabulary
(`processingNote`, review states, `unverified` badges). → any scoped search must state its
denominator ("no result in this collection of 8,598 books"), never "no result found".

---

## 5. The distinction that actually matters: books vs. lectures

The request was for "scholars' talks **and** books." Those are not one content type, and forcing
them into one is the main design trap.

| | **Book** | **Talk / lecture (درس، محاضرة، خطبة)** |
| :-- | :-- | :-- |
| Author | Usually dead centuries → PD likely | Often living or recently deceased |
| Rights | Author's / publisher's, often expired | Frequently a **waqf, foundation, or channel** holds them |
| Pagination | Stable, part of the book's identity | **None.** Transcripts are not paginated editions |
| Text identity | The author's own writing | A *record of speech* — often by a transcriber |
| Citation shape | author, work, volume, page, edition | speaker, series/session, date, collection, sometimes timestamp |
| Attribution risk | Low | **High** — the transcriber is not the speaker |

Two consequences:

1. **`quote` and `lesson` must be different block kinds.** A lecture transcript shoehorned into
   `ManualQuote` would inherit a `work`/`locator` shape that does not fit it, and would print
   `unverified` for the wrong reason.
2. **A transcript is not the speaker's words.** This is §4.2 again, in a nastier form. Shamela
   warns about footnotes; a lecture transcript has the same problem at the level of the whole
   text. A `lesson` block must name the transcriber separately, or refuse to export as verified.

This is also, notably, the most *useful* thing in the analysis for this repo: a public tool that
lets a user compose a card from a scholar's talk, with the source and the transcriber named and
the rights respected, is a real service to a community that currently does this in WhatsApp
screenshots with no attribution at all.

---

## 6. Design: four tiers, only two of which we build

Ordered by risk. The point of the tiering is that **Tier 0 is worth building even if Shamela
disappears tomorrow** — because it has no dependency on them at all.

### Tier 0 — The citation contract *(build; zero permission, zero dependency)*

Make our own citations structured and honest. No connection to Shamela, no network, no keys.

```ts
/** Where a quotation physically is, and what kind of page number that is. */
export type Citation = {
  author: string
  work: string
  edition?: string
  volume?: number
  page?: number
  section?: string
  /** 'printed' = the edition's numbering. 'auto' = digital pagination. Never blur these. */
  paginationKind: 'printed' | 'auto' | 'unknown'
  /** Convenience link, never the identity. See §7 link rot. */
  url?: string
}

export type Rights = 'public-domain' | 'permission' | 'link-only' | 'all-rights-reserved'
```

Replace `ManualQuote.locator: string` with `Citation`. Then:

- Render one canonical citation string, in both locales, from the structured fields.
- A `rights` field, defaulting to the most restrictive sane value.
- **Export rule (test-enforced):** a block with `link-only` or `all-rights-reserved` rights
  exports its **citation and link only** — never the text — unless the user has ticked an
  explicit "I hold rights to this" box.
- A "verify at source" permalink carried into the PNG `iTXt` metadata and the verify QR, so the
  citation travels with the image forever.

This alone makes two existing tools better, and it is the correct home for anything Shamela-shaped
later.

### Tier 1 — A citation *client* the user runs themselves *(build after Tier 0)*

Because Shamela Link is an MCP server for assistants, the honest integration is **not our website
calling it** — it is helping a user route their *own* assistant to it, then accepting the result.

Flow:

1. User's tool page explains: connect your assistant to `https://shamela.link/mcp` under your own
   account (Claude: Settings → Connectors; ChatGPT: developer mode). One-time, their credentials.
2. User asks their assistant for the passage and the citation.
3. User pastes the answer into Card Studio.
4. Card Studio **parses the citation block** into our `Citation` type and shows it as a
   structured, editable form — never as "assistant output".
5. The user clicks **"verify at source"**, which opens the exact page and reads it themselves.

Design rules that make this safe:

- **Assistant output is always `unverified`.** It is a lead, not a source. It cannot be promoted
  without a human opening the page.
- **We never display the assistant's paraphrase as the quotation.** Only the text the user pastes
  *with* a citation, and even then marked as needing verification.
- **We store no assistant credentials and proxy nothing.** This keeps `AGENTS.md` intact: no
  secrets, no private endpoints, no server.
- This is a *generic* pattern — it works with any assistant and any library, Shamela or not.

### Tier 2 — A thin permalink resolver *(only with written permission)*

Only if Shamela Link agrees in writing. One endpoint, conceptually: given a structured citation,
return the canonical URL and confirm it resolves. Cache **permalinks, never text**. No search, no
corpus, no index. Must be disclosed per `AGENTS.md` (`processing: 'cloud-api'`, named provider).

### Tier 3 — Bulk text ingestion or a server-side search index *(REJECTED)*

- Directly violates "do not mirror the whole library through it."
- Needs a shared credential behind our server, which `AGENTS.md` forbids.
- Would publish unreviewed text under our registry — the exact failure the repo exists to stop.

Say no in writing in the doc so nobody re-litigates it in six months.

---

## 7. Two things that will bite later

**Link rot is guaranteed.** Shamela permalinks will change or die. If a URL is the *identity* of
a citation, our citations rot with them. → the durable identity is
`author + work + edition + volume + page`; the URL is a convenience that may be absent or stale.
Design the schema so a citation with **no URL** is still a first-class, exportable citation.

**The collection is a mirror, and mirrors lag.** 8,598 books is not "the tradition," and Shamela
Link itself is a copy of a copy. Coverage claims must be phrased as coverage *of this service*.
This is §4.3 again, and it is why a scoped search must always display its denominator.

---

## 8. Recommendation

**Build Tier 0 only, as one focused PR.** It is the seam everything else needs, it has no
dependency on Shamela Link, it requires no permission, and it makes the current `experimental`
Card Studio meaningfully more honest. Tier 1 is a separate, later PR once Tier 0's types have
settled and once a domain reviewer has signed off on the citation rendering in both languages.

**Do not** add a Shamela dependency to any load-bearing path. Treat it the way the repo treats
every third party: a named, disclosed, optional convenience — never a source of authority, never a
source of sacred text.

### Before any of it

- [ ] **Domain review.** Citation rendering, the rights model, and the speaker/transcriber split
      are sensitive-domain changes (`AGENTS.md`: inheritance/Quran/hadith class). A
      domain-knowledgeable maintainer must sign off. This gates Tier 0, not just later tiers.
- [ ] **Verify the tool surface** with a real Shamela Link account. Everything in §1 and §4 is
      from their public documentation, not observed behaviour.
- [ ] **Decide on `lesson` vs. extending `quote`.** I lean to a separate block kind (§5), but that
      is a schema decision with migration cost, so make it deliberately, not by accident.
- [ ] **Registry record.** If we reference Shamela Link at all, add it as a `kind: 'metadata'`
      dataset (not a text dataset) with `sourceUrl`, the "unofficial, no affiliation" note, and
      `review.state: 'candidate'`. It must never carry a text checksum, because we hold no text.
