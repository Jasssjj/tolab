const express = require('express');
const path = require('path');
const { db } = require('./db');
const { LANGS, RTL, pick, normLang, parse } = require('./lib/i18n');
const { understand } = require('./lib/advisor');
const { AGENTS, agentFor, POLICY } = require('./lib/agents');

const CATEGORIES = ['admission', 'tuition', 'housing', 'residency', 'work', 'scholarships', 'life', 'doctorate', 'recognition'];
const app = express();
app.set('trust proxy', true);
// ---- Anonymous traffic counter: daily totals only. No cookies, no IPs, no user agents are stored.
// "Visitors" is approximated with a salted in-memory hash that is never written to disk and resets daily/on restart.
db.exec('CREATE TABLE IF NOT EXISTS stats (day TEXT, kind TEXT, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, kind))');
const bump = db.prepare('INSERT INTO stats (day, kind, n) VALUES (?, ?, 1) ON CONFLICT(day, kind) DO UPDATE SET n = n + 1');
const seen = { day: '', salt: '', set: new Set() };
function count(kind, req) {
  try {
    const ua = String(req.headers['user-agent'] || '');
    if (req.method !== 'GET' || !ua || /render|bot|crawl|spider|monitor|uptime|health|curl|wget|python|node-fetch|headless/i.test(ua)) return;   // health checks and crawlers are not visitors
    const day = new Date().toISOString().slice(0, 10);
    if (seen.day !== day) { seen.day = day; seen.salt = require('crypto').randomBytes(8).toString('hex'); seen.set = new Set(); }
    bump.run(day, kind);
    if (kind === 'view') {
      const h = require('crypto').createHash('sha256').update(seen.salt + (req.ip || '') + (req.headers['user-agent'] || '')).digest('hex');
      if (!seen.set.has(h)) { seen.set.add(h); bump.run(day, 'visitor'); }
    }
  } catch {}
}
app.use(express.json());
app.get('/', (req, res) => { count('view', req); res.sendFile(path.join(__dirname, 'public', 'index.html')); });   // the new home page is the landing page
app.get('/app', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
// Self-hosted fonts (no third-party font CDN: avoids sending visitors' IPs to Google). Installed via npm (@fontsource).
for (const [url, pkg] of [['/fonts/inter', '@fontsource-variable/inter'], ['/fonts/plex-ar', '@fontsource/ibm-plex-sans-arabic']]) {
  app.use(url, express.static(path.join(__dirname, 'node_modules', pkg), { maxAge: '30d', index: false }));
}
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

const L = (req) => normLang(req.query.lang || req.headers['accept-language']);
const nm = (v, lang) => pick(v, lang).text;

function sourceOut(s) {
  return s ? { id: s.id, name: s.name, url: s.url, type: s.type, trust: s.trust } : null;
}

const natList = (f) => (f.nationality ? f.nationality.split(',').filter(Boolean) : []);
const normNat = (v) => (/^[A-Za-z]{2}$/.test(String(v || '')) ? String(v).toUpperCase() : null);

function factOut(f, lang, sources, nat) {
  const t = pick(f.text, lang);
  const nats = natList(f);
  return {
    nationalities: nats, for_you: !!(nat && nats.includes(nat)),
    id: f.id, category: f.category, text: t.text, text_lang: t.lang, translated: t.lang === lang,
    confidence: f.confidence, origin: f.origin, verified_at: f.verified_at,
    source: sourceOut(sources[f.source_id]), source_url: f.source_url || sources[f.source_id]?.url || null,
  };
}

// Launch targets for the Arabic edition (priority waves; order = documentation priority).
const TARGETS = { 1: ['TR', 'GB', 'DE', 'CA', 'MY', 'EG', 'JO', 'AU'], 2: ['US', 'FR', 'ES', 'CN', 'IN', 'CY'], 3: ['MA', 'LB', 'GE', 'RU', 'GR', 'PL'] };
const WAVE = Object.fromEntries(Object.entries(TARGETS).flatMap(([w, l]) => l.map((c, i) => [c, { wave: +w, order: i }])));
// Coverage level: verified (>=8 of 9 categories confirmed by an editor) > basic (some published facts) > listed (name + universities only).
function coverage(c) {
  if (c.verified_cats >= 8) return 'verified';
  return c.facts_count > 0 ? 'basic' : 'listed';
}
const UNI_PAGE = 30;
const uniMajors = db.prepare('SELECT major FROM university_majors WHERE university=?');
const uniRanks = db.prepare('SELECT system,subject,rank_text,year,source_url FROM university_rankings WHERE country=? AND uni_name=? ORDER BY year DESC');
function uniOut(u) { return { id: u.id, name: u.name, url: u.url, majors: uniMajors.all(u.id).map((r) => r.major), rankings: uniRanks.all(u.country, u.name) }; }
const RANKED_FIRST = "(SELECT COUNT(*) FROM university_rankings r WHERE r.country=u.country AND r.uni_name=u.name) DESC,";

const allSources = () => Object.fromEntries(db.prepare('SELECT * FROM sources').all().map((s) => [s.id, s]));

// Bootstrap: everything the UI needs to render both browsing paths.
app.get('/api/meta', (req, res) => {
  const lang = L(req);
  const countries = db.prepare(`
    SELECT c.*,
      (SELECT COUNT(*) FROM country_majors cm WHERE cm.country=c.code) majors_count,
      (SELECT COUNT(*) FROM facts f WHERE f.country=c.code AND f.status='published') facts_count,
      (SELECT COUNT(DISTINCT f.category) FROM facts f WHERE f.country=c.code AND f.status='published' AND f.confidence='verified') verified_cats,
      (SELECT COUNT(*) FROM universities u WHERE u.country=c.code) universities_count,
      (SELECT COUNT(DISTINCT f.category) FROM facts f WHERE f.country=c.code AND f.status='published') cats_count
    FROM countries c`).all()
    .map((c) => ({ code: c.code, name: nm(c.name, lang), region: c.region, currency: c.currency, majors_count: c.majors_count,
      facts_count: c.facts_count, universities_count: c.universities_count, coverage: coverage(c), cats_count: c.cats_count, wave: WAVE[c.code]?.wave || 0 }))
    .filter((c) => c.coverage !== 'listed' || c.universities_count > 0)   // hide empty territories
    .sort((a, b) => a.name.localeCompare(b.name, lang));
  const majors = db.prepare(`
    SELECT m.*, (SELECT COUNT(*) FROM country_majors cm WHERE cm.major=m.slug) countries_count FROM majors m`).all()
    .map((m) => ({ slug: m.slug, name: nm(m.name, lang), field: m.field, countries_count: m.countries_count }))
    .sort((a, b) => a.name.localeCompare(b.name, lang));
  res.json({ languages: LANGS, rtl: [...RTL], categories: CATEGORIES, countries, majors });
});

// Path 1: by country (optional ?nat=EG personalises nationality-specific rules)
function countryPayload(code, lang, nat) {
  const c = db.prepare('SELECT * FROM countries WHERE code=?').get(code.toUpperCase());
  if (!c) return null;
  const sources = allSources();
  const facts = db.prepare("SELECT * FROM facts WHERE country=? AND status='published' ORDER BY (nationality IS NULL), id").all(c.code)
    .filter((f) => !f.nationality || !nat || natList(f).includes(nat))      // hide rules that apply only to other nationalities
    .map((f) => factOut(f, lang, sources, nat));
  const byCat = Object.fromEntries(CATEGORIES.map((k) => [k, facts.filter((f) => f.category === k)]));
  const majors = db.prepare(`SELECT m.slug, m.name, cm.languages FROM country_majors cm JOIN majors m ON m.slug=cm.major WHERE cm.country=?`).all(c.code)
    .map((m) => ({ slug: m.slug, name: nm(m.name, lang), languages: m.languages.split(',') }));
  const uniTotal = db.prepare('SELECT COUNT(*) c FROM universities WHERE country=?').get(c.code).c;
  const universities = db.prepare(`SELECT u.* FROM universities u WHERE u.country=?
    ORDER BY ${RANKED_FIRST} (SELECT COUNT(*) FROM university_majors um WHERE um.university=u.id) DESC, u.name LIMIT ?`).all(c.code, UNI_PAGE).map(uniOut);
  const stats = db.prepare(`SELECT COUNT(*) facts_count,
    (SELECT COUNT(DISTINCT category) FROM facts WHERE country=? AND status='published' AND confidence='verified') verified_cats
    FROM facts WHERE country=? AND status='published'`).get(c.code, c.code);
  const srcIds = new Set(facts.map((f) => f.source?.id).filter(Boolean));
  for (const src of Object.values(sources)) if (src.country === c.code) srcIds.add(src.id);
  return {
    code: c.code, name: nm(c.name, lang), region: c.region, currency: c.currency,
    coverage: coverage(stats), facts: byCat, majors, universities, universities_total: uniTotal,
    sources: [...srcIds].map((id) => sourceOut(sources[id])),
  };
}
app.get('/api/countries/:code', (req, res) => {
  const out = countryPayload(req.params.code, L(req), normNat(req.query.nat));
  if (!out) return res.status(404).json({ error: 'country_not_found' });
  res.json(out);
});

// ---- Comparison pages: country vs country, major vs major, test vs test
app.get('/api/compare/countries', (req, res) => {
  const lang = L(req), nat = normNat(req.query.nat);
  const [a, b] = [req.query.a, req.query.b].map((c) => c && countryPayload(String(c), lang, nat));
  if (!a || !b) return res.status(404).json({ error: 'country_not_found' });
  res.json({ a, b, categories: CATEGORIES });
});

function majorPayload(slug, lang) {
  const m = db.prepare('SELECT * FROM majors WHERE slug=?').get(slug);
  if (!m) return null;
  const countries = db.prepare('SELECT c.code, c.name, cm.languages FROM country_majors cm JOIN countries c ON c.code=cm.country WHERE cm.major=?').all(m.slug)
    .map((c) => ({ code: c.code, name: nm(c.name, lang), languages: c.languages.split(',') }));
  const universities = db.prepare('SELECT COUNT(*) c FROM university_majors WHERE major=?').get(m.slug).c;
  return { slug: m.slug, name: nm(m.name, lang), field: m.field, countries, universities };
}
app.get('/api/compare/majors', (req, res) => {
  const lang = L(req);
  const [a, b] = [req.query.a, req.query.b].map((x) => x && majorPayload(String(x), lang));
  if (!a || !b) return res.status(404).json({ error: 'major_not_found' });
  const inB = new Set(b.countries.map((c) => c.code));
  res.json({ a, b, shared: a.countries.filter((c) => inB.has(c.code)).map((c) => c.code) });
});

const testOut = (t, lang) => ({ slug: t.slug, name: t.name, language: t.language, url: t.url, purpose: nm(t.purpose, lang), accepted: nm(t.accepted, lang), confidence: t.confidence });
app.get('/api/tests', (req, res) => {
  const lang = L(req);
  res.json(db.prepare('SELECT * FROM language_tests ORDER BY language, name').all().map((t) => testOut(t, lang)));
});
app.get('/api/compare/tests', (req, res) => {
  const lang = L(req);
  const g = db.prepare('SELECT * FROM language_tests WHERE slug=?');
  const a = g.get(String(req.query.a)), b = g.get(String(req.query.b));
  if (!a || !b) return res.status(404).json({ error: 'test_not_found' });
  res.json({ a: testOut(a, lang), b: testOut(b, lang) });
});

// ---- "For you": countries offering a major, filtered by the student's level and language ability.
// Only matches what the database says; it never guesses admission chances.
app.get('/api/recommend', (req, res) => {
  const lang = L(req), nat = normNat(req.query.nat);
  const major = String(req.query.major || '');
  const level = ['bachelor', 'master'].includes(req.query.level) ? req.query.level : null;
  const englishOnly = req.query.lang_ability === 'en';
  if (!db.prepare('SELECT 1 FROM majors WHERE slug=?').get(major)) return res.status(400).json({ error: 'major_required' });
  const rows = db.prepare(`SELECT c.code, c.name, cm.languages, cm.levels,
      (SELECT COUNT(*) FROM facts f WHERE f.country=c.code AND f.status='published') facts_count,
      (SELECT COUNT(DISTINCT f.category) FROM facts f WHERE f.country=c.code AND f.status='published' AND f.confidence='verified') verified_cats,
      (SELECT COUNT(*) FROM facts f WHERE f.country=c.code AND f.status='published' AND f.nationality IS NOT NULL AND (',' || f.nationality || ',') LIKE ?) nat_rules
    FROM country_majors cm JOIN countries c ON c.code=cm.country WHERE cm.major=?`).all(`%,${nat || '--'},%`, major);
  const out = rows
    .filter((r) => !level || r.levels.split(',').includes(level))
    .filter((r) => !englishOnly || r.languages.split(',').includes('en'))
    .map((r) => ({ code: r.code, name: nm(r.name, lang), languages: r.languages.split(','), coverage: coverage(r), nat_rules: r.nat_rules }))
    .sort((a, b) => ({ verified: 0, basic: 1, listed: 2 }[a.coverage] - { verified: 0, basic: 1, listed: 2 }[b.coverage]) || a.name.localeCompare(b.name, lang));
  res.json({ major, level, english_only: englishOnly, countries: out });
});

// Paged / searchable university list for one country (some countries have thousands).
app.get('/api/countries/:code/universities', (req, res) => {
  const code = req.params.code.toUpperCase();
  const q = String(req.query.q || '').trim().replace(/[%_]/g, '');
  const offset = Math.max(0, parseInt(req.query.offset, 10) || 0);
  const like = `%${q}%`;
  const total = db.prepare('SELECT COUNT(*) c FROM universities WHERE country=? AND name LIKE ?').get(code, like).c;
  const items = db.prepare(`SELECT u.* FROM universities u WHERE u.country=? AND u.name LIKE ?
    ORDER BY ${RANKED_FIRST} (SELECT COUNT(*) FROM university_majors um WHERE um.university=u.id) DESC, u.name LIMIT ? OFFSET ?`).all(code, like, UNI_PAGE, offset).map(uniOut);
  res.json({ total, offset, items });
});

// Path 2: by major
app.get('/api/majors/:slug', (req, res) => {
  const lang = L(req);
  const m = db.prepare('SELECT * FROM majors WHERE slug=?').get(req.params.slug);
  if (!m) return res.status(404).json({ error: 'major_not_found' });
  const countries = db.prepare(`
    SELECT c.code, c.name, cm.languages FROM country_majors cm JOIN countries c ON c.code=cm.country WHERE cm.major=?`).all(m.slug)
    .map((c) => ({
      code: c.code, name: nm(c.name, lang), languages: c.languages.split(','),
      tuition: db.prepare("SELECT text FROM facts WHERE country=? AND category='tuition' AND status='published' LIMIT 1").get(c.code)
        ? pick(db.prepare("SELECT text FROM facts WHERE country=? AND category='tuition' AND status='published' LIMIT 1").get(c.code).text, lang).text : null,
    }));
  const universities = db.prepare(`
    SELECT u.id,u.name,u.url,u.country FROM university_majors um JOIN universities u ON u.id=um.university WHERE um.major=?`).all(m.slug);
  res.json({ slug: m.slug, name: nm(m.name, lang), field: m.field, countries, universities });
});

app.get('/api/search', (req, res) => {
  const lang = L(req);
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ countries: [], majors: [], universities: [] });
  const like = `%${q.replace(/[%_]/g, '')}%`;
  res.json({
    countries: db.prepare('SELECT code,name FROM countries WHERE name LIKE ? OR code LIKE ?').all(like, like).map((c) => ({ code: c.code, name: nm(c.name, lang) })),
    majors: db.prepare('SELECT slug,name FROM majors WHERE name LIKE ? OR slug LIKE ?').all(like, like).map((m) => ({ slug: m.slug, name: nm(m.name, lang) })),
    universities: db.prepare('SELECT id,name,url,country FROM universities WHERE name LIKE ? LIMIT 20').all(like),
  });
});

// ---- Advisor: answers only from published facts; says "unknown" when nothing is documented.
function advise(question, lang, nat) {
  const u = understand(question, db);
  const logQ = (answered) => db.prepare('INSERT INTO inquiries (agent,country,question,answered) VALUES (?,?,?,?)').run(u.countries[0] ? agentFor(u.countries[0]).id : null, u.countries[0] || null, question, answered ? 1 : 0);
  if (!u.countries.length) {
    logQ(false);
    return ({ understood: u, answers: [], unknown: [], needs: 'country',
      suggest: db.prepare("SELECT DISTINCT country code FROM facts WHERE status='published'").all().map((r) => r.code) });
  }
  const sources = allSources();
  const cats = u.categories.length ? u.categories : CATEGORIES;
  const answers = [], unknown = [];
  for (const code of u.countries.slice(0, 3)) {
    const c = db.prepare('SELECT code,name FROM countries WHERE code=?').get(code);
    const rows = db.prepare("SELECT * FROM facts WHERE country=? AND status='published'").all(code)
      .filter((f) => cats.includes(f.category))
      .filter((f) => !f.nationality || !nat || natList(f).includes(nat))
      .filter((f) => !f.major || u.majors.includes(f.major));   // major-specific facts only when that major is asked about
    const ordered = rows.sort((a, b) => (u.majors.includes(b.major) ? 1 : 0) - (u.majors.includes(a.major) ? 1 : 0));
    if (!ordered.length) { unknown.push({ code, name: nm(c.name, lang), categories: u.categories }); continue; }
    answers.push({ code, name: nm(c.name, lang), facts: ordered.slice(0, 8).map((f) => factOut(f, lang, sources, nat)) });
  }
  logQ(answers.length > 0);
  return { understood: u, agent: agentFor(u.countries[0]).id, answers, unknown };
}
app.get('/api/advisor', (req, res) => { count('advisor', req); res.json(advise(String(req.query.q || '').slice(0, 300), L(req), normNat(req.query.nat))); });


// Chat: the advisor's country answers plus tool answers about a major (demand, certifications, classification).
// Rule-based planner today; the same tools (lib/tools.js) are what a language model would call later. Nothing is generated: no data => "not documented yet".
const tools = require('./lib/tools');
app.get('/api/chat', (req, res) => {
  const lang = L(req), nat = normNat(req.query.nat), q = String(req.query.q || '').slice(0, 300);
  const adv = advise(q, lang, nat), u = adv.understood, blocks = [], used = [];
  const tool = (name, major) => { used.push(name + ':' + major); return tools.execute(name, { major }); };
  const mname = (slug) => { const r = db.prepare('SELECT name FROM majors WHERE slug=?').get(slug); return r ? nm(r.name, lang) : slug; };
  if (u.majors.length) for (const m of u.majors.slice(0, 2)) {
    const want = u.intents.length ? u.intents : [];
    if (want.includes('demand')) blocks.push({ type: 'demand', major: m, name: mname(m), ...tool('get_major_demand', m) });
    if (want.includes('certs')) blocks.push({ type: 'certs', major: m, name: mname(m), ...tool('get_certifications', m) });
    if (want.includes('classif')) blocks.push({ type: 'classif', major: m, name: mname(m), ...tool('get_classification', m) });
  }
  const answered = adv.answers.length > 0 || blocks.some((b) => b.documented);
  res.json({ ...adv, blocks, tools_used: used, answered });
});

const routeCtx = { db, L, nm, normNat, admin: (q, r, n) => admin(q, r, n), CATEGORIES };
require('./routes/extra')(app, routeCtx);
require('./routes/report')(app, routeCtx);

// ---- Admin review queue for auto-collected facts (disabled unless ADMIN_TOKEN is set)
function admin(req, res, next) {
  const tok = process.env.ADMIN_TOKEN;
  if (!tok || req.headers['x-admin-token'] !== tok) return res.status(403).json({ error: 'forbidden' });
  next();
}
app.get('/api/admin/agents', admin, (req, res) => {
  const countries = db.prepare('SELECT code FROM countries').all().map((c) => c.code);
  res.json({ policy: POLICY, agents: AGENTS.map((a) => {
    const mine = countries.filter((c) => agentFor(c).id === a.id);
    const q = (sql, ...p) => db.prepare(sql).get(...p).n;
    const inList = `(${mine.map(() => '?').join(',') || "''"})`;
    return { id: a.id, name: a.name, countries_total: mine.length,
      sources: q(`SELECT COUNT(*) n FROM sources WHERE country IN ${inList}`, ...mine),
      published: q(`SELECT COUNT(*) n FROM facts WHERE status='published' AND country IN ${inList}`, ...mine),
      pending: q(`SELECT COUNT(*) n FROM facts WHERE status='pending' AND country IN ${inList}`, ...mine),
      open_gaps: q(`SELECT COUNT(*) n FROM inquiries WHERE answered=0 AND agent=?`, a.id),
      last_run: db.prepare('SELECT started_at FROM agent_runs WHERE agent=? ORDER BY id DESC LIMIT 1').get(a.id)?.started_at || null };
  }) });
});
app.get('/api/admin/gaps', admin, (req, res) => {   // unanswered questions = research priorities for the agents
  res.json(db.prepare('SELECT agent,country,question,COUNT(*) asked FROM inquiries WHERE answered=0 GROUP BY agent,country,question ORDER BY asked DESC LIMIT 100').all());
});

app.get('/api/admin/pending', admin, (req, res) => {
  const sources = allSources();
  res.json(db.prepare("SELECT * FROM facts WHERE status='pending' ORDER BY id LIMIT 200").all()
    .map((f) => ({ ...factOut(f, 'en', sources), country: f.country })));
});
app.post('/api/admin/facts/:id/:action', admin, (req, res) => {
  const { id, action } = req.params;
  if (!['approve', 'reject'].includes(action)) return res.status(400).json({ error: 'bad_action' });
  const body = req.body || {};
  if (action === 'approve') {
    // Editor may correct the text / country / category before publishing.
    const cur = db.prepare('SELECT * FROM facts WHERE id=?').get(id);
    if (!cur) return res.status(404).json({ error: 'not_found' });
    const text = body.text ? JSON.stringify({ ...parse(cur.text), ...body.text }) : cur.text;
    db.prepare("UPDATE facts SET status='published', confidence='verified', verified_at=datetime('now'), text=?, category=COALESCE(?,category), country=COALESCE(?,country) WHERE id=?")
      .run(text, body.category || null, body.country || null, id);
  } else {
    db.prepare("UPDATE facts SET status='rejected' WHERE id=?").run(id);
  }
  res.json({ ok: true });
});

// Bulk review: pending (auto-collected) and published "sample" facts, grouped by country. Human decision only.
app.get('/api/admin/review', admin, (req, res) => {
  const setName = ['sample', 'agent'].includes(req.query.set) ? req.query.set : 'pending';
  const st = setName === 'sample' ? "status='published' AND confidence='sample'" : setName === 'agent' ? "status='published' AND origin='auto'" : "status='pending'";
  const rows = db.prepare(`SELECT id,country,category,text,source_url,confidence,origin FROM facts WHERE ${st} ORDER BY country,category,id LIMIT 1000`).all();
  const nm1 = (v) => { const o = parse(v); return typeof o === 'object' && o ? (o.ar || o.en || Object.values(o)[0] || '') : String(v); };
  const names = Object.fromEntries(db.prepare('SELECT code,name FROM countries').all().map((c) => [c.code, nm1(c.name)]));
  const groups = {};
  for (const f of rows) { const t = parse(f.text); (groups[f.country] ||= { code: f.country, name: names[f.country] || f.country, facts: [] }).facts.push({ id: f.id, category: f.category, en: t.en || '', ar: t.ar || '', other: (!t.en && !t.ar) ? (Object.values(t)[0] || '') : '', url: f.source_url, confidence: f.confidence, origin: f.origin }); }
  res.json({ set: setName, total: rows.length, groups: Object.values(groups) });
});
app.post('/api/admin/facts-bulk', admin, (req, res) => {
  const { ids, action } = req.body || {};
  if (!Array.isArray(ids) || !ids.length || ids.length > 1000 || !ids.every(Number.isInteger)) return res.status(400).json({ error: 'bad_ids' });
  if (!['approve', 'reject'].includes(action)) return res.status(400).json({ error: 'bad_action' });
  const upd = action === 'approve'
    ? db.prepare("UPDATE facts SET status='published', confidence='verified', verified_at=datetime('now') WHERE id=? AND (status='pending' OR confidence='sample')")
    : db.prepare("UPDATE facts SET status='rejected' WHERE id=? AND (status='pending' OR confidence='sample' OR origin='auto')");
  let n = 0; for (const id of ids) n += Number(upd.run(id).changes);
  res.json({ ok: true, changed: n });
});
app.get('/api/admin/approve-official', admin, (req, res) => {
  const { ok, kept } = require('./lib/review').planOfficial(db);
  res.json({ ok: ok.length, kept: kept.length, list: ok.map((r) => r.country + ' · ' + r.category + ' · ' + r.h) });
});
app.post('/api/admin/approve-official', admin, (req, res) => res.json({ ok: true, ...require('./lib/review').approveOfficial(db) }));
// ---- AI research agent (needs ANTHROPIC_API_KEY on the host). Auto-published facts stay reversible via the "agent" set in admin.
app.get('/api/admin/agent/status', admin, (req, res) => res.json(require('./lib/researcher').status(db)));
app.post('/api/admin/agent/run', admin, async (req, res) => {
  const b = req.body || {};
  const only = (/^[A-Z]{2}$/.test(b.country || '') || CATEGORIES.includes(b.category)) ? { country: /^[A-Z]{2}$/.test(b.country || '') ? b.country : undefined, category: CATEGORIES.includes(b.category) ? b.category : undefined } : undefined;
  try { res.json(await require('./lib/researcher').runBatch(db, { max: 1, only, ignoreCap: false })); } catch (e) { res.status(500).json({ ok: false, error: 'failed' }); }
});
app.post('/api/admin/import-facts', admin, (req, res) => {   // JSON file upload from the admin page (same format as data/imports/*.json)
  try {
    const f = require('path').join(__dirname, 'data', 'imports', 'upload-' + Date.now() + '.json');
    require('fs').writeFileSync(f, JSON.stringify(req.body)); const out = require('child_process').execFileSync(process.execPath, ['--no-warnings', require('path').join(__dirname, 'scripts', 'import-facts.js'), f], { cwd: __dirname }).toString().trim().split('\n').pop();
    res.json({ ok: true, ...JSON.parse(out) });
  } catch (e) { res.status(400).json({ error: 'bad_file' }); }
});
// Translation round-trip: export facts lacking Arabic, import translations produced offline (human decides what to import).
app.get('/api/admin/untranslated', admin, (req, res) => {
  const set = req.query.set === 'pending' ? "status='pending'" : "status IN ('pending','published')";
  const cc = /^[A-Za-z]{2}$/.test(req.query.country || '') ? req.query.country.toUpperCase() : null;
  const rows = db.prepare(`SELECT id,country,category,text FROM facts WHERE ${set}${cc ? ' AND country=?' : ''} ORDER BY id LIMIT 2000`).all(...(cc ? [cc] : []))
    .map((f) => ({ f, t: parse(f.text) })).filter((x) => !x.t.ar && Object.keys(x.t).length)
    .map((x) => ({ id: x.f.id, country: x.f.country, category: x.f.category, lang: Object.keys(x.t)[0], text: Object.values(x.t)[0] }));
  res.json({ total: rows.length, items: rows });
});
app.post('/api/admin/translations', admin, (req, res) => {
  const items = (req.body || {}).items;
  if (!Array.isArray(items) || items.length > 2000) return res.status(400).json({ error: 'bad_items' });
  const cur = db.prepare('SELECT text FROM facts WHERE id=?'), upd = db.prepare('UPDATE facts SET text=? WHERE id=?');
  let n = 0;
  for (const it of items) {
    if (!Number.isInteger(it.id) || typeof it.ar !== 'string' || !it.ar.trim() || it.ar.length > 2000) continue;
    const row = cur.get(it.id); if (!row) continue;
    const t = parse(row.text); if (t.ar) continue;               // never overwrite an existing Arabic text
    upd.run(JSON.stringify({ ...t, ar: it.ar.trim() }), it.id); n++;
  }
  res.json({ ok: true, updated: n });
});
app.get('/api/admin/stats', admin, (req, res) => {
  const days = Math.min(+req.query.days || 14, 90);
  const rows = db.prepare("SELECT day, kind, n FROM stats WHERE day >= date('now', ?) ORDER BY day DESC").all('-' + days + ' day');
  const by = {}; for (const r of rows) (by[r.day] ||= { day: r.day, view: 0, visitor: 0, advisor: 0 })[r.kind] = r.n;
  res.json({ days: Object.values(by) });
});
app.get('/admin', (_, res) => res.sendFile(require('path').join(__dirname, 'public', 'admin.html')));

app.get('/healthz', (_, res) => res.json({ ok: true }));

try { require('./lib/review').repairSources(db); } catch {}
const PORT = process.env.PORT || 3000;
if (require.main === module) app.listen(PORT, () => { console.log(`me. Student running on http://localhost:${PORT}`); try { require('./lib/researcher').start(db); } catch (e) { console.log('[agent] not started', e.message); } });
module.exports = app;
