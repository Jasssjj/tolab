# Tolab (طلاب) UX architecture

Basis: read of `public/app.js`, `index.html`, `landing.html`, `style.css`. Today: one top bar (brand, compare, advisor, language `<select>`), home = hero + search + profile form + country/major tabs + grid of 200+ cards, country page = flat list of facts with a sticky chip nav. Design target: phone first (360 px), one-handed, slow networks, 7 languages, one RTL.

Findings that drive the design:
- Home asks for the profile (4 selects) before it gives value. Move it into the matcher.
- `app.js` saves `profile.nat` but `ask()` reads `prof.nationality`, so the advisor never gets the nationality. Fix when implementing.
- `main` has `aria-live="polite"`, so every route change re-announces the whole page. Replace with a focus move (section 7).
- Facts carry `confidence` (sample/auto/verified) and country `coverage` (verified/basic/listed). These are the trust model. Keep them, but compress their display.

---
## 1. Primary navigation

**Mobile (< 768 px): bottom tab bar, 5 items, plus a slim top bar.** The thumb reaches the bottom; with 200+ countries, most taps are browsing.

| # | Tab | Route | Notes |
|---|-----|-------|-------|
| 1 | Home | `#/` | Decision entry (section 2) |
| 2 | Explore | `#/explore` | Countries / Majors / Universities. Replaces the current home grid and its tabs |
| 3 | Match (centre, emphasised) | `#/match` | Wizard. Filled-circle icon, the only coloured tab |
| 4 | Community | `#/community` | News feed on top, country forums below. Badge dot for new news only |
| 5 | Me | `#/me` | Saved profile, saved countries, compare shortlist, language, about/sources |

- Advisor (Q&A) is not a tab. It is the search bar's second mode ("Ask a question") and a floating "Ask" button on country pages. Compare is entered from "Compare" on a country card or from Me (shortlist of 2-3).
- Top bar: height 48 px. Start side: brand mark. End side: language button (globe + current code, opens a bottom sheet, not a native 7-item select) and search icon. On inner pages the brand is replaced by Back (chevron mirrored in RTL, label = parent name, not the word "Back").
- Bar rules: 56 px high plus `env(safe-area-inset-bottom)`. Icon 24 px plus 12 px label, min target 48x48. Label max 1 line, truncate with `…`; Chinese/Hindi labels must fit at 12 px (test "社区", "समुदाय"). Hide the bar on the wizard (it has its own footer) and while the keyboard is open (`visualViewport` resize).
- Active state: filled icon plus 2 px top indicator plus `aria-current="page"`. Never colour alone.
- Tapping the active tab scrolls to top, second tap resets its stack (Explore returns to its root).

**Desktop (>= 768 px):** same 5 destinations as a top bar (brand, 5 links, search field, language menu). No sidebar. Content max-width 980 px, as today.

**RTL behaviour (Arabic):**
- Use only logical CSS (`inset-inline`, `margin-inline`, `padding-block`). Tab order is DOM order, so Home is first in the DOM and appears at the right in RTL. Do not reverse the array in JS.
- Mirror: back/forward chevrons, progress bars (fill grows from the inline start), carousels, swipe direction, "next" arrows, sticky section nav scroll origin (`scrollLeft` is negative in RTL, so use `scrollIntoView({inline:'center'})`, never manual `scrollLeft` math).
- Do not mirror: play/media icons, the search magnifier, clocks, check marks, flags, charts' time axis (Latin-digit timelines stay LTR).
- Mixed text: wrap university names, URLs, rank numbers and currency in `<bdi>` or `dir="auto"`. Numerals: Arabic UI uses Western digits (0-9) for tuition and ranks, to match sources. Make that one global setting, not per field.
- Fonts: system stack stays; add `font-size` bump of 1 px for Arabic and Devanagari (taller line box, `line-height:1.8`). Chinese: no italics, no letter-spacing.
- Language switch keeps the current route and scroll position; do not reload `meta` and re-render the home (it does today). Store `tolab.lang`, set `lang`+`dir` on `<html>` before first paint to avoid a flash.

---
## 2. Home as a decision flow

Goal: a first-time visitor picks a path within 10 seconds. **One primary action: "Find my best match" (2 minutes, no sign-up).** Everything else is secondary.

Layout, top to bottom, 360 px viewport, no scroll needed for 1-3:
1. **Headline + one-line promise** (1 line each): "Where should you study? Answers with sources." No hero image.
2. **Primary button, full width, 56 px:** "Find my match - 2 min". Under it, small grey text: "No account. Saved on your device only."
3. **Secondary row, two outlined buttons side by side:** "I know the country" / "I know the major". Each opens the searchable picker (section 5) as a bottom sheet, then goes straight to the page. No intermediate grid.
4. Below the fold, in this order: (a) **Returning-user card** (replaces 1-3 when a profile exists): "Continue: Engineering in Germany, Canada, Turkey" with "See results" and "Edit answers". (b) **Latest news** - 3 headlines, one line each, "All news". (c) **Popular countries** - horizontal chip scroller of 8 verified-coverage countries, "See all 200+" to Explore. (d) **Ask a question** - single input (the existing advisor), 3 example chips. (e) Trust strip: "Verified / Auto-collected / Sample" with one-line explanation and link to sources.
5. Global search stays in the top bar, not in the page body.

10-second path: land, read headline (3 s), tap primary or secondary (5 s), first wizard question visible (<10 s). Metrics to track: tap rate of primary vs secondary, wizard start-to-finish rate, time to first fact viewed.

Rules: no carousel hero, no auto-playing anything, no profile form on home, no country grid on home, no cookie wall before the headline (non-blocking bottom banner, decline-by-default for non-essential). Desktop: same order, primary button 280 px wide, news and popular countries side by side.

Landing (`landing.html`) keeps marketing; its single CTA becomes "Find my match" deep-linking to `/app#/match`.

---
## 3. Country page for long content

Structure (top to bottom):
1. **Header (non-sticky):** flag, name, coverage chip, "Save", "Compare", overflow menu. Under it a **Snapshot card** (section below).
2. **"What changed recently"** strip, only if there is a change in the last 90 days: one row, "Updated 12 Nov: tuition rules (2 changes)". Tap expands a list: date, field, old -> new, source. Chips on the facts themselves show a small "New" dot for 30 days. No strip when nothing changed (do not show "no changes").
3. **Sticky section nav** (see below).
4. **Sections** in fixed order: Admission, Tuition & costs, Housing, Residency/visa, Work, Scholarships, Life, then Majors, Universities, Community (forum preview + "Open forum"), News for this country, Sources.
5. **Sticky bottom action** on the page (above the tab bar): "Is this country a match?" shown only when a profile exists and shows the match score summary.

**Snapshot card (the first 5 facts, scannable in 5 s):** a 2-column grid of key-value tiles: Tuition (range), Teaching language, Typical visa length, Work allowed (hours/week), Scholarship available (yes/no/not documented). Each tile = label (12 px grey), value (18 px bold), tiny confidence dot. Tiles are links that jump to the matching section.

**Sticky section nav:**
- Position sticky under the top bar (`top: 48px`), height 44 px, horizontal scroll, snap, fade masks at both ends, no wrapping. The current chip is set by `IntersectionObserver` (`rootMargin: -96px 0px -60% 0px`) with `aria-current="true"`; auto-scroll the chip into view with `inline:'center'`.
- Tap = `scrollIntoView` with `scroll-margin-top: 104px` on each section. Update the URL with a history `replaceState` only, not new history entries (Back must leave the page, not walk the sections).
- Add a "Jump to" button at the nav's end that opens a sheet with all sections plus Sources (for 10+ sections and for screen reader users).

**20+ facts without overwhelm: progressive disclosure in three layers.**
- Layer 1: Snapshot (5 tiles).
- Layer 2: per section, an **accordion** (`<details>`-style, buttons with `aria-expanded`). Default state: first section open, others closed on phones; all open on desktop >= 1024 px. Closed header shows the section name, fact count and a one-line summary of its top fact ("Tuition: free at public universities, small semester fee"). "Expand all / Collapse all" at the top of the list. Open state persists per section for the session.
- Layer 3: inside a section show the top 3 facts (ranked by relevance to the profile: `for_you` first, then verified, then by recency); "Show 5 more" reveals the rest. A fact card is compact: text (max 4 lines then "More"), then a single meta line: confidence icon, source name, date checked. The long source type text and the translation-fallback badge move behind an "i" button (bottom sheet) except when the text is not translated; then show a one-word chip "EN" on the card.
- Nationality-specific facts (`for_you`) get a pinned "For your passport" sub-group at the top of the section, with a soft highlight and an explanation line; others say "Applies to: <countries>" collapsed to "3 nationalities".
- Search in page: a "Find in this country" field inside the Jump sheet filters facts by keyword and expands matching sections.
- Universities: keep paged list; add QS rank chip (`QS #123`, tooltip/sheet "QS World University Rankings, year"), filter chips (Major, Language, QS top 100/500), sort (QS rank, name). Unranked shows "Not ranked" in grey, never "0" or blank.

---
## 4. Matcher as a step-by-step wizard

Route `#/match/<step>`; each step has its own history entry so the Back button goes to the previous question. Answers write to the profile on every step (autosave), so leaving never loses work.

**Steps (6 questions plus results; target 90 seconds):**
1. Study level (Bachelor / Master / PhD / Not sure) - single choice cards.
2. Fields you like (pick up to 3 from 8 groups, e.g. Engineering, Health, Business, Arts...). Groups, not 38 raw majors. Optional "I know my major" opens the major picker.
3. Your nationality (picker, section 5; prefilled from locale guess shown as a suggestion, not selected).
4. Study language (English only / Arabic ok / Local language ok / Any).
5. Yearly budget in USD, 4 bands as cards (Under 5k / 5-15k / 15-30k / Any) plus "Not sure".
6. What matters most (pick up to 2: Low cost, Work rights, Scholarships, Stay after graduation, University ranking, Safety/life).

**Component spec:**
- Header: Back button (start), step text "Step 3 of 6" (end), under it a 4 px progress bar (`role="progressbar" aria-valuenow aria-valuemax`), fill from inline start. Skip/"Not sure" is on every step as a text button, never a dead end. A "Save and exit" link in the header.
- Body: one question per screen, 22 px title, 1-line helper, answers as large cards (min 56 px high, full width, 8 px gap), radio/checkbox semantics (`role="radiogroup"` / group of checkboxes). Selecting a single-choice card auto-advances after 250 ms, with a visible "Next" button that is always present (do not rely on auto-advance for assistive tech; disable auto-advance if a screen reader is detected or the user turns on "reduce motion").
- Footer (sticky): primary "Next" (disabled until valid, or "Skip" when the step is optional), plain text "Back".
- Defaults: nothing is pre-selected except the language (from the UI language) and budget "Any". Pre-selection of answers biases results. Prefill from saved profile and show "From your last visit".
- Live hint line under the progress bar: "~120 countries still match" (updates on each answer, from `/meta` counts). This rewards each step and warns of 0 results early ("No country fits all of this. Try relaxing budget").

**Results page `#/match/results`:**
- Top: summary chips of the answers (tap one to edit that step only, return to results). "Share/Save" and "Start again".
- List of **top 5 countries** as cards, then "Show 10 more". Card: flag, name, match label (**Strong / Good / Partial** with a 3-segment bar, not a percentage, which would imply false precision), 3 "why" lines (check marks: "Teaches in English", "Free tuition at public universities", "Work 20 h/week"), 1 "watch out" line (amber: "Visa needs proof of funds"), best-matching major chips, QS chip for the top 2 universities, buttons "Open country" and "Add to compare".
- Second block: **top 5 majors** (same card pattern, smaller), with "countries offering it".
- Third: "Refine" accordion with the 6 answers as editable controls; changes reflow results live.
- Explain the score in one expandable "How we matched" (criteria used, weights equal unless user chose priorities, which facts are missing). Cite data sources.

**Showing "not documented" without looking broken:**
- Never show "N/A", "-", "null", or an empty tile. The wording is "Not documented yet" with a muted "info" icon, grey text (contrast >= 4.5:1), and a "Tell us / Suggest a source" action that opens the country forum thread for that fact.
- In matcher cards, group at the bottom as one line: "3 of 6 criteria not documented: Work rights, Scholarships, Housing". These criteria are **excluded from the score and the label says so** ("Based on 3 of 6 criteria"). A country with fewer than 2 documented criteria goes to a separate "Not enough data to rank" group, below the ranked list, never silently dropped or ranked low.
- On country pages the same phrase is used inside a section; an all-empty section collapses into a single line row "Admission: not documented yet" rather than an open empty box. `listed` coverage countries show one explanatory banner ("We list universities here; detailed rules are coming"), not 7 empty headings.
- Tone: neutral and honest, never an error style (no red, no warning triangle).

---
## 5. Searchable country/major picker (mobile and RTL/CJK safe)

Replace native `<select>` with 200+ options (profile, compare, wizard step 3). Keep a native `<select>` as the fallback when JS fails.

**Pattern: field that opens a full-height bottom sheet (phone) or an anchored popover (desktop).**
- Trigger: a button styled as an input (`aria-haspopup="dialog"`) showing the current value with its flag, or the placeholder. Not an editable text box (avoids keyboard opening before the user wants it).
- Sheet: title, a search input (`type="search"`, `enterkeyhint="search"`, `autocomplete="off"`, `autocapitalize="off"`, `spellcheck="false"`, font 16 px so iOS does not zoom), a close button, then the list. Search auto-focuses on desktop only; on phones focus it when the user taps the search field to avoid the keyboard hiding half the list.
- Lists: sections "Suggested" (from locale, saved, recent 3) then A-Z (or, for zh, grouped by pinyin initial; for ar, by Arabic letters; hi, by Devanagari order) with a sticky letter header. Virtualise: render about 30 rows, windowed, 48 px each. Row = flag + name + (optional) small secondary name in the other script ("Germany - ألمانيا").
- **Matching must be script-aware and forgiving:**
  - Normalise both sides: Unicode NFKD, strip combining marks (accents in fr/es/de/hi), lowercase, trim.
  - Arabic: remove tashkeel and tatweel; fold alef forms (أ إ آ -> ا), ta marbuta (ة -> ه) and alef maqsura (ى -> ي); optional "ال" prefix stripping so "المانيا" and "مانيا" match.
  - Chinese: match on substring of the Chinese name, **plus pinyin and initials** ("deguo", "dg") and Traditional/Simplified fold; do not require a space-delimited token. For Hindi match on the Devanagari name and a Latin transliteration.
  - Always search all language names plus the ISO code and common aliases (UK, USA, UAE, Korea, Turkiye/Turkey, "Deutschland"), not only the UI language.
  - Ranking: exact > prefix > word-prefix > substring > fuzzy (edit distance 1 for strings >= 5 letters). Highlight matches with `<mark>`.
  - IME: ignore `input` events while `compositionstart..compositionend` is active; run the filter on `compositionend`. Debounce 80 ms (local data, no network). Never filter in the middle of Chinese/Japanese composition.
- Data: ship a compact, preloaded index of {code, names per language, aliases}; a few KB. No API call per keystroke.
- Selected row has a check mark and `aria-selected`. Multi-select (matcher majors) shows chips above the list with remove buttons and a "Done (2)" sticky button.
- Empty search result: "No country found for 'xyz'" with the closest suggestion and "Clear search". Never a blank list.
- RTL: sheet mirrors, letter index (if any) on the end edge, close button at the start of the header. Keep search input `dir="auto"` so a Latin query in an Arabic UI aligns correctly.
- Escape or system Back closes the sheet and returns focus to the trigger; the sheet is a real `role="dialog" aria-modal="true"` with a focus trap and `inert` on the page behind.
- Majors (38): same component, but with 8 group headers instead of A-Z, and a "Popular" block.

---
## 6. Empty states and loading states

**Loading.** Skeletons, not spinners, for any wait over 300 ms; show nothing for under 300 ms (no flash).
- Skeleton shapes match the final layout: country card grid (6 grey cards with flag circle), country page header + 5 snapshot tiles + 3 collapsed section bars, wizard results (5 card outlines). Shimmer animation off under `prefers-reduced-motion` (static grey).
- Lists that page (universities, news, forum): 3 skeleton rows at the bottom, plus "Load more" button; do not use infinite scroll (footer and tab bar stay reachable, and screen readers cope).
- Keep the previous page visible until the next is ready when the delay is < 1 s, with a 2 px top progress line (`aria-busy="true"` on `main`).
- Slow (> 8 s) or offline: replace skeleton with "Taking longer than usual. Retry" and, if offline, show the last cached page with an "Offline - last updated 12 Nov" bar. Cache `meta`, picker index and visited country pages (service worker or `localStorage`).
- Language switch: keep content visible, dim to 60 % and swap when the new language is ready; announce "Language changed to Français".

**Errors.** One component: icon, one sentence cause ("We could not load Germany"), "Try again" button, link to Home. Not found route (`#/country/xx`): "We have no page for 'xx'" with the picker opened.

**Empty states (message + one useful action each):**
| Place | Text | Action |
|-------|------|--------|
| Search no results | "Nothing found for 'xyz'." | Show spelling tips, "Ask the advisor" |
| Matcher, 0 matches | "No country fits all of your answers." | Show which answer removes most limits ("Raise budget to 15k: 14 countries") |
| Saved / shortlist | "Nothing saved yet." | "Browse countries" |
| Compare, 0-1 chosen | Two ghost slots "Add a country" | Opens the picker |
| Community forum, no posts | "Be the first to ask about <country>." | "Ask a question" (shows rules and "no personal data" note) |
| News, none | "No news for <country> this month." | "See all news" |
| Universities, filter no hit | "No universities match these filters." | "Clear filters" |
| Country page, `listed` | One banner (section 4) | "Ask the advisor", "Suggest a source" |
| Profile (Me), no data | "Answer 6 questions to personalise." | "Start the matcher" |

Forum and news first-load must not look dead: seed each country forum with 3 pinned official FAQs and the facts themselves.

---
## 7. Accessibility checklist

**Keyboard**
- [ ] Every control reachable by Tab in visual order; logical order flips with `dir`, never with `tabindex > 0`.
- [ ] Bottom bar and tabs: roving tabindex, Left/Right (mirrored in RTL), Home/End; `role="tablist"` only for true tabs (home Country/Major toggle) - the bottom bar is a `<nav>` of links with `aria-current`.
- [ ] Picker: Up/Down moves the active option, Enter selects, Esc closes, typing filters; implement as a combobox/listbox (`aria-activedescendant`) or a dialog list with real buttons; test both on VoiceOver and TalkBack.
- [ ] Accordions: Enter/Space toggle, `aria-expanded`, `aria-controls`. Sticky nav chips are links, in a `<nav aria-label="Sections">`.
- [ ] "Skip to content" link first; visible on focus.
- [ ] No keyboard traps; dialogs trap focus and return it to the trigger on close.

**Screen readers**
- [ ] Remove `aria-live` from `main`. On route change: update `document.title`, move focus to the page `<h1>` (`tabindex="-1"`), and announce through a single visually hidden `role="status"` region ("Germany, loaded").
- [ ] One `<h1>` per route; headings in order; sections use `<section aria-labelledby>`.
- [ ] Wizard: step change moves focus to the question heading; progress exposed ("Step 3 of 6"); results count announced via `role="status"` ("12 countries match").
- [ ] Confidence and coverage badges have text, not only colour, and read in context ("Verified, source: Ministry of Education, checked 12 Nov").
- [ ] Icon-only buttons have `aria-label` in the UI language. Flags are decorative (`aria-hidden`), the country name carries the meaning.
- [ ] Every element's language is right: `lang` on UI root, `lang="en"` on untranslated fallback facts, `dir="auto"` on user content (forum).
- [ ] Forum posts: list semantics, timestamps with `<time datetime>`, report/flag button labelled with the post author and excerpt.

**Focus and targets**
- [ ] Visible focus ring: 2 px solid, 3:1 against adjacent colours, offset 2 px; never `outline:none` without replacement. Sticky bars must not cover the focused element (`scroll-padding-top: 104px; scroll-padding-bottom: 72px`).
- [ ] Touch targets >= 44x44 CSS px (aim 48), 8 px spacing.
- [ ] Text contrast >= 4.5:1 (muted grey `#5d6882` on `#f6f7fb` is about 5.3:1, ok; chip text on `#e8f0fe` must be checked; amber `#8a5a00` on `#fff4d6` is ok).
- [ ] Respect text zoom to 200% and 320 px width without horizontal scroll (except the section nav); no fixed heights on text containers; font in `rem`.

**Motion and sensory**
- [ ] `prefers-reduced-motion: reduce`: no smooth scroll (`scroll-behavior:auto`), no shimmer, no auto-advance delay, no card hover lift, progress bar jumps instead of animating.
- [ ] No auto-playing media, no timers that remove content, no information by colour alone (match label also has text and a segment count).
- [ ] Support `prefers-color-scheme` and `forced-colors` (borders on cards and chips must stay visible with `border: 1px solid` under forced colours).
- [ ] Forms: every input has a visible `<label>`; errors are text next to the field with `aria-describedby`; do not use placeholder as the label.

**Test plan:** axe-core in CI on 7 languages x 5 key routes; manual passes: TalkBack + Chrome (Arabic), VoiceOver + Safari (English), NVDA + Firefox (keyboard), 200 % zoom, reduced motion on, Chinese IME composition in the picker.
