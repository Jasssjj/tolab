// News, per-country forum (moderated by rules + reports) and the profile-based matcher.
module.exports = (app, ctx) => {
  const { db, L, nm, normNat, admin, CATEGORIES } = ctx;
  const { pick } = require('../lib/i18n');
  const hits = new Map();                                    // simple in-memory rate limiter
  const limited = (key, max, ms) => {
    const now = Date.now(); const a = (hits.get(key) || []).filter((t) => now - t < ms);
    if (a.length >= max) { hits.set(key, a); return true; }
    a.push(now); hits.set(key, a); return false;
  };
  const isUrl = (u) => /^https?:\/\//i.test(String(u || ''));

  // ---------- News
  // Severity is set only by a human reviewer (admin endpoint). 'urgent' lapses automatically at expires_at (or 45 days after publication)
  // and then counts as 'important'. Normal items never get a badge.
  const today = () => new Date().toISOString().slice(0, 10);
  const sevOf = (r) => {
    if (r.severity !== 'urgent') return r.severity || 'normal';
    const end = r.expires_at || new Date(Date.parse(r.published_at || today()) + 45 * 864e5).toISOString().slice(0, 10);
    return end >= today() ? 'urgent' : 'important';
  };
  const newsOut = (r, lang) => ({ id: r.id, country: r.country, kind: r.kind, severity: sevOf(r), effective_date: r.effective_date, title: pick(r.title, lang).text, summary: pick(r.summary, lang).text,
    translated: pick(r.title, lang).lang === lang, url: r.url, source_name: r.source_name, published_at: r.published_at, confidence: r.confidence });
  app.get('/api/news', (req, res) => {
    const lang = L(req), limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10)), offset = Math.max(0, parseInt(req.query.offset, 10) || 0);
    const where = ["status='published'"], p = [];
    const cs = String(req.query.countries || req.query.country || '').split(',').map((x) => x.trim().toUpperCase()).filter((x) => /^[A-Z]{2}$/.test(x)).slice(0, 20);
    if (cs.length) { where.push(`(country IN (${cs.map(() => '?').join(',')})${req.query.exact ? '' : ' OR country IS NULL'})`); p.push(...cs); }
    if (['decision', 'university'].includes(req.query.kind)) { where.push('kind=?'); p.push(req.query.kind); }
    let items = db.prepare(`SELECT * FROM news WHERE ${where.join(' AND ')} ORDER BY COALESCE(published_at,'') DESC, id DESC LIMIT 2000`).all(...p).map((r) => newsOut(r, lang));
    if (['urgent', 'important', 'normal'].includes(req.query.severity)) items = items.filter((n) => n.severity === req.query.severity);
    const rank = { urgent: 0, important: 1, normal: 2 };
    items.sort((a, b) => rank[a.severity] - rank[b.severity]);       // stable: newest first within a tier
    res.json({ items: items.slice(offset, offset + limit), total: items.length, offset });
  });
  app.get('/api/admin/news/pending', admin, (req, res) => res.json(db.prepare("SELECT * FROM news WHERE status='pending' ORDER BY id DESC LIMIT 100").all()));
  app.post('/api/admin/news', admin, (req, res) => {
    const b = req.body || {};
    if (!b.title || typeof b.title !== 'object' || !isUrl(b.url)) return res.status(400).json({ error: 'title_object_and_http_url_required' });
    const r = db.prepare('INSERT INTO news (country,kind,title,summary,url,source_name,published_at,status,severity,effective_date,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .run(/^[A-Za-z]{2}$/.test(b.country || '') ? b.country.toUpperCase() : null, b.kind === 'university' ? 'university' : 'decision',
        JSON.stringify(b.title), JSON.stringify(b.summary || {}), b.url, String(b.source_name || '').slice(0, 120), b.published_at || null, b.publish ? 'published' : 'pending',
        ['urgent', 'important'].includes(b.severity) ? b.severity : 'normal', b.effective_date || null, b.expires_at || null);
    res.json({ id: Number(r.lastInsertRowid) });
  });
  app.post('/api/admin/news/:id/:action', admin, (req, res) => {
    const st = { approve: 'published', reject: 'rejected' }[req.params.action];
    if (!st) return res.status(400).json({ error: 'bad_action' });
    db.prepare('UPDATE news SET status=? WHERE id=?').run(st, req.params.id); res.json({ ok: true });
  });

  // Future jobs and demand per major. US (BLS) projections only; majors not listed are "not documented yet".
  app.get('/api/careers', (req, res) => {
    const c = require('../lib/careers'); const m = String(req.query.major || '');
    if (!m) return res.json({ majors: Object.keys(c.careers) });
    const jobs = c.careers[m];
    res.json({ major: m, documented: !!jobs, region: c.region, period: c.period, source: c.source, baseline: c.baseline, jobs: jobs || [] });
  });

  // "My path" (مساري): up to three paths (major + country + level) side by side.
  // Nothing is ranked and no winner is named: each topic shows the published fact with its source, or "not documented yet".
  app.get('/api/paths', (req, res) => {
    const careers = require('../lib/careers'), certs = require('../lib/certs'), classif = require('../lib/classif');
    const lang = L(req), nat = normNat(req.query.nat);
    const raw = [].concat(req.query.p || []).slice(0, 3);
    const TOPICS = ['admission', 'tuition', 'housing', 'residency', 'work', 'scholarships', 'life'];
    const paths = raw.map((x) => {
      const [major, country, level] = String(x).split('.');
      const m = db.prepare('SELECT slug,name FROM majors WHERE slug=?').get(major);
      const c = db.prepare('SELECT code,name FROM countries WHERE code=?').get(String(country || '').toUpperCase());
      if (!m || !c) return { error: 'bad_path', input: String(x).slice(0, 60) };
      const lv = ['bachelor', 'master', 'doctorate'].includes(level) ? level : null;
      const cm = db.prepare('SELECT languages,levels FROM country_majors WHERE country=? AND major=?').get(c.code, m.slug);
      const rows = db.prepare("SELECT * FROM facts WHERE country=? AND status='published'").all(c.code)
        .filter((f) => !f.major || f.major === m.slug)
        .filter((f) => !f.nationality || (nat && f.nationality.split(',').map((v) => v.trim().toUpperCase()).includes(nat)));
      const topics = TOPICS.map((k) => {
        const f = rows.filter((r) => r.category === k).sort((a, b) => (b.major === m.slug) - (a.major === m.slug))[0];
        if (!f) return { topic: k, documented: false };
        const src = db.prepare('SELECT name,url FROM sources WHERE id=?').get(f.source_id);
        return { topic: k, documented: true, text: pick(f.text, lang).text, confidence: f.confidence, source_name: src?.name || null, source_url: f.source_url || src?.url || null };
      });
      const jobs = careers.careers[m.slug];
      return {
        major: m.slug, major_name: nm(m.name, lang), country: c.code, country_name: nm(c.name, lang), level: lv,
        offered: cm ? { languages: cm.languages.split(','), levels: cm.levels.split(','), level_ok: lv ? cm.levels.split(',').includes(lv) : null } : null,
        topics, documented_topics: topics.filter((t) => t.documented).length, total_topics: topics.length,
        demand: jobs ? { region: careers.region, period: careers.period, title: jobs[0].title, growth: jobs[0].growth, url: jobs[0].url, more: jobs.length - 1 } : null,
        certifications: (certs.certs[m.slug] || []).map((c) => c.name), isced: classif.classif[m.slug]?.isced?.code || null,
      };
    });
    res.json({ paths });
  });

  // "Discover": interest questionnaire. Questions in the user's language; scoring is stateless and nothing is stored or logged.
  app.get('/api/discover', (req, res) => {
    const d = require('../lib/discover'); const lang = L(req);
    res.json({ questions: d.Q[lang] || d.Q.en, per_type: 3, scale: [0, 1, 2] });
  });
  app.get('/api/discover/result', (req, res) => {
    const d = require('../lib/discover'), careers = require('../lib/careers');
    const r = d.score(req.query.a);
    if (!r) return res.status(400).json({ error: 'answers must be 18 digits, each 0, 1 or 2' });
    const lang = L(req);
    const rows = Object.fromEntries(db.prepare('SELECT slug,name FROM majors').all().map((m) => [m.slug, nm(m.name, lang)]));
    res.json({ ...r, majors: r.majors.filter((m) => rows[m.slug]).map((m) => ({ ...m, name: rows[m.slug], has_demand: !!careers.careers[m.slug] })) });
  });

  // Step 2: international classification of each major (ISCED-F 2013 field + ISCO-08 occupation groups; ESCO is keyed on ISCO-08).
  app.get('/api/classification', (req, res) => {
    const c = require('../lib/classif'); const m = String(req.query.major || '');
    if (!m) return res.json({ majors: Object.keys(c.classif) });
    const e = c.classif[m];
    res.json({ major: m, documented: !!e, sources: c.sources, ...(e || {}) });
  });

  // Professional licences and certifications per major (awarding bodies' own pages). Unlisted majors are "not documented yet".
  app.get('/api/certifications', (req, res) => {
    const c = require('../lib/certs'); const m = String(req.query.major || '');
    if (!m) return res.json({ majors: Object.keys(c.certs) });
    const items = c.certs[m];
    res.json({ major: m, documented: !!items, region: c.region, items: items || [] });
  });

  // Regulated professions (medicine, ...): which authority licenses it in a country, sourced steps. Unlisted pairs are "not documented".
  app.get('/api/professions', (req, res) => {
    const { professions, labels } = require('../lib/professions');
    const prof = String(req.query.profession || ''), c = String(req.query.country || '').toUpperCase();
    if (!prof) return res.json({ professions: Object.keys(professions).map((k) => ({ id: k, label: labels[k], countries: Object.keys(professions[k]) })) });
    const entry = professions[prof] && professions[prof][c];
    res.json({ profession: prof, country: c, documented: !!entry, ...(entry || {}) });
  });

  // Countries that have published degree-recognition facts (the recognition page lists only what is documented).
  app.get('/api/recognition/countries', (req, res) => res.json({ countries: db.prepare("SELECT DISTINCT country code FROM facts WHERE category='recognition' AND status='published'").all().map((r) => r.code) }));

  // ---------- Forum (one per country). No accounts: nickname only. Links, e-mails and phone numbers are rejected.
  const ar2en = (s) => s.replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6F0);
  const bad = (s) => {
    const t = ar2en(s);
    return /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|info|io|me|ly|co|ru|cn|ir|tk|xyz)\b)/i.test(t) || /\S+@\S+\.\S+/.test(t) || /(?:\d[\s\-.()]*){8,}/.test(t)
      || /(واتس|whats\s*app|telegram|تيليجرام|تلغرام)/i.test(t);
  };
  const clean = (s, max) => String(s || '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  const countryExists = (c) => !!db.prepare('SELECT 1 FROM countries WHERE code=?').get(c);
  app.get('/api/countries/:code/forum', (req, res) => {
    const code = req.params.code.toUpperCase();
    if (!countryExists(code)) return res.status(404).json({ error: 'country_not_found' });
    const offset = Math.max(0, parseInt(req.query.offset, 10) || 0);
    const total = db.prepare("SELECT COUNT(*) n FROM forum_posts WHERE country=? AND parent_id IS NULL AND status='published'").get(code).n;
    const threads = db.prepare("SELECT id,nickname,body,created_at FROM forum_posts WHERE country=? AND parent_id IS NULL AND status='published' ORDER BY id DESC LIMIT 20 OFFSET ?").all(code, offset);
    const ids = threads.map((t) => t.id);
    const replies = ids.length ? db.prepare(`SELECT id,parent_id,nickname,body,created_at FROM forum_posts WHERE status='published' AND parent_id IN (${ids.map(() => '?').join(',')}) ORDER BY id`).all(...ids) : [];
    res.json({ total, threads: threads.map((t) => ({ ...t, replies: replies.filter((r) => r.parent_id === t.id) })) });
  });
  // Anonymous demand signals. Stores only kind + country + topic (no IP, no contact). Rate-limited per IP in memory.
  app.post('/api/interest', (req, res) => {
    const b = req.body || {}, kind = String(b.kind || ''), country = b.country ? String(b.country).toUpperCase() : null, topic = b.topic ? String(b.topic) : null;
    const SVC = ['svc_report', 'svc_pack', 'svc_check'], TIERS = ['free', 'low', 'mid', 'high'];   // demand test for planned paid services: price tier the visitor finds fair
    if (!['apply', 'notify', ...SVC].includes(kind)) return res.status(400).json({ error: 'bad_kind' });
    if (country !== null && (!/^[A-Z]{2}$/.test(country) || !countryExists(country))) return res.status(400).json({ error: 'bad_country' });
    if (topic !== null && !(SVC.includes(kind) ? TIERS : CATEGORIES).includes(topic)) return res.status(400).json({ error: 'bad_topic' });
    if (limited(`int:${req.ip}`, 12, 10 * 60 * 1000)) return res.status(429).json({ error: 'slow_down' });
    db.prepare('INSERT INTO interest (kind,country,topic) VALUES (?,?,?)').run(kind, country, topic);
    res.json({ ok: true });
  });
  app.get('/api/admin/interest', admin, (req, res) => {
    res.json({ items: db.prepare('SELECT kind,country,topic,COUNT(*) n FROM interest GROUP BY kind,country,topic ORDER BY n DESC LIMIT 200').all() });
  });
  app.post('/api/countries/:code/forum', (req, res) => {
    const code = req.params.code.toUpperCase(), b = req.body || {};
    if (!countryExists(code)) return res.status(404).json({ error: 'country_not_found' });
    if (b.website) return res.status(400).json({ error: 'rejected' });                 // honeypot field must stay empty
    const nickname = clean(b.nickname, 30), body = clean(b.body, 1000);
    if (nickname.length < 2 || body.length < 5) return res.status(400).json({ error: 'too_short' });
    if (bad(nickname) || bad(body)) return res.status(400).json({ error: 'no_links_or_contacts' });
    if (limited(`post:${req.ip}`, 5, 10 * 60 * 1000)) return res.status(429).json({ error: 'slow_down' });
    let parent = null;
    if (b.parent_id != null) {
      parent = db.prepare("SELECT id FROM forum_posts WHERE id=? AND country=? AND parent_id IS NULL AND status='published'").get(b.parent_id, code);
      if (!parent) return res.status(400).json({ error: 'bad_parent' });
    }
    const r = db.prepare('INSERT INTO forum_posts (country,parent_id,nickname,body) VALUES (?,?,?,?)').run(code, parent ? parent.id : null, nickname, body);
    res.json({ id: Number(r.lastInsertRowid) });
  });
  app.post('/api/forum/:id/report', (req, res) => {
    if (limited(`rep:${req.ip}:${req.params.id}`, 1, 24 * 3600 * 1000)) return res.json({ ok: true });
    db.prepare("UPDATE forum_posts SET reports=reports+1, status=CASE WHEN reports+1>=3 AND status='published' THEN 'hidden' ELSE status END WHERE id=?").run(req.params.id);
    res.json({ ok: true });
  });
  app.get('/api/admin/forum/reported', admin, (req, res) => res.json(db.prepare("SELECT * FROM forum_posts WHERE reports>0 OR status='hidden' ORDER BY reports DESC, id DESC LIMIT 100").all()));
  app.post('/api/admin/forum/:id/:action', admin, (req, res) => {
    const a = req.params.action, id = req.params.id;
    if (a === 'hide') db.prepare("UPDATE forum_posts SET status='hidden' WHERE id=?").run(id);
    else if (a === 'restore') db.prepare("UPDATE forum_posts SET status='published', reports=0 WHERE id=?").run(id);
    else if (a === 'delete') db.prepare('DELETE FROM forum_posts WHERE id=? OR parent_id=?').run(id, id);
    else return res.status(400).json({ error: 'bad_action' });
    res.json({ ok: true });
  });

  // ---------- Matcher: suggests majors from interests, then ranks countries ONLY on documented data.
  const INTEREST_MAJORS = {
    health: ['medicine', 'dentistry', 'pharmacy', 'nursing', 'public-health', 'veterinary'],
    tech: ['computer-science', 'data-science', 'electrical-engineering'],
    engineering: ['engineering', 'civil-engineering', 'mechanical-engineering', 'electrical-engineering', 'architecture', 'aviation'],
    business: ['business', 'accounting-finance', 'economics', 'tourism-hospitality'],
    law_security: ['law', 'security-studies', 'political-science', 'international-relations'],
    education: ['education', 'psychology', 'languages'],
    science: ['mathematics', 'physics', 'chemistry', 'biology', 'environmental-science', 'agriculture'],
    arts: ['design', 'fine-arts', 'music', 'architecture', 'journalism-media'],
    social: ['sociology', 'psychology', 'journalism-media', 'history', 'philosophy'],
  };
  ctx.INTEREST_MAJORS = INTEREST_MAJORS;
  const TIERS = ['free', 'low', 'mid', 'high'];
  const list = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
  app.get('/api/match', (req, res) => {
    const lang = L(req), nat = normNat(req.query.nat);
    const interests = list(req.query.interests).filter((k) => INTEREST_MAJORS[k]);
    const level = ['bachelor', 'master', 'doctorate'].includes(req.query.level) ? req.query.level : null;
    const where = ['home', 'abroad'].includes(req.query.where) ? req.query.where : 'any';   // study in my own country / abroad / either
    const home = normNat(req.query.home || req.query.nat);
    const budget = TIERS.indexOf(req.query.budget);
    const studyLangs = list(req.query.langs).map((x) => x.toLowerCase().slice(0, 2));
    const goals = list(req.query.goals);
    const wanted = req.query.major && db.prepare('SELECT slug FROM majors WHERE slug=?').get(req.query.major)?.slug;
    if (!interests.length && !wanted) return res.json({ needs: 'interests', majors: [], countries: [] });

    const majorRows = Object.fromEntries(db.prepare('SELECT slug,name FROM majors').all().map((m) => [m.slug, m]));
    const docCount = (slug) => db.prepare('SELECT COUNT(*) n FROM country_majors WHERE major=?').get(slug).n;
    const score = {};
    for (const k of interests) for (const s of INTEREST_MAJORS[k]) { (score[s] ||= { slug: s, hits: [] }).hits.push(k); }
    const majors = Object.values(score).filter((m) => majorRows[m.slug])
      .map((m) => ({ slug: m.slug, name: nm(majorRows[m.slug].name, lang), because: m.hits, documented_in: docCount(m.slug) }))
      .sort((a, b) => b.because.length - a.because.length || b.documented_in - a.documented_in).slice(0, 6);
    const targets = wanted ? [wanted] : majors.slice(0, 3).map((m) => m.slug);

    const assessed = db.prepare("SELECT DISTINCT country code FROM facts WHERE status='published'").all().map((r) => r.code);
    const total = db.prepare('SELECT COUNT(*) n FROM countries').get().n;
    if (where === 'home' && !home) return res.json({ needs: 'home', majors, targets: [], countries: [], assessed: assessed.length, not_assessed: total - assessed.length, notes: [] });
    // Candidate countries: abroad = documented countries except my own; home = my own country only (even if little is documented);
    // either = documented countries plus my own country, which is always shown so it is never silently missing.
    let candidates = assessed.slice();
    if (where === 'abroad' && home) candidates = candidates.filter((c) => c !== home);
    else if (where === 'home') candidates = [home];
    else if (where === 'any' && home && !candidates.includes(home)) candidates.push(home);
    const countries = candidates.map((code) => {
      const c = db.prepare('SELECT code,name FROM countries WHERE code=?').get(code); if (!c) return null;
      let s = 0; const reasons = [], gaps = [];
      const cms = targets.length ? db.prepare(`SELECT * FROM country_majors WHERE country=? AND major IN (${targets.map(() => '?').join(',')})`).all(code, ...targets) : [];
      if (cms.length) {
        s += 3; reasons.push({ k: 'major', majors: cms.map((m) => nm(majorRows[m.major].name, lang)), langs: [...new Set(cms.flatMap((m) => m.languages.split(',')))] });
        if (level) { if (cms.some((m) => m.levels.split(',').includes(level))) { s += 1; reasons.push({ k: 'level' }); } else { s -= 1; gaps.push('level'); } }
        if (studyLangs.length) {
          if (cms.some((m) => m.languages.split(',').some((l) => studyLangs.includes(l)))) { s += 2; reasons.push({ k: 'lang' }); }
          else { s -= 2; gaps.push('lang_mismatch'); }
        }
      } else gaps.push('major');
      const cost = db.prepare('SELECT * FROM country_costs WHERE country=?').get(code);
      if (budget >= 0) {
        if (!cost) gaps.push('budget');
        else if (TIERS.indexOf(cost.tier) <= budget) { s += 2; reasons.push({ k: 'budget_ok', tier: cost.tier }); }
        else { s -= 3; gaps.push('over_budget'); }
      }
      const has = (cat) => db.prepare("SELECT COUNT(*) n FROM facts WHERE country=? AND status='published' AND category=?").get(code, cat).n > 0;
      for (const g of goals) {
        const cat = { work: 'work', scholarship: 'scholarships', residency: 'residency' }[g];
        if (!cat) continue;
        if (has(cat)) { s += 1; reasons.push({ k: 'goal_' + g }); } else gaps.push('goal_' + g);
      }
      if (nat) {
        const n = db.prepare("SELECT COUNT(*) n FROM facts WHERE country=? AND status='published' AND nationality LIKE ?").get(code, `%${nat}%`).n;
        if (n) reasons.push({ k: 'nat_rules', count: n });
      }
      return { code, name: nm(c.name, lang), score: s, reasons, gaps, tier: cost?.tier || null, is_home: code === home, documented: assessed.includes(code) };
    }).filter(Boolean).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, lang));
    let top = countries.slice(0, 8);
    const mine = countries.find((c) => c.is_home);
    if (mine && !top.includes(mine)) top = [...top.slice(0, 7), mine];
    res.json({ majors, targets: targets.map((s) => ({ slug: s, name: nm(majorRows[s].name, lang) })), countries: top, assessed: assessed.length, not_assessed: total - assessed.length, where, home, notes: level === 'doctorate' ? ['doctorate'] : [] });
  });
};
