# Tolab v2 frontend plan

## 1. Keep vs rewrite
**Keep:** `esc`/`safeUrl`/`flag`; `api()`; localStorage keys; hash routes (landing links to them); the `/api/*` contract; existing logical-property CSS; dark palette values; paged university endpoint.

**Rewrite:** `home()` (markup, wiring and live matcher mixed), `country()`, `compare()`, `matchPage()` as pure render plus a wire step; `applyLang()` (emoji set via textContent); `route()` (no focus handling, no abort of stale fetches); `reveal()`/`countUp()` (content hidden until observed, bad for LCP); hardcoded colors and the fixed `top:57px`; `window.__nf`; `matchPage` `langItems` omits `hi`; landing's duplicate `T` dictionary.

## 2. Structure: native ES modules, no bundler
Decision: modules. Browsers load them with no toolchain, files cache independently, and `npm start` is unchanged.
```
public/ index.html landing.html
  css/ main tokens base components utilities .css
  js/ main router store api i18n dom a11y .js
      components/ combobox tabs card .js
      views/ home country major compare match news ask .js
  locales/ en ar fr de es zh hi .json
```
**Render helper (dom.js):** `html` tagged template escapes every interpolation; `raw()` opts out; arrays are joined; `href` uses `safeUrl`. A view is `async ({params, signal}) => ({title, html, wire})`.
**Router:** `[pattern, loader]` table, one AbortController per navigation, skeleton after 150 ms. Language change re-renders the route; `/api/meta` cached per language.

## 3. i18n: English is the source
- `locales/en.json`: flat dotted keys (`home.hero.title`, `cat.admission`), `{name}` placeholders, `_one`/`_other` plurals via `Intl.PluralRules`, `Intl.ListFormat` for lists.
- `t(key, vars)`: active lang, then en, then the key. Rule: never show another language except en. `?i18n=debug` marks fallbacks.
- Load en plus the active language only. An inline head script sets `lang`/`dir`.
- **`npm run i18n:check`** (zero-dependency script) reports per language: missing keys, extra keys, placeholder mismatches, empty values, and values identical to English (allowlist file for brand names). Exit 1 on missing, placeholder or empty; others warn (`--strict` fails all). It also flags `t('...')` keys absent from en.json.
- A one-time script converts `window.UI` (152 keys x 7 langs, currently complete) and landing's `T` to JSON.

## 4. CSS architecture
`@layer reset, tokens, base, components, utilities, pages;` **tokens.css:** primitives plus semantic aliases (`--color-surface`, `--color-text-muted`, `--color-danger`), `--sp-1..8`, radii, shadows, fluid type via `clamp()`, `--header-h`, `--z-*`. Dark mode via `[data-theme=dark]`, falling back to `prefers-color-scheme`. Logical properties only (`padding-inline`, `inset-inline-start`, `text-align:start`); flip only directional icons under `[dir=rtl]`. `:lang()` font stacks. BEM-style components (`.card--link`, `.badge--verified`, `.btn--primary`, `.combobox`). SVG sprite replaces emoji.

## 5. Performance
- Budget: JS <= 60 KB gzip, CSS <= 20 KB, locale <= 12 KB, LCP < 2 s on slow 4G, no layout shift.
- Server: `compression`, hashed assets with `immutable`, HTML `no-cache`, `/api/meta` 5-min cache.
- 10k+ universities: server-paged (30 per page), IntersectionObserver sentinel, `content-visibility:auto` rows, cap DOM at about 300 nodes. Index `universities(country,name)`; use prefix search or FTS5 instead of `LIKE '%q%'`. Debounce 250 ms, abort previous request. Country `<select>`s become comboboxes.
- Drop `countUp`, hide-until-observed and blur orbs. Service worker: phase 2, static assets only.

## 6. Accessibility
Skip link to `main[tabindex=-1]`. On route change: set the title, focus the `h1`, announce via a separate `aria-live=polite` region (remove `aria-live` from `<main>`), and use `aria-busy`. Comboboxes follow the APG pattern (`aria-expanded`, `aria-activedescendant`, arrows/Home/End/Esc, result-count announcement). `tablist` keys for compare tabs; `aria-pressed` on all chips; visible labels; 44 px targets; 4.5:1 contrast in both themes; reduced motion.

## 7. Implementation order
1. `i18n-migrate` and `i18n:check`; test: detector unit tests.
2. `js/i18n.js` with fallback, plural and `dir` tests (node:test).
3. `dom.js` with XSS tests (`<script>`, `javascript:` URLs, quotes).
4. `tokens.css` and `base.css` beside the old CSS.
5. `router.js`; route-matching tests.
6. Shell: header, skip link, live region, lang/theme.
7. Port `major`, `news`, `ask`.
8. Port `country` and `compare` with the sentinel list and index; API pagination test (offset, total, `%` in `q`).
9. Combobox; state-machine tests plus an axe pass.
10. Port `home` and `match`; move landing onto shared locales.
11. Cache headers and compression; header tests in `test/run.test.js`.
12. Delete old app.js, i18n*.js, legacy CSS.
