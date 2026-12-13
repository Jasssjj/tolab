# me. Student (طلاب) - Brand v2: "You Are Here"

## 1. Concept and logo
**Story.** "me." is a complete sentence. Lowercase, first person, finished with a full stop: this is *my* decision, made in my own voice. The dot is three things at once: a period (commitment), a map pin ("you are here"), and the traveller. Every other study-abroad site speaks about students. We speak as the student. The dot is the only vermilion thing in a calm indigo system, and it always moves toward a destination (see hero, micro-interaction 1).

Arabic lockup: **طلاب.** with the same vermilion dot (Arabic full stop sits on the baseline). The name is "me. Student" in all 7 languages; the translated tagline sits beside it.

**Wordmark (inline SVG, outlined paths not needed; uses live text for MVP):**
```html
<svg class="logo" viewBox="0 0 150 40" role="img" aria-label="me. Student">
  <text x="0" y="29" font-family="Inter,sans-serif" font-weight="800" font-size="30" letter-spacing="-1.2" fill="currentColor">me</text>
  <circle class="dot" cx="48" cy="26" r="4.6" fill="var(--dot)"/>
  <circle cx="48" cy="26" r="9" fill="none" stroke="var(--dot)" stroke-width="1.2" opacity=".35"/>
  <text x="62" y="29" font-family="Inter,sans-serif" font-weight="500" font-size="22" fill="currentColor">Student</text>
</svg>
```
App icon / favicon: indigo rounded square (rx 28%), white lowercase "m" plus the vermilion dot at the lower right with the thin ring. Always keep clear space equal to the dot diameter x2.

## 2. Palette (WCAG 2.x relative luminance, (L1+.05)/(L2+.05); text >= 4.5:1 AA, UI/graphics >= 3:1; computed by script)
Light: ink/bg 16.8, ink/surface 18.1, muted/bg 7.0, muted/surface-2 6.5, pri/bg 7.7, on-pri/pri 8.3, pri/pri-soft 6.9, accent/surface 6.6, line-strong/surface 3.7 (UI), dot/bg 3.7 (graphic), focus 7.7. Badges: ok 5.7, sync 7.1, sample 7.2, rank 7.6, important 6.5, urgent 6.5.
Dark: ink/bg 16.8, muted/surface-2 6.9, pri/bg 9.1, on-pri/pri 9.1, accent/surface 10.2, line-strong 4.1 (UI), dot/bg 7.4. Badges: 7.9 to 9.3.
The dot is decorative/brand only; never used as text or as a status colour.

```css
:root{color-scheme:light dark;
--bg:#F5F6FA;--surface:#FFF;--surface-2:#ECEEF6;--ink:#0D1430;--muted:#4A5470;
--line:#DDE1EE;--line-strong:#7B84A0;
--pri:#3333D1;--on-pri:#FFF;--pri-hover:#2828B0;--pri-soft:#E8E9FC;
--accent:#00695F;--accent-soft:#DAF2EE;--dot:#E8431A;--focus:#3333D1;
--ok:#0B6B3A;--ok-bg:#DDF3E5;--sync:#1F4E79;--sync-bg:#DCEBF7;
--sample:#7A2E6E;--sample-bg:#F9E6F5;--rank:#5A4300;--rank-bg:#F6E7BF;
--imp:#8A3B00;--imp-bg:#FFE6D4;--urg:#B3261E;--on-urg:#FFF;
--r-sm:8px;--r-md:12px;--r-lg:20px;--r-pill:999px;
--sh-1:0 1px 2px rgb(13 20 48/.06);--sh-2:0 8px 24px rgb(13 20 48/.10);
--ease:cubic-bezier(.2,.8,.2,1);--dur:180ms}
[data-theme=dark]{--bg:#0A1022;--surface:#131B35;--surface-2:#1B2547;--ink:#EEF1FA;--muted:#A6B0CC;
--line:#243056;--line-strong:#6F7BA0;--pri:#A9ADFF;--on-pri:#0A1022;--pri-hover:#C2C5FF;--pri-soft:#232A66;
--accent:#6FDACB;--accent-soft:#0F3532;--dot:#FF7A55;--focus:#A9ADFF;
--ok:#8FE0B0;--ok-bg:#10301E;--sync:#9CCBF2;--sync-bg:#12304A;--sample:#F0B3E3;--sample-bg:#40183A;
--rank:#F2D58A;--rank-bg:#3A2E0E;--imp:#FFB98A;--imp-bg:#4A2209;--urg:#FF8A80;--on-urg:#0A1022;
--sh-1:0 1px 2px rgb(0 0 0/.4);--sh-2:0 8px 24px rgb(0 0 0/.45)}
```

## 3. Type
Fonts (all OFL, Google Fonts): **Inter** (Latin), **IBM Plex Sans Arabic**, **Noto Sans SC**, **Noto Sans Devanagari**. Load Latin and Arabic with `display=swap`; load SC and Devanagari only via `unicode-range` subsets when that lang is active (CJK is multi-MB).
```css
--font:"Inter","IBM Plex Sans Arabic","Noto Sans SC","Noto Sans Devanagari",system-ui,sans-serif;
--fs-xs:.75rem;--fs-sm:.875rem;--fs-base:1rem;--fs-lg:1.25rem;--fs-xl:clamp(1.5rem,1.1rem + 1.8vw,2.1rem);--fs-hero:clamp(2.25rem,1.4rem + 3.8vw,3.75rem);
/* weights: 400 body, 500 UI, 600 labels, 700 headings, 800 wordmark/hero only */
h1{line-height:1.08;letter-spacing:-.02em;font-weight:800} h2,h3{line-height:1.2;font-weight:700} body{line-height:1.6}
:lang(ar),:lang(hi){line-height:1.85} :lang(zh){line-height:1.75;line-break:strict} :lang(ar) *{letter-spacing:0!important}
.num{font-variant-numeric:tabular-nums}
```

## 4. Components
```css
.btn{min-height:44px;padding:0 20px;border-radius:var(--r-md);font:600 1rem var(--font);border:1px solid transparent;transition:transform var(--dur) var(--ease),background var(--dur)}
.btn-pri{background:var(--pri);color:var(--on-pri)} .btn-pri:hover{background:var(--pri-hover)} .btn:active{transform:scale(.97)}
.btn-ghost{background:transparent;border-color:var(--line-strong);color:var(--ink)}
:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.chip{min-height:36px;padding:0 14px;border-radius:var(--r-pill);background:var(--surface);border:1px solid var(--line);font-size:var(--fs-sm)}
.chip[aria-pressed=true]{background:var(--pri-soft);border-color:var(--pri);color:var(--pri)}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-lg);padding:20px;box-shadow:var(--sh-1)}
.stamp{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;border:1.5px dashed var(--accent);color:var(--accent);
 font:700 .875rem var(--font);letter-spacing:.06em;transform:rotate(-6deg);outline:3px solid var(--accent-soft);outline-offset:-5px}
.badge{display:inline-flex;gap:6px;align-items:center;padding:2px 10px;border-radius:var(--r-pill);font:600 var(--fs-xs)/1.6 var(--font);border:1px solid currentColor}
.b-ok{color:var(--ok);background:var(--ok-bg)}          /* shield-check icon, solid border */
.b-sync{color:var(--sync);background:var(--sync-bg)}    /* sync-arrows icon, solid */
.b-sample{color:var(--sample);background:var(--sample-bg);border-style:dashed} /* flask icon, dashed */
.qs{display:inline-flex;align-items:baseline;gap:4px;padding:2px 10px;border-radius:6px;background:var(--rank-bg);color:var(--rank);font:700 var(--fs-xs) var(--font);font-variant-numeric:tabular-nums}
.qs::before{content:"QS";font-weight:500;opacity:.8}
.tier-urgent{background:var(--urg);color:var(--on-urg);border-color:transparent}      /* filled, triangle-alert icon, only 1 per list */
.tier-important{background:var(--imp-bg);color:var(--imp);border-color:var(--imp)}    /* outlined, star icon */
.field{min-height:48px;padding:0 14px;border:1px solid var(--line-strong);border-radius:var(--r-md);background:var(--surface);color:var(--ink);font:inherit}
.field:focus{border-color:var(--pri);box-shadow:0 0 0 3px var(--pri-soft)}
.field[aria-invalid=true]{border-color:var(--urg)}
.nav{position:sticky;top:0;height:60px;background:color-mix(in srgb,var(--surface) 92%,transparent);backdrop-filter:blur(10px);border-block-end:1px solid var(--line)}
.tabbar{position:fixed;inset-inline:0;bottom:0;display:grid;grid-template-columns:repeat(5,1fr);min-height:60px;padding-bottom:env(safe-area-inset-bottom);background:var(--surface);border-block-start:1px solid var(--line)}
.tabbar a{display:grid;justify-items:center;gap:2px;padding:8px 0;font-size:.6875rem;font-weight:600;color:var(--muted)}
.tabbar a[aria-current=page]{color:var(--pri)} .tabbar a[aria-current=page]::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--dot);order:-1}
@media(min-width:720px){.tabbar{display:none}}
```
Country card: stamp (ISO code, tabular caps) + name + 2 facts + coverage badge; the flag emoji is an opt-in small secondary glyph only, never the identity. Confidence is always icon + word + border style (never color alone).

## 5. Micro-interactions
```css
/* 1. Dot travels: the brand dot slides along the hero arc, settles on a country stamp */
.dot-travel{offset-path:path("M20 120 C120 10 260 10 360 100");animation:travel 1.6s var(--ease) both}
@keyframes travel{from{offset-distance:0}to{offset-distance:100%}}
/* 2. Stamp press: country cards "stamp" on hover/focus */
@media(hover:hover){.card:hover .stamp{animation:stamp 260ms var(--ease)}}
@keyframes stamp{0%{transform:rotate(-6deg) scale(1.25);opacity:.4}60%{transform:rotate(-6deg) scale(.94)}100%{transform:rotate(-6deg) scale(1)}}
/* 3. Confidence reveal: badge ring pulses once when a fact scrolls in */
.badge.seen{animation:ring 700ms ease-out 1}
@keyframes ring{from{box-shadow:0 0 0 0 color-mix(in srgb,currentColor 40%,transparent)}to{box-shadow:0 0 0 8px transparent}}
/* 4. Matcher: result score bar fills, 120ms stagger per row via --i */
.meter i{transform-origin:inline-start;animation:fill 600ms var(--ease) both;animation-delay:calc(var(--i)*120ms)}
@keyframes fill{from{transform:scaleX(0)}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-delay:0s!important;transition-duration:.01ms!important}
 .dot-travel{offset-distance:100%}}
```
Trigger `.seen` once via IntersectionObserver; no loops.

## 6. Hero
Left (LTR; mirrored in RTL via logical properties): eyebrow chip "260 countries - 38 majors - every fact sourced"; H1 "Your next country, decided with facts." with a final vermilion dot; one-line sub; a 56px ask box with 4 chips; trust strip of the three real badges beneath. Right/background, aria-hidden SVG: three dashed 52px stamps (DE, CA, AU) on a dotted 24px grid, linked by a 2px dashed arc (`stroke-dasharray:2 8`); a small ring-and-dot "you" marker starts at bottom-left labelled "me." and travels the arc to the middle stamp, which then fills `--accent-soft`. Concentric compass circles at 6% opacity. All geometry is ours; no photos, no flag art.

## 7. Do not
- No flags, flag emoji or national colours as decoration; no emoji in chrome; no stock photos or copied logos (QS text only as a plain label).
- No Gulf/Arabic-only motifs (arabesque, calligraphy flourishes) in global UI; Arabic is one equal language.
- No gradient hero or rainbow CTA; no looping or parallax motion.
- Never use the vermilion dot for text, errors or status; never let colour be the only signal; never letter-space Arabic or Devanagari.
- Never write "ME." or "Me." (always lowercase "me."), never drop the dot, never put the dot on a busy photo or low-contrast surface (< 3:1).
- Never hide Sample/Auto badges to look cleaner; never show more than one Urgent per list.
