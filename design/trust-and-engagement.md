# Tolab (طلاب): trust and engagement design
Scope: how the platform shows where facts come from, how fresh they are, how news and the forum stay safe, how the matcher stays honest, and how the product earns a return visit without hype. Grounded in the current code: `facts.verified_at` and `confidence` (sample / verified / auto) exist in the DB but `factHtml()` in `public/app.js` shows no date; `news` has `published_at`, `source_name`, `kind` (decision / university); the forum already rejects links, e-mails, phones and messengers, rate-limits 5 posts per 10 min per IP, and hides a post at 3 reports.
Principle: say what we know, where it came from, when, and what we do not know. Never imply more certainty than the data has.
Fix first: (a) fact cards show no date, so expose `verified_at` or the collection date; (b) the advisor reads `prof.nationality` but the profile saves `nat`, so the advisor never sees nationality; (c) the matcher returns a numeric `score`, which must not be displayed (section 5).
---
## 1. Anatomy of a fact card and a news card
### Fact card (every fact, everywhere: country page, compare, advisor, matcher reasons)
```
[category icon] Tuition & fees                         [Verified]   <- badge, top-end corner
Tuition for non-EU undergraduates is about EUR 12,000 a year.       <- the fact, plain text
-----------------------------------------------------------------
Source: Ministry of Education (Government body)  ->  opens in new tab
Checked 14 Oct 2026 · 6 weeks ago        [Applies to: Omani citizens]
[Report a problem]                                   [Why this badge?]
```
Rules for each line:
1. Fact text first, never a headline that rewords it. One fact per card.
2. Badge sits at the same corner on every card, same width per language, so the eye learns it. Colour is never the only signal: each badge has an icon and a word.
   - Verified: check-in-circle, green. "A person compared this with the source."
   - Auto-collected: document icon, amber. "Read from an official page, no person has checked it yet."
   - Sample: dashed outline, violet. "Example only. Do not rely on it."
3. Source line: name, type in brackets (Government body / University / Website), link. If no source URL exists, show "No source link" in warning style and force the badge down to Sample. A fact without a source cannot be Verified.
4. Date line has two parts: absolute date plus relative age ("Checked 14 Oct 2026 · 6 weeks ago"). Dates are localised; Hijri is an option for Arabic. Verified cards say "Checked", auto cards say "Collected", sample cards show no date.
5. Applicability chip (existing `natBadge`) goes on the date line, not next to the badge, so it is not mistaken for a trust level.
6. "Why this badge?" opens a 3-line popover explaining the three levels and the check done.
7. "Report a problem" (fact-level) sends the fact id and a reason to editors; reported facts show "Under review" until answered.
8. Language fallback tag (existing `fallback`) stays: "Shown in English" with the translated badge states: machine or none, never implying the English text is the original unless it is.

| Key | English | Arabic |
|---|---|---|
| badge.verified | Verified by an editor | موثّق من محرر |
| badge.auto | Auto-collected, not yet reviewed | جُمع آلياً، لم يُراجع بعد |
| badge.sample | Sample, do not rely on it | بيانات تجريبية، لا تعتمد عليها |
| badge.verified.tip | An editor compared this with the source on the date shown. | قارن محرر هذه المعلومة بالمصدر في التاريخ المعروض. |
| badge.auto.tip | Our tool read this from the source page. No person has checked it yet. | قرأتها أداتنا من صفحة المصدر ولم يتحقق منها أحد بعد. |
| badge.sample.tip | Written as an example to show how the page works. It may be wrong. | كُتبت مثالاً لتوضيح عمل الصفحة وقد تكون خاطئة. |
| src.label | Source | المصدر |
| date.checked | Checked {date} · {ago} | روجعت في {date} · قبل {ago} |
| date.collected | Collected {date} · {ago} | جُمعت في {date} · قبل {ago} |
| date.none | No date recorded | لا يوجد تاريخ مسجل |
| src.missing | No source link. Treat as unconfirmed. | لا يوجد رابط مصدر. اعتبرها غير مؤكدة. |
| fact.report | Report a problem | أبلغ عن خطأ |
| fact.reported | Thanks. An editor will look at it. | شكراً. سيراجعها محرر. |
| fact.review | Under review | قيد المراجعة |

### News card
```
[Official source]  Decision · Ireland                      9 Nov 2026 · 19 days ago
Student visa fee changes for 2027 intake                   <- title, max 2 lines
Two-sentence summary written by an editor, not copied from the source.
-----------------------------------------------------------------
Source: Irish Immigration Service (Government body)   [Read at source ->]
[Auto-collected]  [Affects: Residency & visa]           [Report]
```
- Top-start label is the source class (section 3), top-end is the publish date of the source article, not our import date. If `published_at` is empty show "Date not stated by source" and sort it last.
- Summary is ours, short, and never quotes more than one short phrase. The link to the original is the primary action.
- "Affects" chip links to the matching fact category on the country page, so a news item can lead to a fact that an editor should update. An open news item that contradicts a published fact shows a banner on that fact: "A newer announcement may change this. See news from 9 Nov."
- Confidence badge uses the same three-level badge as facts (`news.confidence` already exists).
---
## 2. "Last verified" and "may be outdated" rules
Age is computed from `verified_at` for Verified and Sample facts, and from the collection date for Auto. Thresholds are per category because the cost of being wrong differs.

| Category | Fresh | Aging (soft note) | May be outdated (warning) | Hidden from matcher and advisor reasons |
|---|---|---|---|---|
| Residency and visa | up to 60 days | 61 to 120 | over 120 | over 365 |
| Tuition and fees | up to 120 days | 121 to 240 | over 240 | over 540 |
| Admission requirements | up to 180 days | 181 to 300 | over 300 | over 730 |
| Work while studying | up to 120 days | 121 to 240 | over 240 | over 540 |
| Scholarships | up to 90 days | 91 to 180 | over 180 (or deadline passed) | over 365 |
| Housing | up to 180 days | 181 to 365 | over 365 | not hidden |
| Cost of living | up to 270 days | 271 to 450 | over 450 | not hidden |

Notes:
- Deadlines override the table. A scholarship or intake fact with a stated date in the past shows "This deadline has passed" and drops to the bottom of its section.
- A news item that touches the same country and category as a fact, published after the fact's check date, shifts the fact one step older (Fresh to Aging, Aging to Warning). This is computed, not editorial.
- Thresholds live in one config object so editors can tune them after seeing real change rates (metric 6).
How the UI warns (three states, no red alarm for ordinary age):
1. Fresh: date line in normal grey. Nothing else.
2. Aging: date line gets a clock icon and soft amber text: "Checked 5 months ago. Rules like this change, so confirm at the source."
3. May be outdated: card gets an amber left border (right border in RTL) and a banner line above the fact: "This may be out of date. Last checked 11 months ago. Confirm at the source before you act." The primary link becomes "Check the current rule at the source".
4. Beyond the hide threshold: the fact collapses to one line: "Older information, hidden to avoid misleading you. Show anyway". The matcher and advisor do not use it and say so (section 5).
Country page header shows a one-line freshness summary built from facts: "7 of 9 facts checked in the last 4 months. Oldest: housing, 13 months." Clicking it scrolls to the oldest fact.

| Key | English | Arabic |
|---|---|---|
| age.aging | Checked {ago}. Rules like this change, so confirm at the source. | روجعت قبل {ago}. أنظمة كهذه تتغير، فتأكد من المصدر. |
| age.stale | This may be out of date. Last checked {ago}. Confirm at the source before you act. | قد تكون قديمة. آخر مراجعة قبل {ago}. تأكد من المصدر قبل أن تتصرف. |
| age.hidden | Older information, hidden to avoid misleading you. | معلومة قديمة أخفيناها حتى لا تضللك. |
| age.show | Show anyway | اعرضها رغم ذلك |
| age.deadline | This deadline has passed. | انتهى هذا الموعد. |
| age.newer | A newer announcement may change this. | قد يغيّر إعلان أحدث هذه المعلومة. |
| age.summary | {n} of {m} facts checked in the last {k} months. Oldest: {cat}, {ago}. | روجعت {n} من {m} معلومة خلال آخر {k} أشهر. الأقدم: {cat}، قبل {ago}. |

---
## 3. News card and news page
Page: `#/news`, plus a compact "Latest" strip on each country page (3 items, link to the filtered page). Today the data model supports `country` and `kind`; the rest of the filters below need one new column (`source_class`) and a topic mapping.
### Source flags (one per card, always visible)

| Flag | Meaning | Rule for assigning | English | Arabic |
|---|---|---|---|---|
| Official | Issued by the body that makes the rule | Source domain is on the editor-maintained allowlist of government and ministry domains, or the university's own newsroom for university news | Official source | مصدر رسمي |
| Institution | The university or agency talking about itself | University domain for a decision that is not law (for example fee announcements) | From the institution | من المؤسسة نفسها |
| Secondary | Press or aggregator reporting on a decision | Anything else | Secondary source, check the official one | مصدر ثانوي، راجع المصدر الرسمي |

- Secondary items must show the official link when the editor knows it: "Official notice: [link]". If unknown: "We have not found the official notice yet."
- Secondary items are never used to create or update a Verified fact. They can only trigger an editor review task.
- A news item is never shown as "Verified" just because the outlet is famous. The confidence badge applies to our summary, the flag applies to the source.
### Filters (chips under the page title, all combinable, state kept in the URL hash)
1. Country (multi-select, defaults to profile country if saved, with a visible "Showing for: Oman, change" chip).
2. Type: Decisions / University news (existing `kind`).
3. Source: Official only (toggle, off by default, remembered per device).
4. Topic: Visa and residency, Fees, Admission, Scholarships, Work. Maps to fact categories.
5. Time: Last 30 days (default) / 6 months / All.
6. "Affects my profile" toggle, visible only when a nationality or major is saved.
### Page structure
- Title: "News and decisions" with a sentence under it: "Announcements from official bodies and universities. Each item links to the original."

| Key | English | Arabic |
|---|---|---|
| news.title | News and decisions | أخبار وقرارات |
| news.sub | Announcements from official bodies and universities. Each item links to the original. | إعلانات من جهات رسمية وجامعات. كل خبر يرتبط بنصه الأصلي. |
| news.notstated | Date not stated by source | التاريخ غير مذكور في المصدر |
| news.official | Official notice: | الإعلان الرسمي: |
| news.nofound | We have not found the official notice yet. | لم نعثر على الإعلان الرسمي بعد. |
| news.mine | Only what affects my profile | ما يخص ملفي فقط |
| news.empty | No news for these filters. Try a wider time range. | لا أخبار بهذه المرشحات. جرّب مدى زمنياً أوسع. |
| news.footer | Feed last updated {date} | آخر تحديث للأخبار {date} |

---
## 4. Forum design: safe and useful
Principle: a forum is opinion and experience, not documentation. Say it on the page. Posts never carry a confidence badge and never feed the advisor or matcher.
### Placement and framing
- Tab on the country page, labelled "Student questions" (not "Forum"), with the line: "Experience from other students. Not official information. Check rules in the facts above."
- Each thread shows a reminder chip when it mentions a fact category keyword (visa, fees, rent): "See the sourced answer: Residency and visa" linking to the fact section. Keyword match is simple and local; no AI judgement is shown as truth.
### Thread card
```
Moni_77 · 3 days ago · 4 replies                      [Report]
Is a bank deposit needed before the visa interview?
First 2 lines of body...  [Read more]
[Helpful 6]  [Tag: Visa]                      Top reply preview (1 line)
```
- Tag chosen by the poster from a fixed list (Visa, Fees, Housing, Work, Admission, Life, Other). Tags power filtering and the "see the sourced answer" chip.
- Sort control: Newest (default) / Most helpful / Unanswered. "Unanswered" is the most useful filter for volunteers.
### Composer and reply UI
- Collapsed to one field: "Ask a question or share your experience". Expands to nickname (pre-filled from a device-local random suggestion such as "Student-4821", editable), tag, body with live counter (1000 chars, matching the server).
- Live check as the user types: if the text matches the same rules as the server (`bad()`), show an inline note before they press Post: "This looks like a link, e-mail or phone number. These are not allowed." Highlight nothing from the text, no blame.
- After posting: the post appears immediately at the top with "Posted. You can report it, but you cannot edit it." Edit and delete by the author within 15 minutes using a device-local token (stored in localStorage when posting). No accounts needed.
### Report flow (visible, calm)
1. Tap Report opens a small sheet: reasons "Contains contact details or a link", "Advertising or spam", "Rude or harmful", "Misleading information", "Other".
2. Confirmation: "Thanks. {n} of 3 reports are needed to hide it automatically. An editor will also look." Show n only to the reporter, not to others, to avoid brigading as a game.
3. The reporter's own view hides the post right away on that device (soft hide) with "Hidden for you. Undo".
4. Hidden-by-reports posts show a placeholder: "Hidden after reports. Under editor review." not a silent disappearance, so replies keep context. Editors restore or delete (admin routes exist).
5. One report per device per post per day (exists: IP-based). Add a device token to avoid blocking many students behind one campus or mobile carrier IP.
### House rules text (shown once above the composer, collapsible afterwards)
English:
> Ask and share about studying here.
> 1. Be kind. Disagree with ideas, not people.
> 2. No links, e-mail addresses, phone numbers or messenger names. Keep contact inside the platform; this protects you from scams.
> 3. Do not share personal data: passport numbers, addresses, exam results, your full name.
> 4. Say what you know, and say how recent it is: "I applied in March 2026."
> 5. This is experience, not official information. Check rules at the source.
> 6. No adverts, paid agents or guaranteed admission or visa offers.
> Posts reported by three people are hidden until an editor reviews them.
Arabic:
> اسأل وشارك تجربتك عن الدراسة هنا.
> 1. كن لطيفاً. اختلف مع الأفكار لا مع الأشخاص.
> 2. يمنع وضع الروابط أو البريد الإلكتروني أو أرقام الهواتف أو أسماء تطبيقات المراسلة. هذا يحميك من الاحتيال.
> 3. لا تشارك بيانات شخصية: رقم الجواز أو العنوان أو نتائج الاختبارات أو اسمك الكامل.
> 4. اذكر ما تعرفه ومتى: "قدمت في مارس 2026".
> 5. هذه تجارب شخصية وليست معلومات رسمية. تحقق من القواعد في المصدر.
> 6. يمنع الإعلانات والوسطاء المدفوعون ووعود القبول أو التأشيرة المضمونة.
> المشاركة التي يبلغ عنها ثلاثة أشخاص تُخفى حتى يراجعها محرر.
### Onboarding hint (first visit to any forum tab, dismissible, remembered)
- English: "New here? Read three lines: no contacts or links, no personal data, and answers are experience, not official rules."
- Arabic: "أول مرة هنا؟ ثلاثة أسطر: لا روابط ولا بيانات اتصال، لا بيانات شخصية، والإجابات تجارب وليست قواعد رسمية."
- Under an empty forum: "No questions yet. Ask the first one, and say when you plan to travel so others with the same plan can answer."
### Surfacing good answers without accounts
- "Helpful" button on replies: one tap per device per reply (device token). It shows a count only, never a name. Replies with 3 or more are pinned under the question as "Marked helpful by students".
- Asker can mark one reply "This answered my question" using the author token from the post device. Pinned first with a check mark, and the thread leaves the Unanswered filter.
- Editor reply: an editor can answer with an "Editor" label and a source link allowed only for editor posts, and the answer can be promoted into a fact (with source and Verified badge) through the admin tool. Show: "Added to the country facts on {date}" on the thread. This is the loop that makes the forum feed the knowledge base without letting users post links.
- "Recent experience" marker: replies that include a year in the last 18 months get a small "Recent" tag, computed from the text, shown as a hint, not a verified claim.
### Abuse and spam mitigations the user can see
- Inline pre-post check (above). The server rule is the final authority.
- Visible cooldown: "You can post again in 4 minutes" instead of a generic error (current `slow_down`).
- Honeypot stays invisible. Add a minimum-time-on-form check (under 3 seconds rejected) and a repeated-text check (identical body in two countries rejected).
- New posts from a never-seen device token in the first hour are published but marked "New participant" and count double toward auto-hide (2 reports instead of 3 for that author only). Explain in the rules: "Posts from brand-new participants are checked more closely."
- Public safety footer on every forum: "Never send money or documents to someone you met here. Tolab staff never ask for them." / "لا ترسل مالاً أو وثائق لأي شخص تعرفت عليه هنا. فريق طلاب لا يطلبها أبداً."
---
## 5. Matcher results: honest microcopy
### What "match" means
Do not display "Match 78%" or any score. The current `score` is internal ranking arithmetic over documented fields, not a probability. Show a fit label based on how many of the user's criteria are documented and met:

| Label | Rule | English | Arabic |
|---|---|---|---|
| Strong fit | all chosen criteria documented and met | Fits what you chose | يناسب ما اخترته |
| Partial | some met, some not documented or not met | Fits some of what you chose | يناسب بعض ما اخترته |
| Unclear | most criteria undocumented | Not enough documented to say | لا توجد معلومات موثقة كافية |

Order stays by internal score, but the label is the only thing shown. Top of results: "Sorted by how many of your choices are documented and met. This is not a chance of admission."
### Result card
```
[flag] Ireland                                  Fits some of what you chose
Met (from documented facts)
  + Offers Medicine (taught in English)           [Verified, checked 3 weeks ago]
  + Work rules documented                        [Auto-collected]
Not met or not documented
  - Cost level not documented
  - Above your budget
[Open the country page]
```
- Every "+" line shows the confidence badge and age of the fact it relied on, using the same chip as section 1. If it relied on a Sample fact, the line says "(example data)".
- Gaps are shown with equal prominence as reasons (same font size), in a labelled list, never hidden behind a "more" link. Gap strings come from the existing `gap` keys.
- Distinguish "No" from "Unknown": over_budget and lang_mismatch are "Not met"; major, budget, goal_* are "Not documented yet".
- Countries with no documented data are never ranked. Below the list: "We assessed {a} of {t} countries. The other {r} have no documented data yet, so they are not in this list. That does not mean they are a bad fit." (This extends the existing `mCoverage`.)
### Disclaimers
Disclaimer (always visible above results):
- English: "These are suggestions from documented information only. They do not predict admission, visa approval or cost. Always confirm with the university and the official body."
- Arabic: "هذه اقتراحات مبنية على معلومات موثقة فقط. لا تتنبأ بالقبول أو بالتأشيرة أو بالتكلفة. تأكد دائماً من الجامعة والجهة الرسمية."
- Advisor or matcher cannot answer: "This is not documented here yet. Check the official source, or ask editors to add it." / "هذا غير موثق هنا بعد. راجع المصدر الرسمي أو اطلب من المحررين إضافته."
"Ask editors to add it" posts to a queue of unanswered questions with no user data, which feeds metric 4.
---
## 6. Eight delight details (warm, quiet, useful)
1. Time-of-day greeting in the user's language, only on the home page and only with a saved profile: "Good evening" / "مساء الخير". No name needed; if a nickname was ever entered in the profile, use it. Never ask for a name just to greet.
2. Welcome-back summary for saved profiles: "Welcome back. Since 12 Nov: 2 news items for Ireland, 1 fact re-checked." Click shows exactly those items. Computed from last-visit timestamp in localStorage. If nothing changed: "Nothing new for your countries since your last visit." Honest quiet beats a fake nudge.
3. Real flags and native names: each country card shows the flag and the country name in its own language beneath the local-language name (for example "Deutschland" under "ألمانيا"). Flag emoji already exists; add a fallback text code (DE) for platforms that render flag emoji as letters.
4. Progress in the profile: a quiet line "Profile: 3 of 4 answered. Add your study level for more precise results." with a thin bar. No streaks, no points.
5. Reading progress on a country page: category nav items get a small check as the user scrolls past them, and "You have read the key sections for Ireland" appears at the end with a button "Save a note for later". Notes are device-local.
6. Compare sticky summary: when two countries are compared, a sticky strip says "Only differences" toggle. Hides rows where facts are the same, so the real differences are what the eye lands on.
7. Seasonal context line, factual: near a documented intake deadline, "Applications for the autumn intake in Germany often close in summer. Check the exact date at the source." Never invented urgency.
8. Gentle thanks for useful actions: after a fact report, a helpful mark, or a first forum answer, a one-line thank you with the effect: "Thanks. Your report moved this fact to editor review." The effect is real and stated, not confetti. In Arabic: "شكراً. بلاغك نقل هذه المعلومة إلى مراجعة المحرر."
---
## 7. Metrics to track
Trust (the product's core claim)
1. Source click-through rate: clicks on source links divided by fact views. Healthy sign is non-zero and stable; a spike after a stale warning means the warning works.
2. "Why this badge?" opens per 100 sessions, and the share of users who read it then continue vs leave. Tests whether badges are understood.
3. Fact report rate and median time-to-resolution by editors (target under 7 days). Share of reports that lead to a change = accuracy signal.
4. Unanswered-question queue ("not documented") size, and share converted to a published fact within 30 days. This is the content backlog, ranked by demand.
5. Verified share by category and country: verified / (verified + auto + sample), weekly.
6. Staleness: share of facts in each age state per category, plus fact changes per category per quarter. Use real change rates to retune the section 2 thresholds.
Engagement (without hype)
7. Return rate at 7 and 30 days for devices with a saved profile versus without; welcome-back panel click-through.
8. News: opens of source links per news view; share of news viewed that is Official; filter use (Official only toggle).
9. Forum health: threads per week per country, median time to first reply, share answered within 48 hours, share marked "answered my question", helpful marks per reply.
10. Matcher: completion rate of the questionnaire, share of sessions that reach a country page from a result, share of results with at least one "not documented" gap (expected high, it measures coverage), and "unclear" label share.
Safety
11. Forum: reports per 100 posts, auto-hides, restored-after-review rate (false positives, target under 20%), pre-post blocks versus server blocks, time from first report to editor decision (target under 48 hours).
Guardrail: do not optimise session length or pageviews. A student who finds the answer and leaves succeeded. Track "task completed" instead: reached a source link, compared two countries, or saved a profile.
Instrumentation note: log events without nickname, free text or IP (use a random device id from localStorage, resettable via "Clear my data"). Publish a one-paragraph description of what is counted on the privacy page.
