# me. Student (طلاب) v2 UX

Builds on ux-architecture.md (bottom tabs, wizard, picker, snapshot). Changes: intent-first home, 6 personas, 4 nav items, local profile with intent.

## 1-2. Personas, journey, home action
| Persona | Real goal / anxiety | Shortest journey | Home primary action |
|---|---|---|---|
| A Bachelor applicant | Pick a country that accepts me / fear of a wrong, irreversible choice | Match (6 steps) > top 3 > country snapshot | Find my match |
| B Master's, low budget | Lowest total cost / hidden fees, no funding | Match (budget first) > "Free or low tuition" filter > snapshot costs | Countries I can afford |
| C Parent | Safe, legitimate, worth the money / scams, safety | Country > Snapshot > Safety + Sources | Is this country safe and worth it? |
| D Scholarship seeker | Fully funded place / missing deadlines | Scholarships list filtered by nationality > deadline sort | Find scholarships for my passport |
| E Residency seeker | Study > work > stay / rule changes | Match with goal "Stay after graduation" > Visa/Work section | Study to stay |
| F Admitted student | Visa, housing, arrival checklist / deadline panic | Me > "My country" > Next steps checklist | What do I do next? |

Home has ONE primary button (full width). Its label is set by saved intent; first visit default is "Find my match". The other five intents sit as a "I want to..." chip list below it (2 taps to any journey).

## 3. IA and navigation
- Mobile bottom tabs (4): Home, Explore, News, Me. Match is a prominent button on Home and Explore, not a tab. Community is inside Me > Clubs and per country (login only here). Advisor is the search bar's "Ask" mode.
- Desktop: top bar Home / Explore / Compare / News / Clubs, search, language menu (not a native select), Me.
- Pages: Home; Match wizard + results; Explore (Countries, Majors, Universities, Scholarships); Country (snapshot, 7 sections, news, clubs); Major; University; Compare; News (Urgent first); Ask; Next steps checklist (admitted); Clubs; Me (profile, saved, language, sources); Methodology; 404.
- Where things live: confidence legend only in Methodology plus an "i" sheet; compare entered from cards; shortlist in Me.

## 4. Home wireframe (priority order)
1. Headline: "Where to study? Sourced answers." One line.
2. Primary button.
3. Intent chips (5).
4. Urgent news strip (1 headline, only if Urgent exists).
5. Returning user card (replaces 2-3 if profile exists): "Continue: Engineering, 3 countries".
6. Popular countries chips, ask box, trust strip.

390x844 above the fold: top bar 48, headline, button 56, 5 chips stacked as 2 columns, news strip, first row of popular countries; bottom bar visible.
1366x768 above the fold: headline and primary left (480 px), intent chips right; below on the same screen: news strip and popular countries row. No content below 700 px needed for any decision.

## 5. Country page
First screen (no scroll at 390 px beyond header): name + coverage chip, 6 tiles: Cost (tuition range, living estimate), Language, Visa/Work (hours, post-study stay), Next deadline (date + days left), Top rank (QS best university), What changed (count of changes in 90 days, tap expands old > new). Each tile: value, confidence dot, "Not documented yet" if missing. A tile tap scrolls to its section.
Disclosure: L1 tiles, L2 accordions with one-line summaries, L3 "Show 5 more", source in an "i" sheet. "For your passport" facts pinned first. Sticky "Save / Compare".

## 6. Personalisation without accounts
Store tolab.profile {level, fields, nat, budget, langs, goals, intent}. Ask only during Match (autosave per step) or lazily: nationality when a visa/scholarship tile needs it ("Add passport to see your rules"). Show "Saved on this device. Clear" in Me. Export/import as a code for device change. Login only for creating clubs posts, replies, reports; reading clubs stays open. Never for saving, matching or compare.

## 7. Test plan (n=5 per persona group, mobile + one RTL run)
Tasks and success:
1. From cold home, start matching in under 10 s; success = first question seen, 4/5.
2. Find tuition and visa work hours for Germany in under 30 s without search.
3. Master's, 8k budget: shortlist 2 countries; success = both within budget.
4. Find a scholarship deadline for your passport.
5. Compare 2 countries and say which source is verified.
Metrics: time to first fact, wizard completion %, primary-button tap rate, task success rate, error/backtrack count, "not documented" exposure per session, return visit within 7 days (local flag), trust score (post-task 1-5 on "I trust this info").

## 8. States, a11y, RTL
- Empty: matcher zero results shows the one relaxation that helps most; scholarships none: show nearest deadlines; clubs empty: 3 pinned FAQs; no profile: "Answer 6 questions".
- Error: one component (cause, Retry, Home); offline shows cached page with "last updated" bar; unsupported translation shows "EN" chip.
- WCAG 2.2 AA: targets 24 px min (aim 48); focus not obscured by sticky bars (2.4.11); visible focus 3:1; dragging has click alternative (2.5.7); consistent help location: Ask in the same spot (3.2.6); no re-entering profile data (3.3.7); accessible auth with no cognitive test (3.3.8); contrast 4.5:1; status via role="status", focus to h1 on route change; reduced motion; 200% zoom, 320 px reflow.
- RTL: logical CSS, mirror chevrons/progress/swipe, keep numbers, ranks and university names in bdi, one digit-system setting, test mixed-direction tiles and the picker with Arabic normalisation.
