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
    $('#mainnav').innerHTML = [['#/', 'nHome'], ['#/match', 'nMatch'], ['#/compare', 'nCompare'], ['#/recognition', 'nRecog'], ['#/news', 'nNews'], ['#/report', 'nReport'], ['#/ask', 'nAsk']].map(([h, k]) => `<a href="${h}">${esc(k === 'nReport' ? RDt().nav : t()[k])}</a>`).join('');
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

  // ---- Home motion: rotating destination line + country marquee (real covered countries only; respects reduced motion)
  const RT = { ar: 'وجهتك القادمة قد تكون', en: 'Your next destination could be', fr: 'Votre prochaine destination ?', de: 'Dein nächstes Ziel?', es: 'Tu próximo destino', zh: '你的下一站', hi: 'आपकी अगली मंज़िल' };
  const rotLine = (cs) => `<p class="rot"><span>${esc(RT[lang] || RT.en)}</span> <b class="rot-w" id="rotw">${esc(cs[0] ? cs[0].name : '')}</b></p>`;
  const marquee = (cs) => {
    const chip = (c, dup) => `<a class="mq-chip" href="#/country/${c.code}"${dup ? ' tabindex="-1"' : ''}><i>${esc(c.code)}</i>${esc(c.name)}</a>`;
    return `<div class="mq" role="region" aria-label="${esc(t().featured)}"><div class="mq-track"><span>${cs.map((c) => chip(c, false)).join('')}</span><span aria-hidden="true">${cs.map((c) => chip(c, true)).join('')}</span></div></div>`;
  };
  let rotTimer;
  const startRotator = (cs) => {
    clearInterval(rotTimer); const el = $('#rotw'); if (!el || cs.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let i = 0;
    rotTimer = setInterval(() => {
      if (!document.body.contains(el)) { clearInterval(rotTimer); return; }
      i = (i + 1) % cs.length; el.classList.add('out');
      setTimeout(() => { el.textContent = cs[i].name; el.classList.remove('out'); }, 280);
    }, 2400);
  };

  // ---- More life on the home page: floating study icons, rotating search examples, count-up numbers, scroll progress bar
  const floaters = () => {
    const ic = { cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>', plane: '<path d="M21 3L3 10l7 3 3 7z"/>', book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M8 7h7"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>' };
    return `<div class="fl" aria-hidden="true">${['cap', 'plane', 'book', 'globe'].map((k, i) => `<svg class="fl${i}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ic[k]}</svg>`).join('')}</div>`;
  };
  const PH = { ar: ['ماجستير في ألمانيا بمنحة', 'هندسة في تركيا', 'طب في الصين', 'دكتوراه في كندا', 'معادلة شهادتي'], en: ['Master’s in Germany with a scholarship', 'Engineering in Türkiye', 'Medicine in China', 'PhD in Canada', 'Recognition of my degree'] };
  let phTimer;
  const startPlaceholder = () => {
    clearInterval(phTimer); const q = $('#q'), list = PH[lang]; if (!q || !list || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const base = q.placeholder; let i = -1;
    phTimer = setInterval(() => {
      if (!document.body.contains(q)) { clearInterval(phTimer); return; }
      if (document.activeElement === q || q.value) return;
      i = (i + 1) % (list.length + 1); q.placeholder = i === list.length ? base : list[i];
    }, 2600);
  };
  (() => {
    const bar = document.createElement('div'); bar.id = 'sp'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
    let tick = false;
    addEventListener('scroll', () => { if (tick) return; tick = true; requestAnimationFrame(() => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`; tick = false; }); }, { passive: true });
  })();
  async function home() {
    const covered = meta.countries.filter((c) => c.wave).sort((x, y) => x.wave - y.wave || x.name.localeCompare(y.name, lang)).slice(0, 20);
    const live = profile.live || { interests: [], budget: '', level: '', where: '' };
    const chip = (grp, v, label, on) => `<button type="button" class="tg ${on ? 'on' : ''}" data-g="${grp}" data-v="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
    const nCov = covered.length;
    $('#app').innerHTML = `
      <section class="hero2">${floaters()}<div>
        <span class="eyebrow"><b class="cu" data-to="${meta.countries.length}">${meta.countries.length}</b> ${esc(t().sCountries)} · <b class="cu" data-to="${meta.majors.length}">${meta.majors.length}</b> ${esc(t().sMajors)} · ${esc(t().sourcedEvery)}</span>
        <h1>${esc(t().h1)}<span class="d">.</span></h1>
        ${rotLine(covered)}
        <p class="intro">${esc(t().intro)}</p><p class="scope">${esc(t().scope)}</p>
        ${reportBanner()}
        <div class="search hs"><input id="q" type="search" placeholder="${esc(t().search)}" autocomplete="off" aria-label="${esc(t().search)}"><div id="res" class="results" hidden></div></div>
        ${levelChips()}
        <a class="btn xl" href="#/match">${esc(t().cta1)}</a>
        <p class="indep">${esc(t().indep)}</p>${safetyChip()} ${servicesChip()}
        <div class="intents" role="group" aria-label="${esc(t().iAsk)}">
          <a class="chip" href="#/match" data-intent="afford">${esc(t().iAfford)}</a><a class="chip" href="#/match" data-intent="schol">${esc(t().iSchol)}</a><a class="chip" href="#/match" data-intent="stay">${esc(t().iStay)}</a>
          <a class="chip" href="#/recognition">${esc(t().iRecog)}</a><a class="chip" href="#/compare">${esc(t().iCmp)}</a><a class="chip" href="#/ask">${esc(t().iAsk)}</a><a class="chip" href="#/discover">${esc(t().dcCta)}</a><a class="chip" href="#/paths">${esc(t().pthT)}</a></div>
        <div class="trust"><span class="badge verified">${esc(t().verified)}</span><span class="badge auto">${esc(t().auto)}</span><span class="badge sample">${esc(t().sample)}</span></div>
      </div></section>
      ${marquee(covered)}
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
    reveal(); startRotator(covered); startPlaceholder(); document.querySelectorAll('.cu').forEach((el) => countUp(el, +el.dataset.to));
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
      { const holder = document.createElement('div'); holder.innerHTML = reportLink(m); out.appendChild(holder); profile.rep = { ...(profile.rep || {}), nat: profile.nat, level: m.level, budget: m.budget === 'any' ? '' : m.budget, interests: m.interests, major: m.major, langs: m.langs, goals: (m.goals || []).filter((g) => ['work', 'residency'].includes(g)).concat((m.goals || []).includes('scholarship') ? ['scholarship'] : []), where: m.where }; saveProfile(); }
    };
  }


  // ---- Deep personal report (#/report): a guided questionnaire, then a reasoned report built from documented facts only.
  const RD = {
    ar: {
      hb: { tag: 'الأقوى في المنصة', h: 'تقريرك الشخصي المفصّل في دقيقتين', s: 'أجب عن أسئلة قليلة، فنخبرك أي الوجهات تناسبك ولماذا، وما شروطها، وكيف تقدّم، وما الذي لم نوثّقه بعد.', pts: ['من مصادر رسمية فقط', 'بلا تسجيل', 'لا نحفظ إجاباتك'], c: 'ابنِ تقريري' },
      nav: '📄 تقرير مفصّل', title: 'تقريرك الشخصي المفصّل', intro: 'أجب عن الأسئلة التالية (دقيقتان)، وسنبني لك تقريرًا يشرح لماذا هذه الوجهات، وما الشروط، وكيف تقدّم، وما الذي لم نوثّقه بعد. لا نحفظ إجاباتك على خادمنا.',
      s1: '١. من أنت؟', s2: '٢. ماذا تريد أن تدرس؟', s3: '٣. اللغة', s4: '٤. التمويل', s5: '٥. حياتك وخططك',
      nat: 'جنسيتك', where: 'أين تريد الدراسة؟', any: 'لا فرق', home: 'في بلدي', abroad: 'خارج بلدي', level: 'المرحلة التي ستدرسها', gpa: 'معدلك في آخر شهادة', gpaA: 'ممتاز', gpaB: 'جيد جدًا', gpaC: 'جيد', gpaD: 'مقبول',
      interests: 'اهتماماتك (اختر ما يناسبك)', major: 'تخصص محدد تفكر فيه (اختياري)', intake: 'متى تنوي البدء؟', soon: 'خلال 6 أشهر', year: 'خلال سنة تقريبًا', later: 'بعد أكثر من سنة',
      langs: 'لغات تستطيع الدراسة بها', english: 'مستوى إنجليزيتك', eNone: 'لا أجيدها', eBasic: 'أساسي', eGood: 'جيد (بلا شهادة)', eCert: 'لدي شهادة معتمدة',
      budget: 'ميزانية الرسوم الدراسية', funding: 'كيف ستموّل دراستك؟', fSelf: 'على نفقتي', fPartial: 'أحتاج منحة جزئية', fFull: 'أحتاج منحة كاملة',
      family: 'هل ستسافر مع أسرتك؟', fAlone: 'وحدي', fSpouse: 'مع زوج/زوجة', fKids: 'مع زوجة/زوج وأطفال', plan: 'ما خطتك بعد التخرج؟', pReturn: 'العودة لبلدي', pSettle: 'الاستقرار في الخارج', pOpen: 'لم أقرر',
      goals: 'ما الأهم لك؟', gWork: 'العمل أثناء الدراسة وبعدها', gSch: 'المنح', gRes: 'وضوح الإقامة والتأشيرة', build: 'ابنِ تقريري', needInt: 'اختر اهتمامًا واحدًا على الأقل أو تخصصًا محددًا.',
      needHome: 'اختر جنسيتك أولًا لأن اختيارك «في بلدي».', loading: 'نحلّل إجاباتك…',
      summary: 'الخلاصة', bestFit: 'أفضل وجهة لك', top3: 'أقرب ثلاث وجهات', keyRisk: 'أهم ما ينتبه له', profile: 'ملفك كما فهمناه', ready: 'جاهزيتك', majors: 'تخصصات مقترحة بحسب اهتماماتك', why: 'لماذا هذه الوجهة؟', check: 'ما يحتاج تحققًا', crit: 'كيف حسبنا المطابقة', file: 'ملف الدولة (من المصادر الرسمية)',
      unis: 'جامعات للبدء منها', tests: 'اختبارات اللغة ذات الصلة', verify: 'تحقق قبل أن تقرر', compare: 'مقارنة سريعة', whyNot: 'لماذا لم تظهر وجهات أخرى؟', market: 'سوق العمل والشهادات المهنية', road: 'خارطة طريقك للتقديم', docs: 'قائمة الوثائق', ask: 'أسئلة تطرحها على الجامعة', plan: 'خطتك العملية', general: 'إرشاد عام',
      notDoc: 'غير موثّق بعد', moreInfo: 'معلومات أخرى (قد تكون أقدم أو أقل توثيقًا)', source: 'المصدر', fit: 'مطابقة', edit: '✎ عدّل إجاباتي', print: '📄 حفظ كـ PDF', 
      conf: { verified: 'مؤكَّد', auto: 'أولي', sample: 'عيّنة' },
      disclaimer: 'هذا تقرير إرشادي مستقل. «المطابقة» تقيس مدى توافق إجاباتك مع المعلومات الموثّقة في المنصة، وليست توقعًا لقبولك. ما لم نوثّقه يظهر «غير موثّق بعد» ولا نخمّنه. تحقق دائمًا من المصدر الرسمي قبل أي قرار. المنصة لا تتلقى مالًا من أي جامعة.',
      coverage: (a, t) => `تغطي المنصة بمعلومات موثّقة ${a} دولة من ${t} حاليًا، ونضيف المزيد باستمرار.`, today: 'تاريخ التقرير', growth: 'نمو الطلب المتوقع', marketNote: 'بيانات مرجعية من سوق العمل الأمريكي',
      yes: 'يناسبك', partial: 'جزئي', bad: 'لا يناسب', unknown: 'غير موثّق', kinds: { strength: '✓ نقطة قوة', risk: '⚠ انتبه', tip: '💡 نصيحة' },
    },
    en: {
      hb: { tag: 'Our strongest tool', h: 'Your detailed personal report in 2 minutes', s: 'Answer a few questions and we show which destinations fit you and why, the conditions, how to apply, and what we have not documented yet.', pts: ['Official sources only', 'No sign-up', 'Your answers are not stored'], c: 'Build my report' },
      nav: '📄 Detailed report', title: 'Your detailed personal report', intro: 'Answer a few questions (2 minutes) and we will build a report explaining why these destinations, the conditions, how to apply, and what we have not documented yet. Your answers are not stored on our server.',
      s1: '1. Who are you?', s2: '2. What do you want to study?', s3: '3. Language', s4: '4. Funding', s5: '5. Your life and plans',
      nat: 'Nationality', where: 'Where do you want to study?', any: 'Either', home: 'In my country', abroad: 'Abroad', level: 'Level to study', gpa: 'Grades in your last certificate', gpaA: 'Excellent', gpaB: 'Very good', gpaC: 'Good', gpaD: 'Acceptable',
      interests: 'Your interests', major: 'A specific major (optional)', intake: 'When do you plan to start?', soon: 'Within 6 months', year: 'In about a year', later: 'In over a year',
      langs: 'Languages you can study in', english: 'Your English level', eNone: 'None', eBasic: 'Basic', eGood: 'Good (no certificate)', eCert: 'I hold a certificate',
      budget: 'Tuition budget', funding: 'How will you fund it?', fSelf: 'Self-funded', fPartial: 'Partial scholarship', fFull: 'Full scholarship',
      family: 'Travelling with family?', fAlone: 'Alone', fSpouse: 'With spouse', fKids: 'With spouse and children', plan: 'Plan after graduating', pReturn: 'Return home', pSettle: 'Settle abroad', pOpen: 'Undecided',
      goals: 'What matters most?', gWork: 'Work during/after study', gSch: 'Scholarships', gRes: 'Clear residency/visa', build: 'Build my report', needInt: 'Pick at least one interest or a specific major.',
      needHome: 'Choose your nationality first, since you picked “in my country”.', loading: 'Analysing your answers…',
      summary: 'Summary', bestFit: 'Best-fit destination', top3: 'Closest three', keyRisk: 'Main thing to watch', profile: 'Your profile as we understood it', ready: 'Your readiness', majors: 'Majors suggested by your interests', why: 'Why this destination?', check: 'Needs checking', crit: 'How we scored it', file: 'Country file (official sources)',
      unis: 'Universities to start from', tests: 'Relevant language tests', verify: 'Verify before deciding', compare: 'Quick comparison', whyNot: 'Why other destinations did not appear', market: 'Job market and professional certifications', road: 'Your application roadmap', docs: 'Document checklist', ask: 'Questions to ask the university', plan: 'Your action plan', general: 'General guidance',
      notDoc: 'Not documented yet', moreInfo: 'Other entries (may be older or less verified)', source: 'Source', fit: 'Fit', edit: '✎ Edit my answers', print: '📄 Save as PDF',
      conf: { verified: 'Confirmed', auto: 'Preliminary', sample: 'Sample' },
      disclaimer: 'Independent advisory report. “Fit” measures how your answers match documented information on the platform; it is not a prediction of admission. Anything undocumented shows “not documented yet” and is never guessed. Always verify at the official source. The platform takes no money from any university.',
      coverage: (a, t) => `The platform currently documents ${a} of ${t} countries and keeps adding more.`, today: 'Report date', growth: 'Projected demand growth', marketNote: 'Reference data from the US job market',
      yes: 'Fits', partial: 'Partly', bad: 'Does not fit', unknown: 'Not documented', kinds: { strength: '✓ Strength', risk: '⚠ Watch out', tip: '💡 Tip' },
    },
  };
  const RDt = () => (lang === 'ar' ? RD.ar : RD.en);
  const reportBanner = () => { const b = RDt().hb; return `<a class="rbanner rv" href="#/report" id="rb"><span class="rb-tag">${esc(b.tag)}</span><b class="rb-h">${esc(b.h)}</b><span class="rb-s">${esc(b.s)}</span><span class="rb-pts">${b.pts.map((x) => `<i>✓ ${esc(x)}</i>`).join('')}</span><span class="btn xl rb-c">${esc(b.c)} ${arrow()}</span></a>`; };
  function reportLink(m) {
    return `<a class="btn" style="margin:14px 0;display:inline-block" href="#/report/run" id="goreport">${esc(RDt().nav)}</a>`;
  }
  async function reportPage(run) {
    const R = RDt(), u = t(), saved = profile.rep || {};
    const opt = (v, label, cur) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(label)}</option>`;
    const chk = (name, items, cur = []) => items.map(([v, label]) => `<label class="ck"><input type="checkbox" name="${name}" value="${esc(v)}" ${cur.includes(v) ? 'checked' : ''}> <span>${esc(label)}</span></label>`).join('');
    const langItems = ['en', 'ar', 'fr', 'de', 'es', 'zh', 'hi'].map((l) => [l, window.LANG_NAMES[l]]);
    const form = () => `${backLink()}<h1>${esc(R.title)}</h1><p class="meta">${esc(R.intro)}</p>
      <form id="rf" class="card mform">
        <fieldset><legend>${esc(R.s1)}</legend>
          <label>${esc(R.nat)}${countrySelect('r-nat', saved.nat || profile.nat || '', u.chooseCountry)}</label>
          <div class="form two"><label>${esc(R.level)}<select name="level">${opt('', u.anyLevel, saved.level || '')}${opt('bachelor', u.bachelor, saved.level)}${opt('master', u.master, saved.level)}${opt('doctorate', u.doctorate, saved.level)}</select></label>
          <label>${esc(R.gpa)}<select name="gpa">${opt('', '—', saved.gpa || '')}${opt('a', R.gpaA, saved.gpa)}${opt('b', R.gpaB, saved.gpa)}${opt('c', R.gpaC, saved.gpa)}${opt('d', R.gpaD, saved.gpa)}</select></label></div>
          <div class="cks">${[['any', R.any], ['home', R.home], ['abroad', R.abroad]].map(([v, l]) => `<label class="ck"><input type="radio" name="where" value="${v}" ${(saved.where || 'any') === v ? 'checked' : ''}> <span>${esc(l)}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>${esc(R.s2)}</legend><div class="cks">${chk('interests', Object.entries(u.int), saved.interests)}</div>
          <label>${esc(R.major)}${majorSelect('r-major', saved.major || '', u.anyMajor)}</label>
          <label>${esc(R.intake)}<select name="intake">${opt('soon', R.soon, saved.intake)}${opt('year', R.year, saved.intake || 'year')}${opt('later', R.later, saved.intake)}</select></label></fieldset>
        <fieldset><legend>${esc(R.s3)}</legend><div class="cks">${chk('langs', langItems, saved.langs)}</div>
          <label>${esc(R.english)}<select name="english">${opt('', '—', saved.english || '')}${opt('none', R.eNone, saved.english)}${opt('basic', R.eBasic, saved.english)}${opt('good', R.eGood, saved.english)}${opt('cert', R.eCert, saved.english)}</select></label></fieldset>
        <fieldset><legend>${esc(R.s4)}</legend>
          <div class="form two"><label>${esc(R.budget)}<select name="budget">${Object.entries(u.budget).map(([k, v]) => opt(k === 'any' ? '' : k, v, saved.budget || '')).join('')}</select></label>
          <label>${esc(R.funding)}<select name="funding">${opt('self', R.fSelf, saved.funding || 'self')}${opt('partial', R.fPartial, saved.funding)}${opt('full', R.fFull, saved.funding)}</select></label></div></fieldset>
        <fieldset><legend>${esc(R.s5)}</legend>
          <div class="form two"><label>${esc(R.family)}<select name="family">${opt('alone', R.fAlone, saved.family || 'alone')}${opt('spouse', R.fSpouse, saved.family)}${opt('kids', R.fKids, saved.family)}</select></label>
          <label>${esc(R.plan)}<select name="plan">${opt('open', R.pOpen, saved.plan || 'open')}${opt('return', R.pReturn, saved.plan)}${opt('settle', R.pSettle, saved.plan)}</select></label></div>
          <div class="cks">${chk('goals', [['work', R.gWork], ['scholarship', R.gSch], ['residency', R.gRes]], saved.goals)}</div></fieldset>
        <div class="row"><button class="btn">${esc(R.build)}</button></div></form><div id="rres"></div>`;
    $('#app').innerHTML = form();
    const f = $('#rf');
    const read = () => {
      const vals = (n) => [...f.querySelectorAll(`[name=${n}]:checked`)].map((x) => x.value);
      return { nat: $('#r-nat').value, level: f.level.value, gpa: f.gpa.value, where: f.querySelector('[name=where]:checked')?.value || 'any', interests: vals('interests'), major: $('#r-major').value, intake: f.intake.value,
        langs: vals('langs'), english: f.english.value, budget: f.budget.value, funding: f.funding.value, family: f.family.value, plan: f.plan.value, goals: vals('goals') };
    };
    const go = async () => {
      const a = read(); profile.rep = a; profile.nat = a.nat || profile.nat; saveProfile();
      const out = $('#rres');
      if (!a.interests.length && !a.major) { out.innerHTML = `<div class="note">${esc(R.needInt)}</div>`; return; }
      if (a.where === 'home' && !a.nat) { out.innerHTML = `<div class="note">${esc(R.needHome)}</div>`; return; }
      out.innerHTML = `<p class="meta">${esc(R.loading)}</p>`;
      const qs = Object.entries({ ...a, interests: a.interests.join(','), langs: a.langs.join(','), goals: a.goals.join(','), home: a.nat }).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
      const d = await api(`/report?${qs}`);
      out.innerHTML = renderReport(d, R);
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      $('#r-print').onclick = () => { document.querySelectorAll('#rres details').forEach((x) => { x.open = true; }); document.body.classList.add('print-report'); window.print(); setTimeout(() => document.body.classList.remove('print-report'), 800); };
      $('#r-edit').onclick = () => { f.scrollIntoView({ behavior: 'smooth' }); };
    };
    f.onsubmit = (e) => { e.preventDefault(); go().catch(() => { $('#rres').innerHTML = `<div class="note">${esc(t().errLoad)}</div>`; }); };
    if (run && (saved.interests?.length || saved.major)) setTimeout(() => f.requestSubmit(), 0);
  }
  function renderReport(d, R) {
    const u = t(), L2 = (x) => esc(x);
    const stat = (s) => ({ ok: ['✓', 'ok', R.yes], partial: ['◐', 'partial', R.partial], bad: ['✗', 'bad', R.bad], unknown: ['?', 'unknown', R.unknown] }[s] || ['?', 'unknown', R.unknown]);
    const dest = d.destinations;
    if (!dest.length) return `<div class="note">${esc(R.notDoc)}</div>`;
    const best = dest[0], risk = d.readiness.find((x) => x.kind === 'risk');
    const pr = d.profile, lvl = pr.level ? (u[pr.level] || pr.level) : '—';
    const row = (k, v) => `<tr><th>${L2(k)}</th><td>${v || '—'}</td></tr>`;
    const intNames = (pr.interests || []).map((k) => u.int[k] || k).join('، ');
    const meter = (p) => `<div class="rmeter" role="img" aria-label="${p}%"><i style="width:${p}%"></i><b>${p}%</b></div>`;
    const confTag = (c) => `<span class="badge ${c === 'verified' ? 'verified' : c === 'auto' ? 'auto' : 'fb'}">${L2(R.conf[c] || c)}</span>`;
    const srcLink = (f) => f.source_url ? `<a href="${safeUrl(f.source_url)}" target="_blank" rel="noopener noreferrer">${L2(R.source)}: ${L2(f.source_name || f.source_url.replace(/^https?:\/\//, '').slice(0, 40))} ↗</a>` : (f.source_name ? `${L2(R.source)}: ${L2(f.source_name)}` : '');
    return `<article class="rpt" id="rpt">
      <header class="rhead"><h2>${L2(R.title)} — «طلاب»</h2><p class="meta">${L2(R.today)}: ${L2(d.generated)} · tolab.me</p>
        <div class="rbar noprint"><button class="btn" id="r-print" type="button">${L2(R.print)}</button> <button class="btn sec" id="r-edit" type="button">${L2(R.edit)}</button></div></header>
      <section class="rsum card"><h3>${L2(R.summary)}</h3>
        <p><b>${L2(R.bestFit)}:</b> ${flag(best.code)} ${L2(best.name)} — ${best.percent}% (${L2(best.label)})</p>
        <p><b>${L2(R.top3)}:</b> ${dest.slice(0, 3).map((x) => `${flag(x.code)} ${L2(x.name)}`).join(' · ')}</p>
        ${risk ? `<p><b>${L2(R.keyRisk)}:</b> ${L2(risk.text)}</p>` : ''}</section>
      <section><h3>${L2(R.profile)}</h3><table class="rt">
        ${row(R.nat, pr.nat ? L2(countryName(pr.nat)) : '')}${row(R.level, L2(lvl))}${row(R.gpa, L2(pr.gpa))}${row(R.interests.replace(/\s*[(（].*$/, ''), L2(intNames))}${row(R.budget, L2(pr.budget))}</table></section>
      <section><h3>${L2(R.ready)}</h3><ul class="rrd">${d.readiness.map((x) => `<li class="${x.kind}"><b>${L2(R.kinds[x.kind])}</b> ${L2(x.text)}</li>`).join('')}</ul></section>
      ${d.majors.suggested.length ? `<section><h3>${L2(R.majors)}</h3><p>${d.majors.suggested.map((m) => `<span class="chip">${L2(m.name)}</span>`).join(' ')}</p></section>` : ''}
      ${dest.map((x) => `<section class="rdest card"><div class="rtop"><span class="rk">${x.rank}</span><h3>${flag(x.code)} ${L2(x.name)}</h3><span class="badge ${x.percent >= 75 ? 'verified' : x.percent >= 50 ? 'auto' : 'fb'}">${L2(x.label)}</span></div>${x.no_data ? '' : meter(x.percent)}
        ${x.why_yes.length ? `<h4>${L2(R.why)}</h4><ul>${x.why_yes.map((s) => `<li>✓ ${L2(s)}</li>`).join('')}</ul>` : ''}
        ${x.why_check.length ? `<h4>${L2(R.check)}</h4><ul>${x.why_check.map((s) => `<li>– ${L2(s)}</li>`).join('')}</ul>` : ''}
        <details><summary>${L2(R.crit)}</summary><table class="rt">${x.criteria.map((c) => { const [ic, cl, tx] = stat(c.status); return `<tr><th>${L2(c.label)}</th><td><span class="rs ${cl}">${ic} ${L2(tx)}</span> <small>${c.points}/${c.max}</small><br><small>${L2(c.detail)}</small></td></tr>`; }).join('')}</table></details>
        <details ${x.rank === 1 ? 'open' : ''}><summary>${L2(R.file)} (${x.documented_categories}/${x.total_categories})</summary>
          ${x.dossier.map((c) => `<div class="rcat"><h5>${L2(c.label)}</h5>${c.documented ? `<p>${confTag(c.facts[0].confidence)} ${L2(c.facts[0].text)}<br><small>${srcLink(c.facts[0])}</small></p>` + (c.facts.length > 1 ? `<details class="more"><summary>${L2(R.moreInfo)} (${c.facts.length - 1})</summary>${c.facts.slice(1).map((f) => `<p>${confTag(f.confidence)} ${L2(f.text)}<br><small>${srcLink(f)}</small></p>`).join('')}</details>` : '') : `<p class="empty">${L2(R.notDoc)}</p>`}</div>`).join('')}</details>
        ${x.universities.length ? `<details><summary>${L2(R.unis)}</summary><ul>${x.universities.map((q) => `<li><a href="${safeUrl(q.url)}" target="_blank" rel="noopener noreferrer">${L2(q.name)}</a>${q.rank ? ` <small>(${L2(q.system || '')} ${L2(q.rank)})</small>` : ''}</li>`).join('')}</ul></details>` : ''}
        ${x.language_tests.length ? `<details><summary>${L2(R.tests)}</summary><ul>${x.language_tests.map((q) => `<li><b>${L2(q.name)}</b>: ${L2(q.accepted)}${q.url ? ` <a href="${safeUrl(q.url)}" target="_blank" rel="noopener noreferrer">↗</a>` : ''}</li>`).join('')}</ul></details>` : ''}
        ${x.verify.length ? `<h4>${L2(R.verify)}</h4><ul>${x.verify.map((s) => `<li>🔎 ${L2(s)}</li>`).join('')}</ul>` : ''}</section>`).join('')}
      ${d.matrix.length ? `<section><h3>${L2(R.compare)}</h3><div class="rscroll"><table class="rt"><tr><th></th>${dest.slice(0, 3).map((x) => `<th>${flag(x.code)} ${L2(x.name)}</th>`).join('')}</tr>${d.matrix.map((r) => `<tr><th>${L2(r.row)}</th>${r.cells.map((c) => `<td>${L2(c)}</td>`).join('')}</tr>`).join('')}</table></div></section>` : ''}
      ${d.why_not.length ? `<section><h3>${L2(R.whyNot)}</h3><ul>${d.why_not.map((w) => `<li><b>${flag(w.code)} ${L2(w.name)}</b> (${w.percent}%): ${L2(w.reason)}</li>`).join('')}</ul></section>` : ''}
      ${d.market ? `<section><h3>${L2(R.market)}</h3><p>${L2(d.market.major)}: ${L2(d.market.title)} — ${L2(R.growth)} ${d.market.growth}% (${L2(d.market.period)}). <small>${L2(R.marketNote)} · <a href="${safeUrl(d.market.url)}" target="_blank" rel="noopener noreferrer">${L2(R.source)} ↗</a></small></p>${d.certifications.length ? `<ul>${d.certifications.map((c) => `<li><b>${L2(c.name)}</b> — ${L2(c.body)}</li>`).join('')}</ul>` : ''}</section>` : ''}
      <section><h3>${L2(R.road)} <span class="badge fb">${L2(R.general)}</span></h3><ol class="rroad">${d.roadmap.map((s) => `<li><b>${L2(s.when)} — ${L2(s.title)}</b><br>${L2(s.text)}</li>`).join('')}</ol></section>
      <section><h3>${L2(R.docs)} <span class="badge fb">${L2(R.general)}</span></h3><ul>${d.documents.map((s) => `<li>☐ ${L2(s)}</li>`).join('')}</ul></section>
      <section><h3>${L2(R.ask)}</h3><ol>${d.ask.map((s) => `<li>${L2(s)}</li>`).join('')}</ol></section>
      <section><h3>${L2(R.plan)}</h3><ul>${d.plan.map((s) => `<li>${L2(s)}</li>`).join('')}</ul></section>
      <p class="rnote">${L2(R.disclaimer)} ${L2(R.coverage(d.coverage.assessed, d.coverage.total))}</p><p class="rfoot">tolab.me</p></article>`;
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


  // ---- Safety guide (#/safety): how to spot misleading study-abroad ads. Generic; names no agency.
  const SAFE = {
    ar: { nav: 'تحذير: إعلانات مضلِّلة', title: 'كيف تكتشف إعلان دراسة بالخارج مضلِّلًا؟', intro: 'كثير من الإعلانات تجذبك بأسعار منخفضة و«منح كاملة». هذه علامات تستحق التوقف قبل أن تدفع أي مبلغ. هذا دليل عام لا يتهم جهة بعينها.',
      flags: [
        ['«منحة كاملة» مع رسوم «معالجة المنحة»', 'المنحة الحقيقية لا تُباع. إذا طُلب منك مبلغ كبير لقاء «ضمان» المنحة أو معالجتها، فهذه علامة خطر. المنح الرسمية تُقدَّم عبر موقع الجهة المانحة أو الجامعة مجانًا.'],
        ['شرط «ادفع أولًا» قبل خطاب قبول رسمي', 'لا تدفع للوكيل رسومًا كبيرة قبل أن تحصل على خطاب قبول من الجامعة وتتحقق منه من موقعها الرسمي.'],
        ['ضغط وعجلة', '«المقاعد محدودة» و«فرصة نادرة» و«حتى اكتمال المقاعد» أسلوب لدفعك لقرار سريع. القبول الحقيقي له مواعيد معلنة على موقع الجامعة.'],
        ['جامعة بلا اسم أو معلومات ناقصة', 'إعلان يخفي اسم الجامعة أو يذكر «جامعة في مقاطعة كذا» دون رابط رسمي لا يمكن التحقق منه.'],
        ['أسعار تبدو أرخص من المعتاد بكثير', 'قارن بصفحة الجامعة نفسها. السعر الشامل «رسوم + سكن + خدمات» قد يخفي رسومًا إضافية تظهر لاحقًا.'],
        ['تواصل عبر تطبيق دردشة فقط', 'وكالة جادة لها موقع وعنوان وسجل تجاري ووسيلة دفع موثقة، وتعطيك عقدًا مكتوبًا بالرسوم والاسترداد.'],
        ['مواعيد أو تفاصيل متناقضة', 'تواريخ دفعات أو قبول لا تتفق داخل الإعلان نفسه إشارة إلى إعلان غير مدقَّق.']],
      do: ['ادخل الموقع الرسمي للجامعة بنفسك (لا عبر الرابط في الإعلان) وتأكد من البرنامج والرسوم والموعد.', 'اطلب خطاب القبول الرسمي وتحقق منه مع مكتب القبول مباشرة.', 'ادفع رسوم الجامعة إلى حساب الجامعة نفسه كلما أمكن.', 'اطلب عقدًا مكتوبًا يوضح كل الرسوم وشروط الاسترداد قبل أي دفع.', 'للمنح الحكومية: راجع وزارة التعليم في بلدك أو الموقع الرسمي للمنحة.'],
      h1: 'علامات الخطر', h2: 'ماذا تفعل', note: 'هذا دليل توعوي عام وليس اتهامًا لجهة. المنصة لا تتقاضى مالًا من أي جامعة أو وكالة. تحقق دائمًا من المصدر الرسمي.', cta: 'ابنِ تقريري من مصادر رسمية', ban: 'تنبيه: قبل أن تدفع لأي إعلان دراسة بالخارج، اقرأ علامات الخطر' },
    en: { nav: 'Warning: misleading ads', title: 'How to spot a misleading study-abroad ad', intro: 'Many ads lure you with low prices and “full scholarships”. These are signs to pause before paying anything. This is a general guide and accuses no specific organisation.',
      flags: [
        ['“Full scholarship” plus a “scholarship processing fee”', 'Real scholarships are not sold. A large payment to “secure” or “process” a scholarship is a red flag. Official scholarships are applied for free through the funder or the university.'],
        ['“Pay first” before an official admission letter', 'Do not pay an agent large fees before you hold an admission letter from the university and have verified it on the university’s own site.'],
        ['Pressure and urgency', '“Limited seats”, “rare opportunity” and “until seats are filled” push you into a fast decision. Real admissions have published deadlines on the university site.'],
        ['No university name, or missing details', 'An ad that hides the university name or gives no official link cannot be verified.'],
        ['Prices far below normal', 'Compare with the university’s own page. An all-in “fees + housing + services” price can hide extra charges that appear later.'],
        ['Contact only through a chat app', 'A serious agency has a website, an address, a business registration, traceable payment and a written contract covering fees and refunds.'],
        ['Contradictory dates or details', 'Intake or payment dates that disagree inside the same ad suggest it was never checked.']],
      do: ['Open the university’s official site yourself (not via the ad link) and confirm programme, fees and deadline.', 'Ask for the official admission letter and verify it with the admissions office directly.', 'Pay university fees to the university’s own account whenever possible.', 'Get a written contract listing every fee and the refund terms before paying.', 'For government scholarships, check your ministry of education or the official scholarship site.'],
      h1: 'Red flags', h2: 'What to do', note: 'A general awareness guide, not an accusation against anyone. The platform takes no money from any university or agency. Always verify at the official source.', cta: 'Build my report from official sources', ban: 'Before paying any study-abroad ad, read the red flags' } };
  const SAFEt = () => SAFE[lang] || SAFE.en;
  const safetyChip = () => `<a class="chip" href="#/safety" style="margin-top:10px;display:inline-block">⚠ ${esc(SAFEt().nav)}</a>`;
  function safetyPage() {
    const S = SAFEt();
    $('#app').innerHTML = `${backLink()}<h1>${esc(S.title)}</h1><p class="intro">${esc(S.intro)}</p>
      <h2>${esc(S.h1)}</h2><div class="stack" style="display:grid;gap:10px">${S.flags.map(([a, b]) => `<section class="card"><h3>⚠ ${esc(a)}</h3><p>${esc(b)}</p></section>`).join('')}</div>
      <h2>${esc(S.h2)}</h2><section class="card"><ul class="plain">${S.do.map((x) => `<li>✓ ${esc(x)}</li>`).join('')}</ul></section>
      <p class="note">${esc(S.note)}</p><a class="btn xl" href="#/report">${esc(S.cta)} ${arrow()}</a>`;
  }

  // ---- Planned paid services (#/services): anonymous demand test. Nothing is sold yet; we only record kind + nationality + price tier.
  const SVCD = {
    ar: { nav: 'الخدمات القادمة', title: 'خدمات قادمة لمساعدتك', intro: 'نعمل على ثلاث خدمات اختيارية. لم نفعّلها بعد ولا نأخذ منك أي مال الآن. اختر ما يهمك وما تراه سعرًا عادلًا، فنبني ما يحتاجه الطلبة فعلًا. لا نطلب اسمك ولا بريدك.',
      nat: 'جنسيتي (اختياري)', go: 'أريد هذه الخدمة', done: 'شكرًا، سجّلنا اهتمامك دون أي بيانات شخصية.', price: 'ما السعر الذي تراه عادلًا؟',
      tiers: { free: 'لا أدفع', low: 'الأدنى', mid: 'الأوسط', high: 'الأعلى' },
      s: [
        { k: 'svc_report', h: 'التقرير الموسّع', d: 'يمتد من تقريرك المجاني: خطة زمنية بالأشهر، قائمة مستنداتك، ميزانية تقديرية، ومنح مناسبة لملفك، من مصادر رسمية فقط، ملف PDF تحفظه.', p: ['—', '3$', '5$', '8$'] },
        { k: 'svc_pack', h: 'حزمة ملف التقديم لدولة', d: 'قوالب جاهزة (سيرة ذاتية، خطاب دافع، طلب توصية) وجدول مواعيد وقائمة مستندات للدولة التي تختارها. تقدّم أنت بنفسك، ولا نَعِد بقبول.', p: ['—', '7$', '10$', '12$'] },
        { k: 'svc_check', h: 'مدقق عروض الوكالات', d: 'تلصق عرض وكالة أو إعلانها، فنُظهر لك علامات الخطر فيه، ونقارن أرقامه بالرسوم الرسمية الموثّقة عندنا، ونعطيك أسئلة تسألها لهم قبل أن تدفع. لا نتهم أي جهة.', p: ['—', '2$', '3$', '5$'] }],
      note: 'لا نضمن قبولًا ولا منحة، ولا نتقاضى مالًا من أي جامعة أو وكالة. الأسعار تقديرية وقد تتغير.' },
    en: { nav: 'Upcoming services', title: 'Upcoming services to help you', intro: 'We are working on three optional services. They are not live yet and we take no money now. Tell us which matters to you and what price feels fair so we build what students actually need. We do not ask for your name or email.',
      nat: 'My nationality (optional)', go: 'I want this service', done: 'Thank you, your interest was recorded with no personal data.', price: 'What price feels fair?',
      tiers: { free: 'I would not pay', low: 'Lowest', mid: 'Middle', high: 'Highest' },
      s: [
        { k: 'svc_report', h: 'Extended report', d: 'Builds on your free report: a month-by-month timeline, your document list, an estimated budget and scholarships that fit your profile, from official sources only, as a PDF you keep.', p: ['—', '$3', '$5', '$8'] },
        { k: 'svc_pack', h: 'Application pack for one country', d: 'Ready templates (CV, motivation letter, reference request), a deadline schedule and document list for the country you choose. You apply yourself; we promise no admission.', p: ['—', '$7', '$10', '$12'] },
        { k: 'svc_check', h: 'Agency offer checker', d: 'Paste an agency offer or ad and we show the red flags in it, compare its numbers with the official fees we have documented, and give you questions to ask before paying. We accuse no one.', p: ['—', '$2', '$3', '$5'] }],
      note: 'We guarantee no admission or scholarship and take no money from any university or agency. Prices are estimates and may change.' } };
  const SVCt = () => SVCD[lang] || SVCD.en;
  const servicesChip = () => `<a class="chip" href="#/services" style="margin-top:10px;display:inline-block">★ ${esc(SVCt().nav)}</a>`;
  function servicesPage() {
    const S = SVCt();
    const natOpt = meta.countries.map((c) => `<option value="${c.code}">${esc(c.name)}</option>`).join('');
    $('#app').innerHTML = `${backLink()}<h1>${esc(S.title)}</h1><p class="intro">${esc(S.intro)}</p>
      <label class="meta">${esc(S.nat)} <select id="sv-nat"><option value="">—</option>${natOpt}</select></label>
      <div style="display:grid;gap:12px;margin-top:12px">${S.s.map((x) => `<section class="card" data-svc="${x.k}"><h3>${esc(x.h)}</h3><p>${esc(x.d)}</p><p class="meta">${esc(S.price)}</p>
        <div class="lvls" role="group">${['free', 'low', 'mid', 'high'].map((tk, i) => `<button type="button" class="tg ${tk === 'mid' ? 'on' : ''}" data-tier="${tk}" aria-pressed="${tk === 'mid'}">${esc(S.tiers[tk])}${i ? ' · ' + esc(x.p[i]) : ''}</button>`).join('')}</div>
        <button class="btn" style="margin-top:10px" data-go>${esc(S.go)}</button> <small class="sv-out"></small></section>`).join('')}</div>
      <p class="note">${esc(S.note)}</p>`;
    document.querySelectorAll('[data-svc]').forEach((card) => {
      card.querySelectorAll('[data-tier]').forEach((b) => b.onclick = () => card.querySelectorAll('[data-tier]').forEach((o) => { const on = o === b; o.classList.toggle('on', on); o.setAttribute('aria-pressed', on); }));
      card.querySelector('[data-go]').onclick = async (e) => {
        const tier = card.querySelector('[data-tier].on')?.dataset.tier || 'mid';
        e.target.disabled = true; const ok = await signal(card.dataset.svc, $('#sv-nat').value, tier);
        card.querySelector('.sv-out').textContent = ok ? S.done : t().errLoad; if (!ok) e.target.disabled = false;
      };
    });
  }
  async function route() {
    window.scrollTo(0, 0);
    const [, kind, arg] = location.hash.split('/');
    try {
      if (!meta) meta = await api('/meta');
      if (kind === 'country' && arg) await country(arg);
      else if (kind === 'major' && arg) await major(arg);
      else if (kind === 'match') await matchPage(arg === 'run');
      else if (kind === 'report') await reportPage(arg === 'run');
      else if (kind === 'safety') safetyPage();
      else if (kind === 'services') servicesPage();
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
