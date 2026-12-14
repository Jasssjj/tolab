(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => (/^https?:\/\//i.test(u) ? esc(u) : '#');
  const flag = (cc) => [...cc.toUpperCase()].map((c) => String.fromCodePoint(127397 + c.charCodeAt(0))).join('');
  const LANGS = Object.keys(window.UI);
  const RTL = new Set(['ar']);

  // Default is Arabic (the platform targets Arab students). A saved choice wins; so does a non-English supported browser language.
  const bl = (navigator.language || 'ar').slice(0, 2);
  let lang = localStorage.getItem('tolab.lang') || (bl !== 'en' && LANGS.includes(bl) ? bl : 'ar');
  if (!LANGS.includes(lang)) lang = 'ar';
  let tab = 'country';
  let nf = { sev: '', kind: '', mine: false };
  let onlyCovered = false;
  const loadProfile = () => { try { return JSON.parse(localStorage.getItem('tolab.profile')) || {}; } catch { return {}; } };
  let profile = loadProfile();
  const saveProfile = () => { try { localStorage.setItem('tolab.profile', JSON.stringify(profile)); } catch { /* storage unavailable */ } };
  const natQ = () => (profile.nat ? `&nat=${profile.nat}` : '');
  const countryName = (code) => meta?.countries.find((c) => c.code === code)?.name || code;
  let meta = null;
  const t = () => window.UI[lang];
  const api = (p) => fetch(`/api${p}${p.includes('?') ? '&' : '?'}lang=${lang}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });

  const wordmark = () => (lang === 'ar' ? '<span class="wm"><b>طلاب</b><i class="dot"></i></span>' : '<span class="wm"><b>me</b><i class="dot"></i><span>Student</span></span>');
  const NAV = [['#/', 'nHome', 'home'], ['#/match', 'nMatch', 'match'], ['#/news', 'nNews', 'news'], ['#/me', 'nMe', 'me']];
  const ICON = {"home": "<svg class=\"i\" width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z\"/></svg>", "match": "<svg class=\"i\" width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4z\"/></svg>", "news": "<svg class=\"i\" width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h6M8 13h6\"/></svg>", "me": "<svg class=\"i\" width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21c1-4 4-6 8-6s7 2 8 6\"/></svg>"};
  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL.has(lang) ? 'rtl' : 'ltr';
    $('#foot').textContent = t().disclaimer;
    $('#brand').innerHTML = wordmark();
    $('#skip').textContent = t().skip;
    document.title = lang === 'ar' ? 'طلاب · me. Student' : 'me. Student';
    $('#mainnav').innerHTML = [['#/', 'nHome'], ['#/match', 'nMatch'], ['#/compare', 'nCompare'], ['#/recognition', 'nRecog'], ['#/news', 'nNews'], ['#/ask', 'nAsk']].map(([h, k]) => `<a href="${h}">${esc(t()[k])}</a>`).join('');
    $('#tabbar').innerHTML = NAV.map(([h, k, i]) => `<a href="${h}">${ICON[i]}<span>${esc(t()[k])}</span></a>`).join('');
    markNav();
    $('#theme').textContent = document.documentElement.dataset.theme === 'dark' ? '☀' : '☾';
    $('#theme').setAttribute('aria-label', t().meTheme);
    const sel = $('#lang');
    sel.innerHTML = LANGS.map((l) => `<option value="${l}" ${l === lang ? 'selected' : ''}>${window.LANG_NAMES[l]}</option>`).join('');
  }
  const markNav = () => document.querySelectorAll('#mainnav a, #tabbar a').forEach((a) => { const h = a.getAttribute('href'), cur = location.hash || '#/'; if (cur === h || (h !== '#/' && cur.startsWith(h))) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });

  const badge = (conf) => `<span class="badge ${conf}">${esc(t()[conf === 'sample' ? 'sample' : conf === 'verified' ? 'verified' : 'auto'])}</span>`;
  const backLink = (to = '#/') => `<a class="back" href="${to}">${RTL.has(lang) ? '→' : '←'} ${esc(t().back)}</a>`;

  const FIELD_ORDER = ['health', 'stem', 'business', 'social', 'arts', 'humanities'];
  const countrySelect = (id, cur, anyLabel) => {
    const o = (c) => `<option value="${c.code}" ${cur === c.code ? 'selected' : ''}>${esc(c.name)}</option>`;
    const withInfo = meta.countries.filter((c) => c.coverage !== 'listed'), rest = meta.countries.filter((c) => c.coverage === 'listed');
    return `<select id="${id}"><option value="">${esc(anyLabel)}</option><optgroup label="${esc(t().withInfo)}">${withInfo.map(o).join('')}</optgroup><optgroup label="${esc(t().allCountries)}">${rest.map(o).join('')}</optgroup></select>`;
  };
  const majorSelect = (id, cur, anyLabel) => `<select id="${id}"><option value="">${esc(anyLabel)}</option>${FIELD_ORDER.map((f) => {
    const ms = meta.majors.filter((m) => m.field === f); if (!ms.length) return '';
    return `<optgroup label="${esc(t().field[f] || f)}">${ms.map((m) => `<option value="${esc(m.slug)}" ${cur === m.slug ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</optgroup>`;
  }).join('')}</select>`;
  const sevBadge = (n) => n.severity === 'urgent' ? `<span class="sev urgent">⚠ ${esc(t().urgent)}</span>` : n.severity === 'important' ? `<span class="sev important">${esc(t().important)}</span>` : '';
  const newsCard = (n) => `<a class="news ${n.severity}" href="${safeUrl(n.url)}" target="_blank" rel="noopener noreferrer"><div class="nm"><span>${sevBadge(n)} ${n.country ? flag(n.country) + ' ' + esc(countryName(n.country)) : '🌍'}</span><span>${esc(n.published_at || '')}</span></div><h4 dir="auto">${esc(n.title)}</h4>${n.effective_date ? `<div class="eff">${esc(t().effective)}: ${esc(n.effective_date)}</div>` : ''}<p>${esc(n.summary)}</p><small>${esc(n.source_name || '')} · ${esc(t().readSource)} ↗</small></a>`;

  const countUp = (el, to) => {
    if (!el) return; const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now(), D = 900;
    const step = (now) => { const k = Math.min(1, (now - t0) / D); el.textContent = Math.round(to * (reduce ? 1 : 1 - Math.pow(1 - k, 3))).toLocaleString('en'); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const reveal = () => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.08 });
    document.querySelectorAll('.rv').forEach((el) => io.observe(el));
  };
  const LIVE_INTERESTS = ['health', 'tech', 'engineering', 'business', 'education', 'science', 'arts', 'social'];

  const HERO_ART = `<svg viewBox="0 0 340 200" role="img" aria-hidden="true"><defs><pattern id="gd" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" class="grid-dots"/></pattern></defs>
    <rect width="340" height="200" fill="url(#gd)"/><path class="arc" d="M30 150 C90 20 210 20 300 105"/>
    <g><circle class="st" cx="120" cy="52" r="26"/><text x="120" y="57" text-anchor="middle">DE</text></g>
    <g><circle class="st" cx="214" cy="46" r="26"/><text x="214" y="51" text-anchor="middle">CA</text></g>
    <g><circle class="st" cx="300" cy="108" r="26"/><text x="300" y="113" text-anchor="middle">AU</text></g>
    <g class="trav"><circle class="mering" cx="0" cy="0" r="13"/><circle class="me" cx="0" cy="0" r="6"/></g></svg>`;
  const arrow = () => (RTL.has(lang) ? '←' : '→');
  const fillC = (str, c) => String(str).replace('{c}', c);
  const signal = (kind, country, topic) => fetch('/api/interest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, country: country || undefined, topic: topic || undefined }) }).then((r) => r.ok).catch(() => false);
  const levelChips = () => `<div class="lvls" role="group" aria-label="${esc(t().lvlT)}"><span class="meta">${esc(t().lvlT)}</span>${['bachelor', 'master', 'doctorate'].map((k) => `<span class="lvl">${esc(t()[k])}</span>`).join('')}${[t().lvlDip, t().lvlCert].map((k) => `<span class="lvl off" aria-disabled="true">${esc(k)} <small>${esc(t().soon)}</small></span>`).join('')}</div>`;
  const howCard = () => `<section class="card how rv"><h3>${esc(t().howT)}</h3><ul class="plain"><li><span class="badge verified">${esc(t().verified)}</span> ${esc(t().howV)}</li><li><span class="badge auto">${esc(t().auto)}</span> ${esc(t().howA)}</li><li><span class="badge sample">${esc(t().sample)}</span> ${esc(t().howS)}</li></ul><p class="meta">${esc(t().howN)}</p></section>`;
  const startCards = () => `<h2 class="rv">${esc(t().startT)}</h2><div class="starts rv">${[['st1', '#/discover'], ['st2', '#/match'], ['st3', '#/match']].map(([k, h], i) => { const [a, b] = t()[k].split('|'); return `<a class="card start" href="${h}"><span class="n" aria-hidden="true">${i + 1}</span><b>${esc(a)}</b><small>${esc(b)}</small></a>`; }).join('')}</div>`;
  async function home() {
    const covered = meta.countries.filter((c) => c.wave).sort((x, y) => x.wave - y.wave || x.name.localeCompare(y.name, lang)).slice(0, 20);
    const live = profile.live || { interests: [], budget: '', level: '', where: '' };
    const chip = (grp, v, label, on) => `<button type="button" class="tg ${on ? 'on' : ''}" data-g="${grp}" data-v="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
    const nCov = covered.length;
    $('#app').innerHTML = `
      <section class="hero2"><div>
        <span class="eyebrow">${meta.countries.length} ${esc(t().sCountries)} · ${meta.majors.length} ${esc(t().sMajors)} · ${esc(t().sourcedEvery)}</span>
        <h1>${esc(t().h1)}<span class="d">.</span></h1>
        <p class="intro">${esc(t().intro)}</p><p class="scope">${esc(t().scope)}</p>
        <div class="search hs"><input id="q" type="search" placeholder="${esc(t().search)}" autocomplete="off" aria-label="${esc(t().search)}"><div id="res" class="results" hidden></div></div>
        ${levelChips()}
        <a class="btn xl" href="#/match">${esc(t().cta1)}</a>
        <p class="indep">${esc(t().indep)}</p>
        <div class="intents" role="group" aria-label="${esc(t().iAsk)}">
          <a class="chip" href="#/match" data-intent="afford">${esc(t().iAfford)}</a><a class="chip" href="#/match" data-intent="schol">${esc(t().iSchol)}</a><a class="chip" href="#/match" data-intent="stay">${esc(t().iStay)}</a>
          <a class="chip" href="#/recognition">${esc(t().iRecog)}</a><a class="chip" href="#/compare">${esc(t().iCmp)}</a><a class="chip" href="#/ask">${esc(t().iAsk)}</a><a class="chip" href="#/discover">${esc(t().dcCta)}</a><a class="chip" href="#/paths">${esc(t().pthT)}</a></div>
        <div class="trust"><span class="badge verified">${esc(t().verified)}</span><span class="badge auto">${esc(t().auto)}</span><span class="badge sample">${esc(t().sample)}</span></div>
      </div></section>
      ${startCards()}
      <section class="card live rv"><h3>${esc(t().liveT)}</h3><p class="meta">${esc(t().liveH)}</p>
        <div class="cks">${LIVE_INTERESTS.map((k) => chip('i', k, t().int[k], live.interests.includes(k))).join('')}</div>
        <div class="cks sm">${['low', 'mid', 'high'].map((k) => chip('b', k, t().budget[k], live.budget === k)).join('')}${['bachelor', 'master', 'doctorate'].map((k) => chip('l', k, t()[k], live.level === k)).join('')}</div>
        <div class="cks sm" role="group" aria-label="${esc(t().whereT)}">${['home', 'abroad'].map((k) => chip('w', k, t()[k === 'home' ? 'whereHome' : 'whereAbroad'], live.where === k)).join('')}</div>
        <div id="live-out" class="live-out" aria-live="polite"></div>
        <div class="row"><a class="btn ghost" href="#/match">${esc(t().openFull)}</a></div></section>
      <section class="card finder rv"><h3>${esc(t().finder)}</h3><p class="meta">${esc(t().finderSub)}</p>
        <div class="form two"><label>${esc(t().targetCountry)}${countrySelect('f-country', '', t().anyCountry)}</label><label>${esc(t().byMajor)}${majorSelect('f-major', '', t().anyMajor)}</label></div>
        <div class="row"><button class="btn" id="f-go">${esc(t().go)}</button></div></section>
      ${howCard()}
      <h2 class="rv">${esc(t().featured)} <span class="meta num">(${nCov})</span></h2><p class="meta">${esc(t().featuredHint)}</p>
      <div class="grid">${covered.map((c, i) => `<a class="card rv" style="transition-delay:${i * 30}ms" href="#/country/${c.code}"><span class="stamp" aria-hidden="true">${esc(c.code)}</span><h3>${esc(c.name)}</h3><div class="meta num">${c.universities_count} ${esc(t().uniCount)}</div><div class="cov ${c.coverage}">${esc(t().cov[c.coverage])}</div><div class="cbar" role="img" aria-label="${c.cats_count}/9"><i style="width:${Math.round(Math.min(9, c.cats_count) / 9 * 100)}%"></i></div></a>`).join('')}</div>`;
    reveal();
    document.querySelectorAll('[data-intent]').forEach((a) => a.addEventListener('click', () => {
      const m = profile.match || {}; const k = a.dataset.intent;
      if (k === 'afford') { m.budget = 'low'; } else if (k === 'schol') { m.goals = [...new Set([...(m.goals || []), 'scholarship'])]; } else { m.goals = [...new Set([...(m.goals || []), 'residency'])]; }
      profile.match = m; saveProfile();
    }));
    $('#f-go').onclick = () => { const c = $('#f-country').value, m = $('#f-major').value; location.hash = c ? `#/country/${c}` : m ? `#/major/${m}` : '#/'; };
    let lt; const out = $('#live-out');
    const runLive = async () => {
      const m = profile.live;
      if (!m.interests.length) { out.innerHTML = `<div class="empty">${esc(t().pickOne)}</div>`; return; }
      out.classList.add('busy');
      if (m.where === 'home' && !profile.nat) {
        out.innerHTML = `<div class="note">${esc(t().needHome)}</div><label>${esc(t().nationality)}${countrySelect('live-nat', '', t().chooseCountry)}</label>`;
        $('#live-nat').onchange = (e) => { profile.nat = e.target.value; saveProfile(); runLive(); }; out.classList.remove('busy'); return;
      }
      const qs = `interests=${m.interests}&budget=${m.budget || ''}&level=${m.level || ''}&where=${m.where || ''}${profile.nat ? `&nat=${profile.nat}&home=${profile.nat}` : ''}`;
      try {
        const r = await api(`/match?${qs}`);
        let list = r.countries.filter((c) => c.documented || c.is_home).slice(0, 4); const hm = r.countries.find((c) => c.is_home); if (hm && !list.includes(hm)) list = [...list.slice(0, 3), hm];
        const fill = (str, o) => str.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
        const why = (x) => fill(t().why[x.k] || x.k, { m: (x.majors || []).join(', '), l: (x.langs || []).join('/').toUpperCase(), n: x.count });
        out.innerHTML = `<h4>${esc(t().topPicks)}</h4>${(r.notes || []).includes('doctorate') ? `<div class="note">${esc(t().docNote)}</div>` : ''}<div class="mini">${list.map((c, i) => `<a class="card" href="#/country/${c.code}"><span class="stamp" aria-hidden="true">${esc(c.code)}</span><h3>${esc(c.name)}</h3>${c.is_home ? `<span class="badge verified">${esc(t().homeBadge)}</span> ` : ''}<span class="badge ${fitClass(c)}">${esc(fitLabel(c))}</span><div class="meter" style="--i:${i}"><i style="width:${Math.max(8, Math.min(100, c.score * 10))}%"></i></div><small>${esc(c.reasons[0] ? why(c.reasons[0]) : (c.is_home && !c.documented ? t().homeNoData : ''))}</small></a>`).join('')}</div>`;
        out.innerHTML += compassExtra(r, m);
        fillMajorDemand(r.majors.slice(0, 4));
      } catch { out.innerHTML = `<div class="note">${esc(t().errLoad)}</div>`; }
      out.classList.remove('busy');
    };
    profile.live = live;
    document.querySelectorAll('.live .tg').forEach((b) => b.onclick = () => {
      const g = b.dataset.g, v = b.dataset.v, m = profile.live;
      if (g === 'i') m.interests = m.interests.includes(v) ? m.interests.filter((x) => x !== v) : [...m.interests, v];
      else { const key = { b: 'budget', l: 'level', w: 'where' }[g]; m[key] = m[key] === v ? '' : v; }
      document.querySelectorAll(`.live .tg[data-g="${g}"]`).forEach((x) => { const on = g === 'i' ? m.interests.includes(x.dataset.v) : m[{ b: 'budget', l: 'level', w: 'where' }[g]] === x.dataset.v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      saveProfile(); clearTimeout(lt); lt = setTimeout(runLive, 180);
    });
    runLive();
    wireSearch();
  }
  // ---- Compass extras: majors for those who are not sure, four gauges, one honest next step
  function compassExtra(r, m) {
    const u = t();
    const sit = [profile.nat, m.level, m.budget, m.where].filter(Boolean).length;
    const doc = r.countries.filter((c) => c.documented).length;
    const gs = [[u.cmG1, sit, 4], [u.cmG2, Math.min(m.interests.length, 3), 3], [u.cmG3, Math.min(r.majors.length, 3), 3], [u.cmG4, Math.min(doc, 4), 4]];
    const gauges = `<div class="gauges" role="list">${gs.map(([l, v, mx]) => `<div class="gauge" role="listitem"><b dir="ltr">${v}/${mx}</b><div class="meter"><i style="width:${Math.round(v / mx * 100)}%"></i></div><small>${esc(l)}</small></div>`).join('')}</div>`;
    const nextKey = !m.where ? 'cmN1' : !profile.nat ? 'cmN2' : !m.level ? 'cmN3' : !m.budget ? 'cmN4' : 'cmN5';
    const majors = r.majors.length ? `<h4>${esc(u.cmMaj)}</h4><p class="meta">${esc(u.cmMajHint)}</p><div class="mini">${r.majors.slice(0, 4).map((x) => `<a class="card" href="#/major/${esc(x.slug)}"><h3>${esc(x.name)}</h3><small>${esc(x.because.map((k) => u.int[k]).filter(Boolean).join(' · '))}</small><div class="meta cmdem" data-m="${esc(x.slug)}">…</div></a>`).join('')}</div>` : '';
    return `${majors}${gauges}<div class="note next">${esc(u.cmNext)}: ${esc(u[nextKey])}</div>`;
  }
  async function fillMajorDemand(list) {
    for (const x of list) {
      const el = document.querySelector(`.cmdem[data-m="${x.slug}"]`); if (!el) continue;
      try {
        const r = await api(`/careers?major=${encodeURIComponent(x.slug)}`);
        if (!r.documented) { el.textContent = t().cmNoDem; continue; }
        const best = r.jobs.reduce((a, b) => (b.growth > a.growth ? b : a));
        el.innerHTML = `${esc(t().cmDem)} ${flag('US')}: <bdi dir="ltr">${best.growth > 0 ? '+' : ''}${best.growth}%</bdi> · ${esc(best.title[lang] || best.title.en)}`;
      } catch { el.textContent = ''; }
    }
  }
  // Honest labels only (no percentages): based on how many criteria were met vs. not documented.
  const fitClass = (c) => (c.gaps.length === 0 && c.score >= 7 ? 'verified' : c.score >= 4 ? 'auto' : 'fb');
  const fitLabel = (c) => (c.gaps.length === 0 && c.score >= 7 ? t().fitA : c.score >= 4 ? t().fitB : t().fitC);
  function wireSearch() {
    let timer; const q = $('#q'), res = $('#res');
    let ctl;
    q.oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        if (q.value.trim().length < 2) { res.hidden = true; return; }
        ctl?.abort(); ctl = new AbortController();
        try {
          const r = await fetch(`/api/search?q=${encodeURIComponent(q.value.trim())}&lang=${lang}`, { signal: ctl.signal }).then((x) => x.json());
          const rows = [
            ...r.countries.map((c) => `<a href="#/country/${c.code}">${flag(c.code)} ${esc(c.name)} <small>· ${esc(t().byCountry)}</small></a>`),
            ...r.majors.map((m) => `<a href="#/major/${esc(m.slug)}">${esc(m.name)} <small>· ${esc(t().byMajor)}</small></a>`),
            ...r.universities.map((u) => `<a href="#/country/${u.country}">${esc(u.name)} <small>· ${esc(t().universities)}</small></a>`),
          ];
          res.innerHTML = rows.join('') || `<a>${esc(t().noResults)}</a>`; res.hidden = false;
        } catch { /* aborted */ }
      }, 220);
    };
  }

  // ---- Me page: profile (local), theme, language, clear data
  async function mePage() {
    $('#app').innerHTML = `<h1>${esc(t().meT)}</h1><p class="meta">${esc(t().meSaved)}</p>${profileCard()}
      <div class="card"><div class="row"><button class="btn ghost" id="me-clear">${esc(t().meClear)}</button><span id="me-msg" class="meta" aria-live="polite"></span></div></div>`;
    wireProfile();
    $('#me-clear').onclick = () => { try { localStorage.removeItem('tolab.profile'); } catch { /* ignore */ } profile = {}; $('#me-msg').textContent = t().meCleared; };
  }

  // ---- News page: #/news[/<country>]. Own page, paged ("Show more"), filters: tier, type, country, my country.
  async function newsPage(arg) {
    const st = nf; Object.assign(st, { sev: '', kind: '', mine: false, country: /^[A-Za-z]{2}$/.test(arg || '') ? arg.toUpperCase() : '' });
    const my = [profile.nat].filter(Boolean), PAGE = 20; let shown = 0;
    const qs = (off) => `/news?limit=${PAGE}&offset=${off}${st.sev ? `&severity=${st.sev}` : ''}${st.kind ? `&kind=${st.kind}` : ''}${st.country ? `&country=${st.country}` : st.mine ? `&countries=${my}` : ''}`;
    const fill = (str, o) => str.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
    const draw = () => {
      $('#app').innerHTML = `${backLink()}<h1>${esc(t().newsPage)}</h1>
        <div class="cks fl">${[['', t().allSev], ['urgent', t().urgent], ['important', t().important]].map(([v, l]) => `<button class="tg ${st.sev === v ? 'on' : ''}" data-k="sev" data-v="${v}" aria-pressed="${st.sev === v}">${esc(l)}</button>`).join('')}
        ${[['', t().allKinds], ['decision', t().newsDecisions], ['university', t().newsUniv]].map(([v, l]) => `<button class="tg ${st.kind === v ? 'on' : ''}" data-k="kind" data-v="${v}" aria-pressed="${st.kind === v}">${esc(l)}</button>`).join('')}
        ${my.length ? `<button class="tg ${st.mine ? 'on' : ''}" data-k="mine" data-v="1" aria-pressed="${st.mine}">${esc(t().myCountries)}</button>` : ''}</div>
        <div class="form"><label>${esc(t().targetCountry)}${countrySelect('n-country', st.country, t().newsCountry)}</label></div>
        <div id="nl" class="newslist" aria-live="polite"></div><div class="row"><button class="btn ghost" id="nmore" hidden>${esc(t().newsMore)}</button><span id="ncount" class="meta num"></span></div>`;
      document.querySelectorAll('.fl .tg').forEach((b) => b.onclick = () => { if (b.dataset.k === 'mine') { st.mine = !st.mine; st.country = ''; } else st[b.dataset.k] = b.dataset.v; draw(); load(true); });
      $('#n-country').onchange = (e) => { st.country = e.target.value; st.mine = false; draw(); load(true); };
      $('#nmore').onclick = () => load(false);
    };
    const load = async (reset) => {
      const r = await api(qs(reset ? 0 : shown));
      if (reset) shown = 0;
      $('#nl').insertAdjacentHTML('beforeend', r.items.length || shown ? r.items.map(newsCard).join('') : `<div class="empty">${esc(t().noNews)}</div>`);
      shown += r.items.length;
      $('#nmore').hidden = shown >= r.total; $('#ncount').textContent = r.total ? fill(t().newsShown, { a: shown, n: r.total }) : '';
    };
    draw(); await load(true);
  }

  function factHtml(f) {
    const src = f.source ? `<a href="${safeUrl(f.source_url || f.source.url)}" target="_blank" rel="noopener noreferrer">${esc(f.source.name)}</a> <span>(${esc(t().type[f.source.type] || '')})</span>` : '';
    const nat = f.for_you ? `<span class="badge verified">${esc(t().natBadge)}</span>` : (f.nationalities?.length ? `<span class="badge fb">${esc(t().natApplies)} ${esc(f.nationalities.map(countryName).join(', '))}</span>` : '');
    return `<div class="fact"><p>${esc(f.text)}</p><div class="foot">${nat}${badge(f.confidence)}${f.translated ? '' : `<span class="badge fb">${esc(t().fallback)}</span>`}${src}</div></div>`;
  }

  // First-screen tiles: every value comes from published data; anything missing says "not documented yet".
  const clip = (x, n = 70) => (x.length > n ? x.slice(0, n - 1).trim() + '…' : x);
  const bestRank = (c) => { let best = null; for (const u of c.universities) for (const r of u.rankings || []) { const n = parseInt(String(r.rank_text).replace(/\D/g, ''), 10); if (n && (!best || n < best.n)) best = { n, r, u }; } return best; };
  function tilesHtml(c) {
    const first = (k) => (c.facts[k] || [])[0]?.text;
    const langs = [...new Set(c.majors.flatMap((m) => m.languages))].map((l) => l.toUpperCase()).join(' / ');
    const rk = bestRank(c);
    const tile = (label, val, href) => `<a class="tile ${val ? '' : 'none'}" href="#/country/${c.code}" data-go="${href}"><small>${esc(label)}</small><b>${val ? esc(val) : esc(t().tNone)}</b></a>`;
    return tile(t().tCost, first('tuition') && clip(first('tuition')), 'cat-tuition') + tile(t().tLang, langs, 'cat-admission') + tile(t().tVisa, (first('work') || first('residency')) && clip(first('work') || first('residency')), c.facts.work?.length ? 'cat-work' : 'cat-residency')
      + tile(t().tDeadline, null, 'cat-admission') + tile(t().tRank, rk && `${rk.r.system} ${rk.r.year} #${rk.r.rank_text} · ${clip(rk.u.name, 32)}`, 'ulist')
      + `<a class="tile" href="#/country/${c.code}" data-go="cnews"><small>${esc(t().tChanged)}</small><span id="t-changed"><b>…</b></span></a>`;
  }
  async function country(code) {
    const c = await api(`/countries/${code}?x=1${natQ()}`);
    const cats = Object.keys(c.facts);
    const listed = c.coverage === 'listed';
    const sections = listed ? `<div class="note">${esc(t().listedNote)}</div>` : cats.map((k) => `<h2 id="cat-${k}">${esc(t().cat[k])}</h2>${c.facts[k].length ? c.facts[k].map(factHtml).join('') : `<div class="empty">${esc(t().noFacts)} <button type="button" class="linkbtn" data-notify="${k}">${esc(t().notifyBtn)}</button></div>`}`).join('');
    const majorsById = Object.fromEntries(c.majors.map((m) => [m.slug, m.name]));
    $('#app').innerHTML = `${backLink()}
      <div class="ph"><span class="flag">${flag(c.code)}</span><div><h1>${esc(c.name)}</h1><span class="cov ${c.coverage}">${esc(t().cov[c.coverage])}</span></div></div>
      <div id="curgent"></div>
      ${levelChips()}
      <div class="tiles" id="tiles">${tilesHtml(c)}</div>
      ${listed ? '' : `<nav class="nav">${cats.map((k) => `<a href="#/country/${c.code}" data-go="cat-${k}">${esc(t().cat[k])}</a>`).join('')}</nav>`}
      ${sections}
      ${listed ? '' : `<section class="card applycard"><h3>${esc(t().apCardT)}</h3><p class="meta">${esc(t().apCardD)}</p><a class="btn ghost" href="#/apply/${c.code}">${esc(t().apCardBtn)} ${arrow()}</a></section>`}
      ${c.majors.length ? `<h2>${esc(t().majorsOffered)}</h2>` : ''}
      <div class="chips">${c.majors.map((m) => `<a class="chip" href="#/major/${esc(m.slug)}">${esc(m.name)} · ${esc(m.languages.join('/').toUpperCase())}</a>`).join('')}</div>
      <div id="cnews"></div>
      <h2>${esc(t().universities)} (${c.universities_total})</h2>
      <div class="search"><input id="uq" type="search" placeholder="${esc(t().searchUni)}"></div>
      <ul class="plain" id="ulist"></ul>
      <button class="chip more" id="more" hidden>${esc(t().loadMore)}</button>
      ${c.sources.length ? `<h2>${esc(t().sources)}</h2>` : ''}
      <ul class="plain">${c.sources.map((s) => `<li><a href="${safeUrl(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a> <small>· ${esc(t().type[s.type] || '')}</small></li>`).join('')}</ul>
      <section id="forum" class="forum"></section>
      <div class="askcta"><a class="btn xl" href="#/ask/${encodeURIComponent(fillC(t().askAbout, c.name))}">${esc(fillC(t().askAbout, c.name))}</a></div>`;
    document.querySelectorAll('[data-notify]').forEach((b) => b.onclick = async () => { b.disabled = true; const ok = await signal('notify', c.code, b.dataset.notify); b.outerHTML = `<small>${esc(ok ? t().notifyDone : t().errLoad)}</small>`; });
    api(`/news?country=${c.code}&exact=1&limit=10`).then((r) => { if ($('#t-changed')) $('#t-changed').innerHTML = r.total ? `<b>${r.total}</b>` : `<b>–</b>`; if (r.items.length && $('#cnews')) $('#cnews').innerHTML = `<h2>${esc(t().newsDecisions)}</h2><div class="newslist">${r.items.map(newsCard).join('')}</div>${r.total > r.items.length ? `<a class="more-link" href="#/news/${c.code}">${esc(t().allForCountry)} ${RTL.has(lang) ? '←' : '→'}</a>` : ''}`; }).catch(() => {});
    api(`/news?country=${c.code}&exact=1&severity=urgent&limit=1`).then((r) => { const n = r.items[0]; if (n && $('#curgent')) $('#curgent').innerHTML = `<a class="urgent-line" href="#/news/${c.code}"><span class="sev urgent">⚠ ${esc(t().urgentNow)}</span><span dir="auto">${esc(n.title)}</span><span aria-hidden="true">${RTL.has(lang) ? '←' : '→'}</span></a>`; }).catch(() => {});
    forum(c.code);
    // Universities: first page is inline, further pages / search come from the paged endpoint.
    const ul = $('#ulist'), more = $('#more');
    const rankChips = (u) => (u.rankings || []).map((r) => `<a class="rank" href="${safeUrl(r.source_url)}" target="_blank" rel="noopener noreferrer" title="${esc(r.system)} ${r.year}">${esc(r.system)} ${r.year}${r.subject ? ' · ' + esc(majorsById[r.subject] || r.subject) : ''}: #${esc(r.rank_text)}</a>`).join('');
    const uniLi = (u) => `<li><a href="${safeUrl(u.url)}" target="_blank" rel="noopener noreferrer">${esc(u.name)}</a> ${rankChips(u)}${u.majors.length ? `<div class="chips">${u.majors.map((m) => `<span class="chip">${esc(majorsById[m] || m)}</span>`).join('')}</div>` : ''}</li>`;
    let shown = 0, total = c.universities_total, query = '';
    const render = (items, reset) => { ul.insertAdjacentHTML('beforeend', items.map(uniLi).join('')); shown = reset ? items.length : shown + items.length; more.hidden = shown >= total; };
    ul.innerHTML = ''; render(c.universities, true);
    const page = async (reset) => {
      const r = await api(`/countries/${c.code}/universities?q=${encodeURIComponent(query)}&offset=${reset ? 0 : shown}`);
      if (reset) { ul.innerHTML = ''; shown = 0; }
      total = r.total; render(r.items, reset);
      if (reset && !r.items.length) ul.innerHTML = `<li class="empty">${esc(t().noResults)}</li>`;
    };
    more.onclick = () => page(false);
    let ut; $('#uq').oninput = (e) => { clearTimeout(ut); ut = setTimeout(() => { query = e.target.value.trim(); page(true); }, 250); };
    document.querySelectorAll('.nav a, .tile[data-go]').forEach((a) => a.onclick = (e) => { e.preventDefault(); document.getElementById(a.dataset.go)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }

  async function major(slug) {
    const m = await api(`/majors/${slug}`);
    $('#app').innerHTML = `${backLink('#/')}<h1>${esc(m.name)}</h1><h2>${esc(t().offeredIn)}</h2>
      <div class="grid">${m.countries.map((c) => `<a class="card" href="#/country/${c.code}"><span class="flag">${flag(c.code)}</span><h3>${esc(c.name)}</h3><div class="meta">${esc(t().teaching)}: ${esc(c.languages.join(' / ').toUpperCase())}</div>${c.tuition ? `<p class="snip">${esc(c.tuition)}</p>` : ''}</a>`).join('')}</div>
      <h2>${esc(t().universities)}</h2>
      <ul class="plain">${m.universities.map((u) => `<li><a href="${safeUrl(u.url)}" target="_blank" rel="noopener noreferrer">${esc(u.name)}</a> <small>· ${flag(u.country)}</small></li>`).join('')}</ul>
      <div id="careers"></div><div id="certs"></div><div id="classif"></div>`;
    careersBlock(slug); certsBlock(slug); classifBlock(slug);
  }
  async function classifBlock(slug) {
    const u = t(), box = $('#classif'); if (!box) return;
    const r = await api(`/classification?major=${encodeURIComponent(slug)}`);
    if (!r.documented) return;
    const L = (x) => `<bdi dir="ltr">${esc(x)}</bdi>`;
    box.innerHTML = `<h2>${esc(u.clsT)}</h2><p class="meta">${esc(u.clsIntro)}</p>
      <section class="card certcard"><div class="meta">${esc(u.clsIsced)}</div><h3>${L(r.isced.code)} · ${esc(r.isced.name[lang] || r.isced.name.en)}</h3>
        <a class="src" href="${safeUrl(r.sources.isced.url)}" target="_blank" rel="noopener noreferrer">${esc(r.sources.isced.name)}</a></section>
      <section class="card certcard"><div class="meta">${esc(u.clsIsco)}</div>
        <ul class="plain">${r.isco.map((o) => `<li>${L(o.code)} · ${esc(o.title[lang] || o.title.en)}</li>`).join('')}</ul>
        <a class="src" href="${safeUrl(r.sources.isco.url)}" target="_blank" rel="noopener noreferrer">${esc(r.sources.isco.name)}</a> · <a class="src" href="${safeUrl(r.sources.esco.url)}" target="_blank" rel="noopener noreferrer">${esc(r.sources.esco.name)}</a></section>
      <div class="note">${esc(u.clsWarn)}</div>`;
  }
  async function certsBlock(slug) {
    const u = t(), box = $('#certs'); if (!box) return;
    const r = await api(`/certifications?major=${encodeURIComponent(slug)}`);
    if (!r.documented) { box.innerHTML = `<h2>${esc(u.certT)}</h2><div class="note">${esc(u.certNone)}</div>`; return; }
    box.innerHTML = `<h2>${esc(u.certT)}</h2><p class="meta">${esc(u.certIntro)}</p>
      ${r.items.map((c) => `<section class="card certcard"><span class="badge auto">${esc(c.kind === 'licence' ? u.certLic : u.certCert)}</span>
        <h3>${esc(c.name[lang] || c.name.en)}</h3><div class="meta">${esc(c.body[lang] || c.body.en)}</div>
        <p>${esc(c.summary[lang] || c.summary.en)}</p>
        <small><a href="${safeUrl(c.url)}" target="_blank" rel="noopener noreferrer">${esc(u.certSrc)} ↗</a></small></section>`).join('')}
      <div class="note warn">${esc(u.certWarn)}</div>`;
  }
  async function careersBlock(slug) {
    const u = t(), box = $('#careers'); if (!box) return;
    const r = await api(`/careers?major=${encodeURIComponent(slug)}`);
    const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
    const num = (n) => Number(n).toLocaleString(lang);
    const pct = (n) => `${n > 0 ? '+' : ''}${n}%`;
    const L = (x) => `<bdi dir="ltr">${esc(x)}</bdi>`;
    if (!r.documented) { box.innerHTML = `<h2>${esc(u.carT)}</h2><div class="note">${esc(u.carNone)}</div>`; return; }
    const bar = (g) => `<div class="jbar" aria-hidden="true"><i class="${g < 0 ? 'neg' : ''}" style="width:${Math.min(100, Math.abs(g) * 2.5)}%"></i></div>`;
    box.innerHTML = `<h2>${esc(u.carT)} ${flag('US')}</h2><p class="meta">${esc(u.carIntro)}</p>
      ${r.jobs.map((j) => `<section class="card jobcard"><h3>${esc(j.title[lang] || j.title.en)}</h3>
        <div class="jgrow ${j.growth < 0 ? 'neg' : ''}"><b>${L(pct(j.growth))}</b><span>${esc(fill(u.carGrowth, { y: '\u2066' + r.period + '\u2069' }))}</span></div>${bar(j.growth)}
        <div class="meta">${esc(u.carAll)}: ${L(pct(r.baseline.growth))}</div>
        <div class="meta">${esc(u.carJobs)}: ${L(num(j.jobs))} · ${esc(u.carChg)}: ${L((j.change > 0 ? '+' : '') + num(j.change))}${j.openings ? ` · ${esc(u.carOpen)}: ${L(num(j.openings))}` : ''}</div>
        <small><a href="${safeUrl(j.url)}" target="_blank" rel="noopener noreferrer">${esc(r.source[lang] || r.source.en)} ↗</a></small></section>`).join('')}
      <div class="note warn">${esc(fill(u.carWarn, { y: r.period }))}</div>`;
  }

  // ---- Student profile (stored on the device only) + "for you" list
  function profileCard() {
    const u = t();
    const opt = (v, label, cur) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(label)}</option>`;
    return `<section class="card prof"><h3>${esc(u.profile)}</h3><p class="meta">${esc(u.profileHint)}</p>
      <div class="form">
        <label>${esc(u.nationality)}<select id="p-nat"><option value="">${esc(u.chooseCountry)}</option>${meta.countries.map((c) => opt(c.code, c.name, profile.nat)).join('')}</select></label>
        <label>${esc(u.major)}<select id="p-major"><option value="">${esc(u.chooseMajor)}</option>${meta.majors.map((m) => opt(m.slug, m.name, profile.major)).join('')}</select></label>
        <label>${esc(u.level)}<select id="p-level">${opt('', u.anyLevel, profile.level || '')}${opt('bachelor', u.bachelor, profile.level)}${opt('master', u.master, profile.level)}${opt('doctorate', u.doctorate, profile.level)}</select></label>
        <label>${esc(u.ability)}<select id="p-ab">${opt('any', u.langAny, profile.ability || 'any')}${opt('en', u.langEn, profile.ability)}</select></label>
      </div>
      <div class="row"><button class="btn" id="p-save">${esc(u.save)}</button><button class="chip" id="p-clear">${esc(u.clear)}</button></div>
      <div id="foryou"></div></section>`;
  }
  async function showForYou() {
    const box = $('#foryou'); if (!box) return;
    if (!profile.major) { box.innerHTML = ''; return; }
    const r = await api(`/recommend?major=${encodeURIComponent(profile.major)}&level=${profile.level || ''}&lang_ability=${profile.ability || 'any'}${natQ()}`);
    const mname = meta.majors.find((m) => m.slug === profile.major)?.name || '';
    box.innerHTML = `<h2>${esc(t().forYou)} ${esc(mname)}</h2>` + (r.countries.length
      ? `<div class="grid">${r.countries.map((c) => `<a class="card" href="#/country/${c.code}"><span class="flag">${flag(c.code)}</span><h3>${esc(c.name)}</h3><div class="meta">${esc(t().teachingRow)}: ${esc(c.languages.join(' / ').toUpperCase())}</div>${c.nat_rules ? `<div class="cov verified">${c.nat_rules} ${esc(t().natRules)}</div>` : ''}<div class="cov ${c.coverage}">${esc(t().cov[c.coverage])}</div></a>`).join('')}</div>`
      : `<div class="empty">${esc(t().forYouNone)}</div>`);
  }
  function wireProfile() {
    const save = $('#p-save'); if (!save) return;
    save.onclick = () => { profile = { nat: $('#p-nat').value, major: $('#p-major').value, level: $('#p-level').value, ability: $('#p-ab').value }; saveProfile(); showForYou(); };
    $('#p-clear').onclick = () => { profile = {}; saveProfile(); home(); };
    showForYou();
  }

  // ---- Country forum
  async function forum(code) {
    const box = $('#forum'); if (!box) return;
    const r = await api(`/countries/${code}/forum`);
    const post = (p, isReply) => `<div class="post ${isReply ? 'reply' : ''}"><div class="pm"><b>${esc(p.nickname)}</b><span>${esc(t().posted)} ${esc(String(p.created_at).slice(0, 10))}</span></div><p>${esc(p.body)}</p>${isReply ? '' : `<button class="link" data-reply="${p.id}">${esc(t().reply)}</button>`}<button class="link" data-report="${p.id}">${esc(t().report)}</button></div>`;
    const form = (pid) => `<form class="pform" data-parent="${pid || ''}"><input name="nickname" maxlength="30" placeholder="${esc(t().nickname)}" required><textarea name="body" maxlength="1000" rows="3" placeholder="${esc(t().yourMsg)}" required></textarea><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn sm">${esc(t().post)}</button><span class="err"></span></form>`;
    box.innerHTML = `<h2>${esc(t().forum)}</h2><p class="meta">${esc(t().forumHint)}</p>${form('')}
      <div class="threads">${r.threads.length ? r.threads.map((th) => `<div class="thread">${post(th)}${th.replies.map((x) => post(x, true)).join('')}<div class="rslot" data-slot="${th.id}"></div></div>`).join('') : `<div class="empty">${esc(t().noPosts)}</div>`}</div>`;
    box.querySelectorAll('[data-reply]').forEach((b) => b.onclick = () => { const slot = box.querySelector(`[data-slot="${b.dataset.reply}"]`); slot.innerHTML = slot.innerHTML ? '' : form(b.dataset.reply); wire(slot); });
    box.querySelectorAll('[data-report]').forEach((b) => b.onclick = async () => { await fetch(`/api/forum/${b.dataset.report}/report`, { method: 'POST' }); b.textContent = t().reported; b.disabled = true; });
    const wire = (root) => root.querySelectorAll('form.pform').forEach((f) => f.onsubmit = async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(f)); const body = { nickname: fd.nickname, body: fd.body, website: fd.website, parent_id: f.dataset.parent ? Number(f.dataset.parent) : null };
      const res = await fetch(`/api/countries/${code}/forum`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (res.ok) return forum(code);
      const j = await res.json().catch(() => ({}));
      f.querySelector('.err').textContent = { no_links_or_contacts: t().eLinks, too_short: t().eShort, slow_down: t().eSlow }[j.error] || t().errGeneric;
    });
    wire(box);
  }

  // ---- Smart matcher: #/match
  async function matchPage(autorun) {
    const u = t();
    const chk = (name, items, cur = []) => items.map(([v, label]) => `<label class="ck"><input type="checkbox" name="${name}" value="${esc(v)}" ${cur.includes(v) ? 'checked' : ''}> <span>${esc(label)}</span></label>`).join('');
    const saved = profile.match || {};
    const langItems = ['en', 'ar', 'fr', 'de', 'es', 'zh', 'hi'].map((l) => [l, window.LANG_NAMES[l]]);
    $('#app').innerHTML = `${backLink()}<h1>✨ ${esc(u.matchTitle)}</h1><p class="meta">${esc(u.matchIntro)}</p>
      <form id="mf" class="card mform">
        <label>${esc(u.nationality)}${countrySelect('m-nat', profile.nat || '', u.chooseCountry)}</label>
        <fieldset><legend>${esc(u.whereT)}</legend><div class="cks">${[['any', u.whereAny], ['home', u.whereHome], ['abroad', u.whereAbroad]].map(([v, l]) => `<label class="ck"><input type="radio" name="where" value="${v}" ${(saved.where || 'any') === v ? 'checked' : ''}> <span>${esc(l)}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>${esc(u.mInterests)}</legend><div class="cks">${chk('interests', Object.entries(u.int), saved.interests)}</div></fieldset>
        <div class="form two"><label>${esc(u.mLevel)}<select name="level"><option value="">${esc(u.anyLevel)}</option><option value="bachelor" ${saved.level === 'bachelor' ? 'selected' : ''}>${esc(u.bachelor)}</option><option value="master" ${saved.level === 'master' ? 'selected' : ''}>${esc(u.master)}</option><option value="doctorate" ${saved.level === 'doctorate' ? 'selected' : ''}>${esc(u.doctorate)}</option></select></label>
          <label>${esc(u.mBudget)}<select name="budget">${Object.entries(u.budget).map(([k, v]) => `<option value="${k === 'any' ? '' : k}" ${saved.budget === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label></div>
        <fieldset><legend>${esc(u.mLangs)}</legend><div class="cks">${chk('langs', langItems, saved.langs)}</div></fieldset>
        <fieldset><legend>${esc(u.mGoals)}</legend><div class="cks">${chk('goals', Object.entries(u.goal), saved.goals)}</div></fieldset>
        <label>${esc(u.mTarget)}${majorSelect('m-major', saved.major || '', u.anyMajor)}</label>
        <div class="row"><button class="btn">${esc(u.mRun)}</button></div></form><div id="mres"></div>`;
    if (autorun) setTimeout(() => $('#mf').requestSubmit(), 0);
    $('#mf').onsubmit = async (e) => {
      e.preventDefault();
      const f = $('#mf'), vals = (n) => [...f.querySelectorAll(`[name=${n}]:checked`)].map((x) => x.value);
      const m = { interests: vals('interests'), langs: vals('langs'), goals: vals('goals'), level: f.level.value, budget: f.budget.value, major: $('#m-major').value, where: f.querySelector('[name=where]:checked')?.value || 'any' };
      profile.nat = $('#m-nat').value || profile.nat; profile.match = { ...m, budget: m.budget || 'any' }; saveProfile();
      const out = $('#mres');
      if (!m.interests.length && !m.major) { out.innerHTML = `<div class="note">${esc(u.mNone)}</div>`; return; }
      if (m.where === 'home' && !profile.nat) { out.innerHTML = `<div class="note">${esc(u.needHome)}</div>`; return; }
      const qs = `interests=${m.interests}&langs=${m.langs}&goals=${m.goals}&level=${m.level}&budget=${m.budget}&major=${m.major}&where=${m.where}${profile.nat ? `&nat=${profile.nat}&home=${profile.nat}` : ''}`;
      const r = await api(`/match?${qs}`);
      const fill = (str, o) => str.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
      const why = (x) => fill(u.why[x.k] || x.k, { m: (x.majors || []).join(', '), l: (x.langs || []).join('/').toUpperCase(), n: x.count });
      out.innerHTML = `${(r.notes || []).includes('doctorate') ? `<div class="note">${esc(u.docNote)}</div>` : ''}${r.majors.length ? `<h2>${esc(u.mMajors)}</h2><div class="grid">${r.majors.map((x) => `<a class="card" href="#/major/${esc(x.slug)}"><h3>${esc(x.name)}</h3><div class="meta">${esc(u.because)}: ${x.because.map((k) => esc(u.int[k])).join('، ')}</div><div class="meta">${x.documented_in ? `${esc(u.docIn)} ${x.documented_in} ${esc(u.countriesWord)}` : ''}</div></a>`).join('')}</div>` : ''}
        <h2>${esc(u.mCountries)}</h2>
        <div class="grid">${r.countries.map((c) => `<a class="card mcard" href="#/country/${c.code}"><span class="flag">${flag(c.code)}</span><h3>${esc(c.name)}</h3>${c.is_home ? `<span class="badge verified">${esc(u.homeBadge)}</span> ` : ''}<span class="badge ${fitClass(c)}">${esc(fitLabel(c))}</span><div class="meter"><i style="width:${Math.max(8, Math.min(100, c.score * 10))}%"></i></div>${c.is_home && !c.documented ? `<p class="meta">${esc(u.homeNoData)}</p>` : ''}
          <ul class="why">${c.reasons.map((x) => `<li class="ok">✓ ${esc(why(x))}</li>`).join('')}${c.gaps.map((g) => `<li class="gap">– ${esc(u.gap[g] || g)}</li>`).join('')}</ul></a>`).join('')}</div>
        <p class="meta">${esc(fill(u.mCoverage, { a: r.assessed, t: r.assessed + r.not_assessed }))}</p><div class="note">${esc(u.mNote)}</div>`;
      reportButton(out, r, m, u, why);
    };
  }


  // ---- Personal report: built in the browser from the student's answers + published/verified facts only. Printed or saved as PDF by the browser.
  const REP = {
    ar: { title: 'تقريري الشخصي', sub: 'تقرير إرشادي مبني على إجاباتك وعلى معلومات موثّقة فقط', profile: 'ملفك', nat: 'الجنسية', level: 'المرحلة', budget: 'الميزانية', langs: 'اللغات', interests: 'الاهتمامات', goals: 'الأهداف', any: 'غير محدد',
      dest: 'أنسب الوجهات لك', majors: 'تخصصات مقترحة', next: 'خطواتك التالية',
      steps: ['افتح صفحة كل دولة في tolab.me وراجع الشروط من مصدرها الرسمي قبل أي قرار.', 'جهّز الوثائق الأساسية (جواز السفر، الشهادات المصدّقة، اختبار اللغة إن لزم).', 'قارن بين وجهتين في صفحة «المقارنة» ثم قرّر أيهما تبدأ به.'],
      note: 'تقرير مستقل وإرشادي. ما لم يُوثَّق بعد يظهر في المنصة بعبارة «غير موثّق بعد» ولا يُخمَّن. تحقق دائمًا من المصدر الرسمي. لا تتلقى المنصة مالًا من أي جامعة.', btn: '📄 حفظ تقريري (PDF)', date: 'التاريخ' },
    en: { title: 'My personal report', sub: 'An advisory report based on your answers and documented facts only', profile: 'Your profile', nat: 'Nationality', level: 'Level', budget: 'Budget', langs: 'Languages', interests: 'Interests', goals: 'Goals', any: 'Any',
      dest: 'Best-fit destinations', majors: 'Suggested majors', next: 'Your next steps',
      steps: ['Open each country page on tolab.me and check the conditions at their official source before deciding.', 'Prepare the basics: passport, attested certificates, a language test if required.', 'Compare two destinations on the Compare page, then decide which to start with.'],
      note: 'Independent, advisory report. Anything not yet documented shows as “not documented yet” and is never guessed. Always verify at the official source. The platform takes no money from any university.', btn: '📄 Save my report (PDF)', date: 'Date' },
  };
  function reportButton(out, r, m, u, why) {
    const R = REP[lang] || REP.en;
    const btn = document.createElement('button');
    btn.className = 'btn'; btn.style.margin = '14px 0'; btn.textContent = R.btn;
    btn.onclick = () => {
      const list = (keys, dict) => keys.map((k) => esc((dict || {})[k] || k)).join('، ') || esc(R.any);
      const levelName = m.level ? (u[m.level] || m.level) : R.any;
      const budgetName = (u.budget && u.budget[m.budget || 'any']) || R.any;
      const top = r.countries.slice(0, 5);
      let el = document.getElementById('rep'); if (!el) { el = document.createElement('div'); el.id = 'rep'; document.body.appendChild(el); }
      el.innerHTML = `<h1>${esc(R.title)} — «${esc(u.brand || 'طلاب')}»</h1><p class="meta">${esc(R.sub)} · ${esc(R.date)}: ${new Date().toLocaleDateString(lang)}</p>
        <h2>${esc(R.profile)}</h2><table class="rt">
        <tr><th>${esc(R.nat)}</th><td>${profile.nat ? esc(countryName(profile.nat)) : esc(R.any)}</td></tr>
        <tr><th>${esc(R.level)}</th><td>${esc(levelName)}</td></tr>
        <tr><th>${esc(R.budget)}</th><td>${esc(budgetName)}</td></tr>
        <tr><th>${esc(R.langs)}</th><td>${(m.langs || []).map((l) => esc(window.LANG_NAMES[l] || l)).join('، ') || esc(R.any)}</td></tr>
        <tr><th>${esc(R.interests)}</th><td>${list(m.interests || [], u.int)}</td></tr>
        <tr><th>${esc(R.goals)}</th><td>${list(m.goals || [], u.goal)}</td></tr></table>
        <h2>${esc(R.dest)}</h2>${top.map((c) => `<div class="rc"><h3>${flag(c.code)} ${esc(c.name)} — ${esc(fitLabel(c))}</h3><ul>${c.reasons.map((x) => `<li>✓ ${esc(why(x))}</li>`).join('')}${c.gaps.map((g) => `<li>– ${esc(u.gap[g] || g)}</li>`).join('')}</ul></div>`).join('')}
        ${r.majors.length ? `<h2>${esc(R.majors)}</h2><p>${r.majors.slice(0, 8).map((x) => esc(x.name)).join('، ')}</p>` : ''}
        <h2>${esc(R.next)}</h2><ol>${R.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
        <p class="rnote">${esc(R.note)}</p><p class="rfoot">tolab.me</p>`;
      document.body.classList.add('printing');
      window.print();
      setTimeout(() => document.body.classList.remove('printing'), 500);
    };
    out.appendChild(btn);
  }

  // ---- Comparison pages: #/compare/<country|major|test>/<A>/<B>
  const cmpCache = {};
  async function compare(kind = 'country', a = '', b = '') {
    const u = t();
    const tests = cmpCache.tests?.lang === lang ? cmpCache.tests.data : (cmpCache.tests = { lang, data: await api('/tests') }).data;
    const options = kind === 'country' ? meta.countries.map((c) => [c.code, c.name])
      : kind === 'major' ? meta.majors.map((m) => [m.slug, m.name]) : tests.map((x) => [x.slug, x.name]);
    const sel = (id, cur) => `<select id="${id}"><option value="">${esc(u.pickTwo)}</option>${options.map(([v, n]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    const kinds = [['country', u.cCountries], ['major', u.cMajors], ['test', u.cTests]];
    let result = '';
    if (a && b) {
      try {
        const q = kind === 'country' ? `/compare/countries?a=${a}&b=${b}${natQ()}` : kind === 'major' ? `/compare/majors?a=${a}&b=${b}` : `/compare/tests?a=${a}&b=${b}`;
        const d = await api(q);
        const two = (label, x, y) => `${label ? `<h2>${esc(label)}</h2>` : ""}<div class="cmp"><div class="col">${x}</div><div class="col">${y}</div></div>`;
        const head = (n, code) => `<b class="ch">${code && kind === 'country' ? flag(code) + ' ' : ''}${esc(n)}</b>`;
        if (kind === 'country') {
          const facts = (c, k) => c.facts[k].length ? c.facts[k].map(factHtml).join('') : `<div class="empty">${esc(u.noFacts)}</div>`;
          result = two('', head(d.a.name, d.a.code), head(d.b.name, d.b.code))
            + two(u.coverageRow, `<span class="cov ${d.a.coverage}">${esc(u.cov[d.a.coverage])}</span>`, `<span class="cov ${d.b.coverage}">${esc(u.cov[d.b.coverage])}</span>`)
            + d.categories.map((k) => two(u.cat[k], facts(d.a, k), facts(d.b, k))).join('')
            + two(u.majorsOffered, d.a.majors.map((m) => `<span class="chip">${esc(m.name)}</span>`).join(' '), d.b.majors.map((m) => `<span class="chip">${esc(m.name)}</span>`).join(' '))
            + two(u.uniRow, String(d.a.universities_total), String(d.b.universities_total));
        } else if (kind === 'major') {
          const list = (m) => m.countries.map((c) => `<a class="chip" href="#/country/${c.code}">${flag(c.code)} ${esc(c.name)} · ${esc(c.languages.join('/').toUpperCase())}</a>`).join(' ') || esc(u.nothing);
          result = two('', head(d.a.name), head(d.b.name)) + two(u.cCountries, list(d.a), list(d.b)) + two(u.uniRow, String(d.a.universities), String(d.b.universities))
            + `<h2>${esc(u.shared)}</h2><div class="chips">${d.shared.map((c) => `<a class="chip" href="#/country/${c}">${flag(c)} ${esc(countryName(c))}</a>`).join('') || esc(u.nothing)}</div>`;
        } else {
          const site = (x) => `<a href="${safeUrl(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.url.replace(/^https?:\/\//, ''))}</a>`;
          result = two('', head(d.a.name), head(d.b.name)) + two(u.languageRow, esc(d.a.language.toUpperCase()), esc(d.b.language.toUpperCase()))
            + two(u.purposeRow, esc(d.a.purpose), esc(d.b.purpose)) + two(u.acceptedRow, esc(d.a.accepted), esc(d.b.accepted))
            + two(u.officialSite, site(d.a), site(d.b)) + `<div class="note">${esc(u.sample)}</div>`;
        }
      } catch { result = `<div class="note">${esc(u.noResults)}</div>`; }
    }
    $('#app').innerHTML = `${backLink()}<h1>${esc(u.compare)}</h1>
      <div class="tabs">${kinds.map(([k, n]) => `<button data-k="${k}" aria-selected="${k === kind}">${esc(n)}</button>`).join('')}</div>
      <div class="pair">${sel('c-a', a)}<span>vs</span>${sel('c-b', b)}</div>${result}`;
    document.querySelectorAll('.tabs button').forEach((x) => x.onclick = () => { location.hash = `#/compare/${x.dataset.k}`; });
    const go = () => { location.hash = `#/compare/${kind}/${$('#c-a').value}/${$('#c-b').value}`; };
    $('#c-a').onchange = go; $('#c-b').onchange = go;
  }

  // ---- Degree recognition: #/recognition/<from>/<to>. Shows only documented facts, plus the official networks; never an invented equivalence.
  async function recognition(from = '', to = '', prof = '') {
    const u = t(); if (!to && !from && profile.nat) to = profile.nat;
    const fill = (str, o) => str.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
    const listed = (await api('/recognition/countries')).countries;
    let result = '';
    if (to) {
      const c = await api(`/countries/${to}?x=1`); const fs = c.facts.recognition || [];
      result = `<h2>${esc(fill(u.recDocd, { c: c.name }))}</h2>` + (fs.length ? fs.map(factHtml).join('') : `<div class="note">${esc(fill(u.recNo, { c: c.name }))}</div>`);
    }
    const plist = (await api('/professions')).professions;
    let profBlock = '';
    if (prof && to) {
      const pr = await api(`/professions?profession=${encodeURIComponent(prof)}&country=${to}`);
      const pl = plist.find((x) => x.id === prof); const pn = pl ? (pl.label[lang] || pl.label.en) : prof;
      profBlock = pr.documented
        ? `<h3>${esc(u.profT)}: ${esc(pn)} → ${flag(to)} ${esc(countryName(to))}</h3><p class="meta">${esc(u.profBody)}: <b>${esc(pr.body[lang] || pr.body.en)}</b> ${badge('auto')}</p><div class="note">${esc(u.profAuto)}</div>` +
          `<ol class="steps">${pr.steps.map((x) => `<li>${esc(x.text[lang] || x.text.en)}<br><small><a href="${safeUrl(x.source.url)}" target="_blank" rel="noopener noreferrer">${esc(x.source.name)} ↗</a></small></li>`).join('')}</ol>`
        : `<div class="note">${esc(fill(u.profNone, { p: pn, c: countryName(to) }))}</div>`;
    }
    const profSel = `<label>${esc(u.profT)}<select id="r-prof"><option value="">${esc(u.profNone0)}</option>${plist.map((x) => `<option value="${x.id}"${x.id === prof ? ' selected' : ''}>${esc(x.label[lang] || x.label.en)}</option>`).join('')}</select></label>`;
    const fromLine = from ? `<p class="meta">${esc(u.recFrom)}: <a href="#/country/${from}">${flag(from)} ${esc(countryName(from))}</a></p>` : '';
    const link = (href, label) => `<li><a href="${href}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a></li>`;
    $('#app').innerHTML = `${backLink()}<h1>${esc(u.recT)}</h1><p class="meta">${esc(u.recIntro)}</p>
      <div class="card"><div class="form two"><label>${esc(u.recFrom)}${countrySelect('r-from', from, u.recPick)}</label><label>${esc(u.recTo)}${countrySelect('r-to', to, u.recPick)}</label>${profSel}</div></div>
      ${fromLine}${result}${profBlock}
      <h2>${esc(u.recStepsT)}</h2><ol class="steps"><li>${esc(u.recS1)}</li><li>${esc(u.recS2)}</li><li>${esc(u.recS3)}</li><li>${esc(u.recS4)}</li></ol>
      <p class="meta">${esc(u.recProf)}</p><div class="note">${esc(u.recWho)}</div><div class="note warn">${esc(u.recWarn)}</div>
      <h2>${esc(u.recNetT)}</h2><ul class="plain">
        ${link('https://www.enic-naric.net', u.recN1)}${link('https://www.unesco.org/en/higher-education/global-convention', u.recN2)}${link('https://www.coe.int/en/web/higher-education-and-research/enic-naric', u.recN3)}</ul>
      ${listed.length ? `<h2>${esc(u.recListed)}</h2><div class="chips">${listed.map((c) => `<a class="chip" href="#/recognition/${from || '-'}/${c}">${flag(c)} ${esc(countryName(c))}</a>`).join('')}</div>` : ''}`;
    const go = () => { location.hash = `#/recognition/${$('#r-from').value || '-'}/${$('#r-to').value || '-'}/${$('#r-prof').value || '-'}`; };
    $('#r-from').onchange = go; $('#r-to').onchange = go; $('#r-prof').onchange = go;
  }

  // My path (مساري): up to three paths side by side. No ranking and no winner: each topic is a published fact with its source, or "not documented yet".
  async function pathsPage() {
    const u = t(), saved = (profile.paths || []).slice(0, 3);
    while (saved.length < 3) saved.push({ major: '', country: '', level: '' });
    const lvOpts = (cur) => `<option value="">${esc(u.anyLevel)}</option>${['bachelor', 'master', 'doctorate'].map((v) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(u[v])}</option>`).join('')}`;
    $('#app').innerHTML = `${backLink()}<h1>${esc(u.pthT)}</h1><p class="meta">${esc(u.pthIntro)}</p>
      <form id="pf" class="mform">${saved.map((x, i) => `<fieldset class="card"><legend>${esc(u.pthSlot)} ${i + 1}</legend>
        <label>${esc(u.mTarget)}${majorSelect(`p-m${i}`, x.major, u.anyMajor)}</label>
        <label>${esc(u.cCountries)}${countrySelect(`p-c${i}`, x.country, u.chooseCountry)}</label>
        <label>${esc(u.mLevel)}<select id="p-l${i}">${lvOpts(x.level)}</select></label></fieldset>`).join('')}
        <div class="row"><button class="btn">${esc(u.pthRun)}</button></div></form><div id="pres"></div>`;
    const run = async () => {
      const sel = [0, 1, 2].map((i) => ({ major: $(`#p-m${i}`).value, country: $(`#p-c${i}`).value, level: $(`#p-l${i}`).value }));
      profile.paths = sel; saveProfile();
      const picked = sel.filter((x) => x.major && x.country);
      const out = $('#pres');
      if (picked.length < 2) { out.innerHTML = `<div class="note">${esc(u.pthNone)}</div>`; return; }
      const r = await api(`/paths?${picked.map((x) => `p=${x.major}.${x.country}.${x.level}`).join('&')}${profile.nat ? `&nat=${profile.nat}` : ''}`);
      const L = (x) => `<bdi dir="ltr">${esc(x)}</bdi>`;
      out.innerHTML = `<div class="grid pathgrid">${r.paths.map((p) => {
        if (p.error) return `<div class="card"><div class="note">${esc(u.errLoad)}</div></div>`;
        const lvl = p.level ? (p.offered ? (p.offered.level_ok ? `<span class="badge auto">✓ ${esc(u[p.level])}</span>` : `<span class="badge fb">${esc(u.pthLvlNo)}</span>`) : '') : '';
        const off = p.offered ? `<div class="meta">${esc(u.pthLang)}: ${L(p.offered.languages.join('/').toUpperCase())} ${lvl}</div>` : `<div class="note">${esc(u.pthNotOff)}</div>`;
        const rows = p.topics.map((x) => `<div class="fact"><b>${esc(u.cat[x.topic])}</b>${x.documented ? `<p>${esc(x.text)}</p><div class="foot">${badge(x.confidence)}${x.source_url ? `<a href="${safeUrl(x.source_url)}" target="_blank" rel="noopener noreferrer">${esc(x.source_name || 'source')} ↗</a>` : ''}</div>` : `<p class="meta">${esc(u.advUnknown)}</p>`}</div>`).join('');
        const dem = p.demand ? `<div class="fact"><b>${esc(u.pthDemand)}</b> ${flag('US')} <p>${esc(p.demand.title[lang] || p.demand.title.en)}: ${L((p.demand.growth > 0 ? '+' : '') + p.demand.growth + '%')} (${L(p.demand.period)}) <small><a href="${safeUrl(p.demand.url)}" target="_blank" rel="noopener noreferrer">BLS ↗</a></small></p></div>` : `<div class="fact"><b>${esc(u.pthDemand)}</b><p class="meta">${esc(u.carNone)}</p></div>`;
        const cert = `<div class="fact"><b>${esc(u.certT)}</b><p>${p.certifications.length ? p.certifications.map((c) => esc(c[lang] || c.en)).join(' · ') : esc(u.carNone)}</p></div>`;
        return `<section class="card pathcard"><h3>${flag(p.country)} ${esc(p.country_name)}</h3><h3><a href="#/major/${esc(p.major)}">${esc(p.major_name)}</a></h3>${off}
          <div class="meter" aria-hidden="true"><i style="width:${Math.round((p.documented_topics / p.total_topics) * 100)}%"></i></div><small>${esc(u.pthDoc.replace('{n}', p.documented_topics).replace('{m}', p.total_topics))}</small>${rows}${dem}${cert}
          <a class="btn sm" href="#/country/${p.country}">${esc(u.advOpen)}</a></section>`;
      }).join('')}</div><div class="note warn">${esc(u.pthWarn)}</div>`;
    };
    $('#pf').onsubmit = (e) => { e.preventDefault(); run(); };
    if (saved.filter((x) => x.major && x.country).length >= 2) run();
  }

  // Discover: one question at a time, answers kept only in memory; the server scores them statelessly.
  async function discover() {
    const u = t(), d = await api('/discover'), n = d.questions.length, a = [];
    const typeName = (k) => String(u['dc' + k]).split(/[:：]/);
    const step = () => {
      const i = a.length;
      $('#app').innerHTML = `${backLink()}<h2>${esc(u.dcT)}</h2><p class="hint">${esc(u.dcIntro)}</p>
        <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${i}"><i style="width:${Math.round((i / n) * 100)}%"></i></div>
        <p class="meta">${i + 1} ${esc(u.dcOf)} ${n}</p>
        <section class="card-block"><h3 dir="auto">${esc(d.questions[i])}</h3>
          <div class="cks dcans">${[2, 1, 0].map((v) => `<button class="tg" data-v="${v}">${esc(u['dc' + v])}</button>`).join('')}</div></section>
        ${i ? `<button class="btn sm" id="dcb">${esc(u.dcBack)}</button>` : ''}`;
      document.querySelectorAll('.dcans .tg').forEach((b) => { b.onclick = () => { a.push(Number(b.dataset.v)); a.length === n ? done() : step(); }; });
      if (i) $('#dcb').onclick = () => { a.pop(); step(); };
    };
    const done = async () => {
      const r = await api(`/discover/result?a=${a.join('')}`);
      const bars = Object.keys(r.types).map((k) => `<div class="dcbar"><span>${esc(typeName(k)[0])}</span><div class="meter"><i style="width:${Math.round((r.types[k] / 6) * 100)}%"></i></div><b>${r.types[k]}/6</b></div>`).join('');
      const top = r.top.map((k) => `<p><b>${esc(typeName(k)[0])}</b>: ${esc((typeName(k)[1] || '').trim())}</p>`).join('');
      $('#app').innerHTML = `${backLink()}<h2>${esc(u.dcResT)}</h2>
        <section class="card-block">${bars}</section>
        ${r.majors.length ? `<section class="card-block">${top}</section><h3>${esc(u.dcMaj)}</h3><div class="grid">${r.majors.map((m) => `<div class="card"><h3><a href="#/major/${esc(m.slug)}">${esc(m.name)}</a></h3><div class="meta">${esc(typeName(m.primary)[0])} · ${esc(typeName(m.secondary)[0])}</div>${m.has_demand ? `<span class="badge auto">${esc(u.dcDem)}</span>` : ''}<div class="row"><button type="button" class="btn sm dcgo" data-slug="${esc(m.slug)}">${esc(u.dcWhere)}</button></div></div>`).join('')}</div>` : `<div class="note">${esc(u.dcFlat)}</div>`}
        <div class="note warn">${esc(u.dcWarn)}</div><button class="btn" id="dcr">${esc(u.dcAgain)}</button>`;
      $('#dcr').onclick = () => discover();
      // Connect to the matcher: this major becomes the target, then the matcher runs and shows where it is documented.
      document.querySelectorAll('.dcgo').forEach((b) => { b.onclick = () => { profile.match = { ...(profile.match || {}), major: b.dataset.slug, budget: (profile.match || {}).budget || 'any' }; saveProfile(); location.hash = '#/match/run'; }; });
    };
    step();
  }

  // Chat page: a conversation thread (kept for this visit). Answers come from documented facts and tools only; nothing is generated.
  const chatThread = [];
  async function ask(q) {
    const u = t();
    const fill = (str, o) => str.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
    const L = (x) => `<bdi dir="ltr">${esc(x)}</bdi>`;
    const pct = (n) => `${n > 0 ? '+' : ''}${n}%`;
    const blockHtml = (b) => {
      const head = `<h3>${esc(b.name)}</h3>`;
      if (b.type === 'demand') return b.documented
        ? `<section class="card-block">${head}<p class="meta">${esc(fill(u.carWarn, { y: '⁦' + b.period + '⁩' }))}</p>${b.jobs.map((j) => `<div class="fact"><b>${esc(j.title[lang] || j.title.en)}</b> ${flag('US')} — ${L(pct(j.growth))} <small><a href="${safeUrl(j.url)}" target="_blank" rel="noopener noreferrer">BLS ↗</a></small></div>`).join('')}<a href="#/major/${esc(b.major)}">${esc(u.advOpen)}</a></section>`
        : `<div class="note"><b>${esc(b.name)}</b>: ${esc(u.carNone)}</div>`;
      if (b.type === 'certs') return b.documented
        ? `<section class="card-block">${head}${b.items.map((c) => `<div class="fact"><span class="badge auto">${esc(c.kind === 'licence' ? u.certLic : u.certCert)}</span> <b>${esc(c.name[lang] || c.name.en)}</b> — ${esc(c.body[lang] || c.body.en)} <small><a href="${safeUrl(c.url)}" target="_blank" rel="noopener noreferrer">${esc(u.certSrc)} ↗</a></small></div>`).join('')}<div class="note warn">${esc(u.certWarn)}</div></section>`
        : `<div class="note"><b>${esc(b.name)}</b>: ${esc(u.certNone)}</div>`;
      if (b.type === 'classif') return b.documented
        ? `<section class="card-block">${head}<div class="fact">${esc(u.clsIsced)}: <b>${L(b.isced.code)} · ${esc(b.isced.name[lang] || b.isced.name.en)}</b></div>${b.isco.map((o) => `<div class="fact">ISCO-08 ${L(o.code)} · ${esc(o.title[lang] || o.title.en)}</div>`).join('')}<div class="note warn">${esc(u.clsWarn)}</div></section>`
        : `<div class="note"><b>${esc(b.name)}</b>: ${esc(u.carNone)}</div>`;
      return '';
    };
    if (q) {
      const r = await api(`/chat?q=${encodeURIComponent(q)}${profile.nat ? `&nat=${profile.nat}` : ''}`);
      let out = '';
      if (r.needs === 'country' && !r.blocks.length) out = `<div class="note">${esc(u.advNeedsCountry)}</div>`;
      out += r.blocks.map(blockHtml).join('');
      out += r.answers.map((a) => `<section class="card-block"><h3>${flag(a.code)} ${esc(a.name)} <a href="#/country/${a.code}">${esc(u.advOpen)}</a></h3>${a.facts.map(factHtml).join('')}</section>`).join('');
      out += r.unknown.map((x) => `<div class="note"><b>${esc(x.name)}</b>: ${esc(u.advUnknown)} <a href="#/country/${x.code}">${esc(u.advOpen)}</a></div>`).join('');
      if (!chatThread.length || chatThread[chatThread.length - 1].q !== q) chatThread.push({ q, out });
    }
    const thread = chatThread.slice(-6).map((m) => `<div class="bub me" dir="auto">${esc(m.q)}</div><div class="bub bot">${m.out}</div>`).join('');
    $('#app').innerHTML = `${backLink()}<h2>${esc(u.advTitle)}</h2><p class="hint">${esc(u.advHint)}</p>
      <div class="thread" aria-live="polite">${thread || `<div class="chips">${[u.chatEx1, u.chatEx2, u.chatEx3].map((x) => `<a class="chip" href="#/ask/${encodeURIComponent(x)}">${esc(x)}</a>`).join('')}</div>`}</div>
      <form id="askf" class="askbar"><input id="askq" type="search" maxlength="300" placeholder="${esc(u.advPlaceholder)}" autocomplete="off"><button>${esc(u.advisor)}</button></form>`;
    $('#askf').onsubmit = (e) => { e.preventDefault(); const v = $('#askq').value.trim(); if (v) location.hash = `#/ask/${encodeURIComponent(v)}`; };
    if (thread) { const th = document.querySelector('.thread'); th.lastElementChild?.scrollIntoView({ block: 'nearest' }); }
  }

  async function applyPage(cc) {
    const L = (k) => t()[k].split('|');
    $('#app').innerHTML = `${backLink(cc ? '#/country/' + cc : '#/')}
      <h1>${esc(t().apT)}</h1><p class="intro">${esc(t().apIntro)}</p><div class="note">${esc(t().apStatus)}</div>
      <h2>${esc(t().apStepsT)}</h2><ol class="steps">${L('apSteps').map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      <h2>${esc(t().apPrinT)}</h2><ul class="plain">${L('apPrin').map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="askcta"><button class="btn xl" id="ap-go">${esc(t().apBtn)}</button><p class="meta" id="ap-out" aria-live="polite"></p></div>`;
    $('#ap-go').onclick = async (e) => { e.target.disabled = true; const ok = await signal('apply', cc); $('#ap-out').textContent = ok ? t().apDone : t().errLoad; };
  }

  async function route() {
    window.scrollTo(0, 0);
    const [, kind, arg] = location.hash.split('/');
    try {
      if (!meta) meta = await api('/meta');
      if (kind === 'country' && arg) await country(arg);
      else if (kind === 'major' && arg) await major(arg);
      else if (kind === 'match') await matchPage(arg === 'run');
      else if (kind === 'news') await newsPage(arg);
      else if (kind === 'me') await mePage();
      else if (kind === 'recognition') { const [, , f, tt, pp] = location.hash.split('/'); await recognition(/^[A-Za-z]{2}$/.test(f || '') ? f.toUpperCase() : '', /^[A-Za-z]{2}$/.test(tt || '') ? tt.toUpperCase() : '', /^[a-z]+$/.test(pp || '') ? pp : ''); }
      else if (kind === 'discover') await discover();
      else if (kind === 'paths') await pathsPage();
      else if (kind === 'apply') await applyPage(/^[A-Za-z]{2}$/.test(arg || '') ? arg.toUpperCase() : '');
      else if (kind === 'ask') await ask(arg ? decodeURIComponent(arg) : '');
      else if (kind === 'compare') { const [, , k, a, b] = location.hash.split('/'); await compare(['country', 'major', 'test'].includes(k) ? k : 'country', a, b); }
      else home();
    } catch (e) {
      $('#app').innerHTML = `${backLink()}<div class="note">${esc(t().errLoad)} <button class="btn sm" id="retry">${esc(t().retry)}</button></div>`;
      $('#retry').onclick = () => route();
    }
    markNav();
    const h = $('#app h1'); if (h) { h.setAttribute('tabindex', '-1'); if (navigator.userAgent && history.length > 1) h.focus({ preventScroll: true }); }
    $('#live').textContent = h ? h.textContent : '';
  }

  $('#lang').onchange = async (e) => { lang = e.target.value; localStorage.setItem('tolab.lang', lang); applyLang(); meta = null; route(); };
  window.addEventListener('hashchange', route);
  document.addEventListener('click', (e) => { if (!e.target.closest('.search')) $('#res') && ($('#res').hidden = true); });
  try { const th = localStorage.getItem('tolab.theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); document.documentElement.dataset.theme = th; } catch {}
  $('#theme').onclick = () => { const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = d; try { localStorage.setItem('tolab.theme', d); } catch {} $('#theme').textContent = d === 'dark' ? '☀' : '🌙'; };
  applyLang(); route();
})();
