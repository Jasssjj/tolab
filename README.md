# me. Student (طلاب) — study-abroad information platform (MVP)

Two ways to browse: **by country** or **by major**. Each country page covers admission, tuition, housing,
residency/visa, work rights, scholarships and cost of living; every item links to its official source.
UI languages: English, Arabic (RTL), French, German, Spanish, Chinese, Hindi.

## Run
```bash
npm install
npm run seed          # sample data (7 countries, 8 majors, 24 facts)
npm run import:world  # all countries (7 languages) + ~10,000 universities from data/world_universities.json
npm start         # http://localhost:3000
npm test          # extractor, robots, collector, API
```
Requires Node >= 22.13 (uses built-in `node:sqlite`).

## Automatic collection
```bash
npm run collect                       # crawl every active source's crawl_urls
npm run collect -- --source daad      # one source
```
Pipeline: sources → polite fetch (robots.txt, rate limit) → text extraction → multilingual keyword
classification → **pending** facts (never published automatically) → human review → published.

Review queue (set `ADMIN_TOKEN` first):
```bash
curl -H "x-admin-token: $ADMIN_TOKEN" localhost:3000/api/admin/pending
curl -X POST -H "x-admin-token: $ADMIN_TOKEN" -H 'content-type: application/json' \
     -d '{"text":{"ar":"…"}}' localhost:3000/api/admin/facts/ID/approve   # or /reject
```

## Student profile, "for you" and comparisons
* **Profile** (nationality, major, level, study language) is saved in the browser only (`localStorage`); nothing is sent to or stored on the server except as query parameters.
* **Nationality-specific rules:** `facts.nationality` holds comma-separated ISO codes; `?nat=EG` hides rules that apply only to other nationalities and flags the ones that apply to you.
* **/api/recommend?major=&level=&lang_ability=&nat=** lists countries from the database that offer the major (it matches data; it never predicts admission chances).
* **Comparisons:** `#/compare/country|major|test/A/B` (API: `/api/compare/countries|majors|tests`). Eight language tests are seeded (IELTS, TOEFL, PTE, Duolingo, TestDaF, DELF/TCF, DELE, HSK).

## World coverage levels
Every country appears, with a coverage level derived from its data: **verified** (>= 4 categories confirmed by an editor),
**basic** (some published facts) or **listed** (name + universities only, with a "being prepared" notice).
Territories with no universities are hidden from the home grid. Dataset: Hipo university-domains-list (re-download to refresh).

## Important
* All seeded facts are marked **sample** and shown with a warning badge; verify each against its source before launch.
* Add sources by inserting rows in `sources` (type: government | university | website, with `crawl_urls`).
* Full design, roadmap and risks: `docs/DESIGN.ar.md`.

## Research imports
`npm run add-sources` registers official sources for target countries; `npm run import-facts -- data/imports/wave1-research.json` loads researched facts as **pending** (never published) with source URLs. Approve them in admin.html after checking each source.
