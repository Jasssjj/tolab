# Tolab (طلاب) Visual Identity and Home Page

## 1. Concept
"The Verified Atlas": Tolab looks like a calm, well-kept atlas and passport stamp book, with warm paper backgrounds, deep ink-blue text, and one confident blue plus a teal route accent. Every fact wears its trust level visibly, so the badge system (verified / auto-collected / sample) is the identity's signature element rather than fine print. The tone is quiet and exact: no stock photos, no hype gradients, and a layout that is RTL-first and flips cleanly to LTR using logical properties.

Logo: a rounded square holding the Arabic letter ط with a small dotted arc over it (a flight path). Pure CSS/SVG, no external asset.

## 2. Design tokens (paste into `:root` / `[data-theme=dark]`)

All contrast ratios below were computed with the WCAG 2.x formula. Text pairs need 4.5:1 or more; UI borders and focus rings need 3:1 or more.

```css
:root{
  color-scheme: light dark;
  /* surfaces + text (light) */
  --bg:#F7F5F0;          /* warm paper */
  --surface:#FFFFFF;
  --surface-2:#EFECE4;   /* tabs track, skeleton */
  --ink:#14213D;         /* on bg 14.66, on surface 15.97 */
  --muted:#515B70;       /* on bg 6.26, on surface 6.82 */
  --line:#E2DED3;        /* decorative dividers only */
  --line-strong:#7A8499; /* input borders, 3.76 on white */
  /* brand */
  --pri:#1B4DB3;         /* on surface 7.61, on bg 6.99 */
  --on-pri:#FFFFFF;      /* white on pri 7.61 */
  --pri-hover:#163F94;
  --pri-soft:#E6EDFB;    /* pri text on it 6.48, muted on it 5.80 */
  --accent:#0B5E57;      /* teal "route" colour; white on it 7.63 */
  --accent-soft:#DDF1EE; /* accent text on it 6.50 */
  --focus:#1B4DB3;       /* 2px ring + 2px offset, 6.99 on bg */
  /* confidence badges (text/bg pairs) */
  --ok:#0E6B3A;      --ok-bg:#DDF3E5;      /* 5.66 */
  --auto:#7A4A00;    --auto-bg:#FFF0CC;    /* 6.62 */
  --sample:#4C2FA8;  --sample-bg:#EBE6FB;  /* 7.57 */
  --rank:#6B4A00;    --rank-bg:#F6E7BF;    /* QS chip, 6.57 */
  /* spacing (4px base) */
  --s1:4px;--s2:8px;--s3:12px;--s4:16px;--s5:24px;--s6:32px;--s7:48px;--s8:72px;
  /* radii */
  --r-sm:8px;--r-md:14px;--r-lg:20px;--r-pill:999px;
  /* shadows (tinted with ink, never pure black) */
  --sh-1:0 1px 2px rgb(20 33 61/.06),0 1px 1px rgb(20 33 61/.04);
  --sh-2:0 6px 20px rgb(20 33 61/.08);
  --sh-3:0 16px 40px rgb(20 33 61/.14);
  /* type */
  --font:"Inter","IBM Plex Sans Arabic","Noto Sans Arabic","Noto Sans SC","PingFang SC","Microsoft YaHei","Noto Sans Devanagari","Mukta",system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;
  --font-display:"IBM Plex Sans Arabic","Inter","Noto Sans SC","Noto Sans Devanagari",system-ui,sans-serif;
  --fs-xs:.75rem;--fs-sm:.875rem;--fs-base:1rem;--fs-md:1.125rem;
  --fs-lg:clamp(1.25rem,1rem + 1vw,1.5rem);
  --fs-xl:clamp(1.5rem,1.1rem + 1.8vw,2.1rem);
  --fs-hero:clamp(2rem,1.3rem + 3.4vw,3.4rem);
  --lh-tight:1.2;--lh-body:1.65;--lh-ar:1.85;  /* Arabic/Devanagari need more leading */
  --ease:cubic-bezier(.2,.7,.2,1);--dur:180ms;
}
[data-theme=dark]{
  --bg:#0E1524;--surface:#172036;--surface-2:#1E2943;
  --ink:#E8ECF5;          /* on bg 15.41, on surface 13.69 */
  --muted:#A3AEC4;        /* on bg 8.17, on surface 7.26 */
  --line:#26314D;--line-strong:#6B7893;  /* 3.65 on surface */
  --pri:#8FB0FF;          /* on surface 7.58, on bg 8.53 */
  --on-pri:#0E1524;       /* on pri 8.53 */
  --pri-hover:#A9C3FF;--pri-soft:#1F2D52;
  --accent:#7DD6CB;--accent-soft:#10312E;  /* 8.23 */
  --focus:#8FB0FF;
  --ok:#8FE0B0;--ok-bg:#12301F;           /* 9.17 */
  --auto:#F5CF7A;--auto-bg:#3A2A08;       /* 9.30 */
  --sample:#C9BBFF;--sample-bg:#2A2152;   /* 8.37 */
  --rank:#F2D58A;--rank-bg:#3A2E0E;       /* 9.30 */
  --sh-1:0 1px 2px rgb(0 0 0/.4);--sh-2:0 6px 20px rgb(0 0 0/.4);--sh-3:0 16px 40px rgb(0 0 0/.5);
}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){ /* duplicate the dark block here, or set data-theme from JS */ }}
html{font-family:var(--font);font-size:100%}
body{background:var(--bg);color:var(--ink);line-height:var(--lh-body)}
:lang(ar),:lang(hi){line-height:var(--lh-ar)}
:lang(ar) h1,:lang(ar) h2{font-family:var(--font-display);letter-spacing:0} /* never letter-space Arabic */
:lang(zh){line-height:1.75;word-break:keep-all;line-break:strict}
:focus-visible{outline:2px solid var(--focus);outline-offset:2px;border-radius:var(--r-sm)}
```

Fonts: load at most `Inter` (400/600/700) and `IBM Plex Sans Arabic` (400/600) from Google Fonts with `display=swap`. Chinese and Devanagari use the system and `Noto` fallbacks already in the stack (do not ship CJK webfonts on phones; they are several MB). Numerals: use Western digits `font-variant-numeric:tabular-nums` for tuition and ranks in every locale, so figures compare cleanly.

Tap targets are at least 44x44px. Body text is never below 16px on mobile.

## 3. Home-page layout (mobile first, single column; 2-4 columns from 720px)

1. **Top bar** (sticky, 56px, `--surface` at 92% with blur, 1px `--line` bottom). Logo mark + wordmark "طلاب Tolab", language select (shows native names), a theme toggle. A single quiet "Open app" button appears from 720px up; on phones the hero CTA does that job.
2. **Hero**. Background is `--bg` with a faint SVG dotted-grid "map" (1px dots, `--line`, 24px pitch) and two soft blurred blobs (`--pri-soft`, `--accent-soft`, 40% opacity). No photo. Content:
   - Eyebrow chip: "7 languages · sources shown on every fact".
   - H1 (`--fs-hero`, 700, max 14ch per line in Arabic): the existing promise line.
   - One-line sub in `--muted`.
   - **Search/ask box as the hero object**: 56px tall, `--r-lg`, `--sh-2`, border `--line-strong`; leading search icon, trailing primary button. Below it, 4 suggestion chips ("Tuition in Germany", "Work rules for students"...) that scroll horizontally on phones.
   - Decorative illustration (below): a dotted flight arc linking 3 country "stamps", placed behind the search box, aria-hidden.
3. **Trust strip** (directly under hero, before anything else): three small cards in a row/stack, one per badge, each showing the real badge component plus a 6-word meaning. Trust before features, because parents decide on credibility.
4. **Two paths**: "By country" and "By major". Large cards (`--r-lg`, 24px padding, `--sh-1`). The country card shows 5 flag-free "stamps" (see section 3a); the major card shows 5 line-icons. Whole card is the link; arrow icon mirrors in RTL (`transform:scaleX(-1)` under `[dir=rtl]`).
5. **Popular countries**: horizontal snap-scroll row on phones (card width 72vw), 4-column grid on desktop. Country card spec in section 4.
6. **Featured universities**: 2-up grid with the QS rank chip. Show a "sample data" badge when applicable, never hide it.
7. **How it works**: 3 steps, numbered with a mono-weight numeral inside a `--pri-soft` circle, connected by a dotted line (vertical on phones, horizontal on desktop).
8. **Compare teaser**: one split card with two mini country columns and a "Compare" button.
9. **Languages row**: 7 pills in native script (`lang` attribute set on each, so correct fonts apply).
10. **Final CTA**: solid `--accent` block (white text, 7.63:1), not a rainbow gradient. Then a footer with a data-sources and disclaimer link.

Section rhythm: `padding-block:var(--s7)` on phones, `var(--s8)` from 720px. Alternate `--bg` and `--surface` bands separated by a 1px `--line`. Max content width 1080px.

### 3a. Illustration and icons (zero copyright exposure)
- Icons: hand-drawn inline SVG on a 24px grid, 1.75px stroke, round caps, `currentColor` (so dark mode is free). Draw about 14 shapes yourself: globe, cap, compass, scale (compare), chat, search, home, plane, book, wallet, shield-check, clock, pin, flask. Do not use emoji in the UI chrome, because they differ per OS and read as childish; keep emoji out of the new design entirely.
- Country marker: no flag images or flag emoji as the primary identity (flags are politically sensitive and render inconsistently on Windows). Use a "stamp": a circle (48px) with a dashed 1.5px border in `--accent`, holding the ISO code (DE, CA, AU) in tabular caps, rotated -6deg. Add a small flag emoji only as optional secondary decoration.
- Hero art: an inline SVG dotted arc (stroke-dasharray 2 8, `--pri`) connecting three stamps, plus a few concentric-circle "compass" outlines at 6% opacity. Everything is geometric and made by us.
- Major icons: simple pictograms in the same stroke style, tinted on `--pri-soft` rounded squares.

### 3b. Motion
- Allowed: 180ms fade/translateY(6px) reveal on first scroll into view (once only); card hover lift `translateY(-2px)` plus `--sh-2`; the hero dotted arc draws itself once via `stroke-dashoffset` over 1.2s; skeleton shimmer for loading cards.
- Never: parallax, auto-playing carousels, looping animation, motion on text that is being read.
- Direction: horizontal slides and arrows follow `dir` (use logical properties and `scaleX(-1)` in RTL).
- Required:
```css
@media(prefers-reduced-motion:reduce){
  *,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}
  .reveal{opacity:1!important;transform:none!important}
  .arc{stroke-dashoffset:0!important}
}
```
- Hover effects are wrapped in `@media(hover:hover)` so phones do not get stuck hover states.

## 4. Components

### Confidence badges (always icon + text + color, so color is never the only signal; also readable for color-blind users)
```css
.badge{display:inline-flex;align-items:center;gap:6px;padding:3px 10px 3px 8px;border-radius:var(--r-pill);
  font-size:var(--fs-xs);font-weight:600;line-height:1.5;white-space:nowrap;border:1px solid currentColor}
.badge svg{width:14px;height:14px;flex:none}
.badge.verified{color:var(--ok);background:var(--ok-bg)}      /* icon: shield-check, solid */
.badge.auto{color:var(--auto);background:var(--auto-bg)}      /* icon: refresh/robot-free "sync" arrows */
.badge.sample{color:var(--sample);background:var(--sample-bg);border-style:dashed} /* icon: flask; DASHED border = provisional */
```
Rules: verified has a solid border, auto-collected solid with a sync icon, sample is dashed. Badge text is never shortened to color-only dots. Each badge opens a small popover with the source name, date checked, and a "report a mistake" link. Fact cards for auto/sample data get a 3px `border-inline-start` in the badge color, which flips correctly in RTL. Verified facts use `--ok`, never a loud green fill.

### Country card
```css
.country{display:grid;gap:var(--s3);padding:var(--s5);background:var(--surface);border:1px solid var(--line);
  border-radius:var(--r-lg);box-shadow:var(--sh-1);color:var(--ink);
  transition:transform var(--dur) var(--ease),box-shadow var(--dur) var(--ease),border-color var(--dur)}
@media(hover:hover){.country:hover{transform:translateY(-2px);box-shadow:var(--sh-2);border-color:var(--pri);text-decoration:none}}
.stamp{width:48px;height:48px;border-radius:50%;border:1.5px dashed var(--accent);color:var(--accent);
  display:grid;place-items:center;font-weight:700;font-size:var(--fs-sm);transform:rotate(-6deg)}
.country h3{margin:0;font-size:var(--fs-md)}
.country .meta{color:var(--muted);font-size:var(--fs-sm)}   /* e.g. "Tuition from 0 EUR · Work 20h/wk" */
.country .foot{display:flex;justify-content:space-between;align-items:center;gap:var(--s2)}
```
Content: stamp, country name, 2 key facts with tabular numerals, coverage badge (verified / basic / listed) at the foot, and an arrow that mirrors in RTL.

### University card with QS rank chip
```css
.uni{display:grid;grid-template-columns:auto 1fr;gap:var(--s4);padding:var(--s4);background:var(--surface);
  border:1px solid var(--line);border-radius:var(--r-md);box-shadow:var(--sh-1)}
.uni .mono{width:44px;height:44px;border-radius:var(--r-sm);background:var(--pri-soft);color:var(--pri);
  display:grid;place-items:center;font-weight:700}   /* initials monogram, no logos (trademarks) */
.qs{display:inline-flex;align-items:baseline;gap:4px;padding:2px 10px;border-radius:var(--r-sm);
  background:var(--rank-bg);color:var(--rank);font-size:var(--fs-sm);font-weight:700;font-variant-numeric:tabular-nums}
.qs small{font-size:var(--fs-xs);font-weight:600;opacity:.9}   /* "QS 2026" label */
.qs.na{background:var(--surface-2);color:var(--muted);font-weight:500}  /* "Not ranked" */
```
Markup: `<span class="qs"><small>QS</small>#42</span>`; show the ranking year, and for ranges use "#601-650". The rank chip sits beside the confidence badge, so a rank from an auto-collected source is visibly flagged. Never display a rank without its year and source link. Use "Not ranked" rather than hiding the chip.

### Inputs and buttons
Inputs: 48px high, `--r-md`, 1px `--line-strong` border, focus ring per tokens. Primary button: `--pri` background, `--on-pri` text, `--r-md`, 48px high, 600 weight, no gradient. Secondary: `--surface` with `--line-strong` border. Tabs: segmented control on `--surface-2` with the active tab on `--surface` and `--pri` text.

## 5. Avoid
1. Stock photos of smiling graduates, globes with glowing nodes, or purple-to-pink AI gradients. They signal marketing, and trust is the product.
2. Color-only meaning (green/yellow dots for confidence) or hiding the "sample" badge to make pages look fuller. Every fact keeps its badge and source.
3. Emoji or flag images as the main icon system, and any university logos or crests (inconsistent rendering, politically sensitive, trademarked).
4. Physical left/right CSS (`margin-left`, `text-align:left`, `left:`) and letter-spacing or italics on Arabic. Use logical properties, mirror directional icons, and test every screen in RTL, 200% zoom, and Chinese/Hindi strings.
5. Heavy webfonts, autoplay motion, hover-only information, and text below 16px on phones; also any pure-black dark theme (use the navy `--bg` above) or contrast below the verified ratios.
