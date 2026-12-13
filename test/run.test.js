process.env.TOLAB_DB = require('path').join(require('os').tmpdir(), `tolab-test-${process.pid}-${Date.now()}.db`);
for (const x of ['', '-wal', '-shm']) { try { require('fs').rmSync(process.env.TOLAB_DB + x); } catch {} }
process.env.COLLECTOR_DELAY_MS = '0';
process.env.ADMIN_TOKEN = 'secret';
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const fs = require('fs');
const path = require('path');

const { db } = require('../db');
require('../seed').run();
const { extractCandidates } = require('../collector/extract');
const { collectSource } = require('../collector');
const { parseRobots } = require('../collector/fetcher');
const html = fs.readFileSync(path.join(__dirname, 'fixtures/sample-page.html'), 'utf8');

test('extractor classifies relevant paragraphs and ignores nav/footer/chatter', () => {
  const r = extractCandidates(html, { country: 'DE' });
  const cats = r.candidates.map((c) => c.category).sort();
  assert.deepStrictEqual(cats, ['admission', 'housing', 'residency', 'scholarships', 'tuition']);
  assert.ok(!r.candidates.some((c) => /garden|Copyright|Home \|/.test(c.text)));
});

test('robots.txt parser', () => {
  assert.deepStrictEqual(parseRobots('User-agent: *\nDisallow: /private\n# x\nUser-agent: bot\nDisallow: /a'), ['/private']);
});

let server, base;
test('collector end-to-end: collect, dedupe, detect unchanged, honour robots', async () => {
  server = http.createServer((req, res) => {
    if (req.url === '/robots.txt') { res.setHeader('content-type', 'text/plain'); return res.end('User-agent: *\nDisallow: /private'); }
    res.setHeader('content-type', 'text/html'); res.end(html);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  db.prepare("INSERT INTO sources (id,type,name,url,country,language,trust,crawl_urls) VALUES ('t','website','Test',?, 'DE','en',3,?)")
    .run(base, JSON.stringify([base + '/page', base + '/private/x']));
  const src = db.prepare("SELECT * FROM sources WHERE id='t'").get();

  const a = await collectSource(src);
  assert.strictEqual(a.newFacts, 5);
  assert.deepStrictEqual(a.failed.map((f) => f.reason), ['blocked_by_robots']);
  const b = await collectSource(src);
  assert.strictEqual(b.newFacts, 0);
  assert.strictEqual(b.unchanged, 1);
  assert.strictEqual(db.prepare("SELECT COUNT(*) c FROM facts WHERE status='pending'").get().c, 5);
});

test('API: pending facts hidden from public, admin approve publishes, language fallback works', async () => {
  const app = require('../server');
  const s = http.createServer(app); await new Promise((r) => s.listen(0, r));
  const api = `http://127.0.0.1:${s.address().port}`;
  const j = (u, o) => fetch(api + u, o).then((r) => r.json());

  let de = await j('/api/countries/DE?lang=fr');
  assert.strictEqual(de.name, 'Allemagne');
  const before = de.facts.tuition.length;
  assert.strictEqual(de.facts.tuition[0].translated, false);          // no French text -> English fallback flagged

  assert.strictEqual((await fetch(api + '/api/admin/pending')).status, 403);
  const pend = await j('/api/admin/pending', { headers: { 'x-admin-token': 'secret' } });
  assert.strictEqual(pend.length, 5);
  const tuition = pend.find((p) => p.category === 'tuition');
  await j(`/api/admin/facts/${tuition.id}/approve`, { method: 'POST', headers: { 'x-admin-token': 'secret', 'content-type': 'application/json' }, body: JSON.stringify({ text: { ar: 'نص معتمد' } }) });
  de = await j('/api/countries/DE?lang=ar');
  assert.strictEqual(de.facts.tuition.length, before + 1);
  assert.ok(de.facts.tuition.some((f) => f.text === 'نص معتمد' && f.confidence === 'verified'));
  assert.strictEqual((await j('/api/majors/security-studies?lang=en')).countries.length, 3);
  assert.strictEqual((await fetch(api + '/api/countries/XX')).status, 404);

  // World coverage: countries without facts are 'listed'; universities are paged and searchable.
  require('../scripts/import-world').run(path.join(__dirname, 'fixtures/world-universities.json'));
  const meta = await j('/api/meta?lang=en');
  assert.ok(meta.countries.length > 100 || meta.countries.some((c) => c.code === 'FR'));
  assert.strictEqual(meta.countries.find((c) => c.code === 'DE').coverage, 'basic');
  const us = await j('/api/countries/BR?lang=en');
  assert.strictEqual(us.coverage, 'listed');
  assert.strictEqual(us.universities_total, 2);
  assert.strictEqual((await j('/api/countries/BR/universities?q=harv')).total, 1);

  // Personalisation: nationality-specific rules shown only to matching nationalities.
  const adm = async (nat) => (await j(`/api/countries/DE?lang=en${nat ? '&nat=' + nat : ''}`)).facts.admission;
  assert.strictEqual((await adm('EG')).length, 1);                       // APS rule hidden for Egypt
  const cn = await adm('CN');
  assert.strictEqual(cn.length, 2);
  assert.ok(cn[0].for_you && cn[0].nationalities.includes('CN'));        // shown first, flagged
  assert.strictEqual((await adm(null)).length, 2);                       // no profile: shown with its scope

  // Recommendation filters by major, level and English-only ability; never invents matches.
  const rec = await j('/api/recommend?major=medicine&level=bachelor&lang_ability=en');
  assert.deepStrictEqual(rec.countries.map((c) => c.code).sort(), ['CN', 'GB', 'IE', 'IN', 'MY']);
  assert.ok(rec.countries.every((c) => c.languages.includes('en')));
  assert.strictEqual((await fetch(api + '/api/recommend?major=nope')).status, 400);

  // Comparisons
  const cc = await j('/api/compare/countries?a=DE&b=FR');
  assert.strictEqual(cc.a.code, 'DE'); assert.strictEqual(cc.b.code, 'FR');
  const cm = await j('/api/compare/majors?a=engineering&b=security-studies');
  assert.deepStrictEqual(cm.shared.sort(), ['FR', 'GB', 'IN']);
  const ct = await j('/api/compare/tests?a=ielts&b=toefl&lang=ar');
  assert.strictEqual(ct.a.name, 'IELTS'); assert.ok(/[\u0600-\u06FF]/.test(ct.a.purpose));
  assert.strictEqual((await fetch(api + '/api/compare/tests?a=ielts&b=zzz')).status, 404);
  // Advisor: answers only from published facts, filters by topic/major, admits unknowns
  const adv = (q) => j('/api/advisor?lang=en&q=' + encodeURIComponent(q));
  const a1 = await adv('هل ممكن العمل وانا ادرس في ايرلندا');
  assert.deepStrictEqual(a1.answers.map((a) => a.code), ['IE']);
  assert.ok(a1.answers[0].facts.every((f) => f.category === 'work' && f.source_url));
  const a2 = await adv('admission to Ireland');
  assert.ok(a2.answers[0].facts.every((f) => f.category === 'admission'));
  const a3 = await adv('Medicine admission in Ireland');
  assert.ok(a3.answers[0].facts.length > a2.answers[0].facts.length);
  const a4 = await adv('what is the weather');
  assert.strictEqual(a4.needs, 'country'); assert.strictEqual(a4.answers.length, 0);
  const a5 = await adv('housing in Canada');
  assert.strictEqual(a5.answers.length, 0); assert.strictEqual(a5.unknown[0].code, 'CA');
  // Seven agents: every country has exactly one owner
  const { AGENTS, agentFor } = require('../lib/agents');
  assert.strictEqual(AGENTS.length, 7);
  const allCodes = (await j('/api/meta')).countries.map((c) => c.code);
  for (const c of allCodes) assert.ok(agentFor(c).id, c);
  assert.strictEqual(agentFor('IE').id, 'a1'); assert.strictEqual(agentFor('EG').id, 'a4'); assert.strictEqual(agentFor('ZZ').id, 'a7');
  const a6 = await adv('housing in Canada');
  assert.strictEqual(a6.agent, 'a3');
  const st = await (await fetch(api + '/api/admin/agents', { headers: { 'x-admin-token': process.env.ADMIN_TOKEN } })).json();
  assert.strictEqual(st.agents.length, 7); assert.ok(st.agents.find((a) => a.id === 'a3').open_gaps >= 1);
  assert.strictEqual(st.policy.autoPublish, false);
  // News, forum, matcher
  const nw = await j('/api/news?limit=5'); assert.ok(nw.items.length >= 1);
  const post = (body, extra = {}) => fetch(api + '/api/countries/IE/forum', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nickname: 'Sara', body, ...extra }) });
  assert.strictEqual((await post('call me 0501234567 please')).status, 400);
  assert.strictEqual((await post('visit https://spam.example now')).status, 400);
  assert.strictEqual((await post('رقمي ٠٥٠١٢٣٤٥٦٧٨ تواصل')).status, 400);
  const okp = await post('How is housing in Dublin for first year students?'); assert.ok(okp.status < 300);
  const fl = await j('/api/countries/IE/forum'); assert.strictEqual(fl.threads.length, 1);
  const pid = fl.threads[0].id;
  await fetch(api + '/api/forum/' + pid + '/report', { method: 'POST' });
  await fetch(api + '/api/forum/' + pid + '/report', { method: 'POST' }); // same IP counted once
  assert.strictEqual((await j('/api/countries/IE/forum')).threads.length, 1);
  await fetch(api + '/api/admin/forum/' + pid + '/hide', { method: 'POST', headers: { 'x-admin-token': process.env.ADMIN_TOKEN } });
  assert.strictEqual((await j('/api/countries/IE/forum')).threads.length, 0);
  const mt = await j('/api/match?interests=health&budget=mid&langs=en&level=bachelor');
  assert.ok(mt.countries.length >= 1 && mt.countries.every((c) => c.score >= 0)); assert.ok(mt.not_assessed > 0);
  assert.strictEqual((await j('/api/match')).needs, 'interests');
  // v3: study level (doctorate), home vs abroad, degree recognition, news paging
  const mh = await j('/api/match?interests=health&where=home&home=OM&level=doctorate');
  assert.deepStrictEqual(mh.countries.map((c) => c.code), ['OM']); assert.ok(mh.countries[0].is_home); assert.deepStrictEqual(mh.notes, ['doctorate']);
  assert.strictEqual((await j('/api/match?interests=health&where=home')).needs, 'home');
  const ma = await j('/api/match?interests=tech&where=abroad&home=GB'); assert.ok(ma.countries.length && !ma.countries.some((c) => c.code === 'GB'));
  const mb = await j('/api/match?interests=tech&where=any&home=OM'); assert.ok(mb.countries.some((c) => c.code === 'OM' && c.is_home));   // own country never silently missing
  const om = await j('/api/countries/OM?lang=ar&x=1'); assert.ok(om.facts.recognition.length >= 3 && om.facts.recognition.every((f) => f.source_url && f.confidence === 'auto'));
  assert.ok(/[\u0600-\u06FF]/.test(om.facts.recognition[0].text));
  assert.deepStrictEqual((await j('/api/recognition/countries')).countries.sort(), ['ES', 'GB', 'OM']);
  const pm = await j('/api/professions?profession=medicine&country=gb');
  assert.strictEqual(pm.documented, true); assert.ok(pm.steps.length >= 6 && pm.steps.every((x) => /^https:\/\//.test(x.source.url) && x.text.en && x.text.ar));
  assert.strictEqual((await j('/api/professions?profession=medicine&country=TR')).documented, false);
  assert.strictEqual((await j('/api/professions')).professions[0].id, 'medicine');
  const cr = await j('/api/careers?major=computer-science');
  assert.strictEqual(cr.documented, true); assert.strictEqual(cr.region, 'US'); assert.ok(cr.jobs.length === 2 && cr.jobs.some((x) => x.growth < 0) && cr.jobs.every((x) => /^https:\/\/www\.bls\.gov\//.test(x.url) && x.title.ar));
  assert.strictEqual((await j('/api/careers?major=philosophy')).documented, false);
  { // every documented career row and certification row is sourced and bilingual; every key is a real major
    const all = (await j('/api/careers')).majors; assert.ok(all.length >= 26);
    for (const m of all) { const c = await j(`/api/careers?major=${m}`); assert.ok(c.jobs.every((x) => /^https:\/\/www\.bls\.gov\/ooh\//.test(x.url) && x.title.ar && Number.isFinite(x.growth))); }
    const ce = await j('/api/certifications?major=accounting-finance');
    assert.strictEqual(ce.documented, true); assert.ok(ce.items.length === 3 && ce.items.every((x) => /^https:\/\//.test(x.url) && x.name.ar && x.summary.ar && ['licence', 'certification'].includes(x.kind)));
    assert.strictEqual((await j('/api/certifications?major=philosophy')).documented, false);
    for (const m of (await j('/api/certifications')).majors) assert.ok((await j(`/api/majors/${m}`)).slug === m);
  }
  const n0 = await j('/api/news?limit=1'), n1 = await j('/api/news?limit=1&offset=1');
  assert.strictEqual(n1.items.length, 1); assert.notStrictEqual(n0.items[0].id, n1.items[0].id); assert.ok(n0.total >= 2);
  assert.ok((await j('/api/news?country=GB&exact=1')).items.every((n) => n.country === 'GB'));
  // Migration: a database created before the 'doctorate'/'recognition' categories is rebuilt in place and keeps its rows.
  {
    const tmp = path.join(require('os').tmpdir(), `tolab-mig-${process.pid}.db`);
    const { DatabaseSync } = require('node:sqlite'); const o = new DatabaseSync(tmp);
    o.exec("PRAGMA foreign_keys=OFF; CREATE TABLE facts (id INTEGER PRIMARY KEY AUTOINCREMENT, country TEXT NOT NULL, major TEXT, category TEXT NOT NULL CHECK (category IN ('admission','tuition','housing','residency','work','scholarships','life')), text TEXT NOT NULL, source_id TEXT, source_url TEXT, confidence TEXT DEFAULT 'sample', status TEXT DEFAULT 'published', origin TEXT DEFAULT 'manual', fingerprint TEXT UNIQUE, verified_at TEXT, created_at TEXT DEFAULT (datetime('now')), nationality TEXT); INSERT INTO facts (country,category,text) VALUES ('XX','work','{}');"); o.close();
    const r = require('child_process').spawnSync(process.execPath, ['--no-warnings', '-e', "const {db}=require('./db');db.exec('PRAGMA foreign_keys=OFF');db.prepare(\"INSERT INTO facts (country,category,text) VALUES ('XX','recognition','{}')\").run();console.log(db.prepare('SELECT COUNT(*) n FROM facts').get().n)"], { env: { ...process.env, TOLAB_DB: tmp }, cwd: path.join(__dirname, '..'), encoding: 'utf8' });
    assert.strictEqual(r.stdout.trim(), '2', r.stderr);
    for (const f of [tmp, tmp + '-wal', tmp + '-shm']) fs.rmSync(f, { force: true });
  }
  // Step 2: every major has an ISCED-F + ISCO mapping; careers rows stay sourced.
  {
    const cl = await j('/api/classification');
    const slugs = (await j('/api/meta')).majors.map((m) => m.slug);
    assert.ok(slugs.length >= 38);
    for (const m of slugs) { const c = await j(`/api/classification?major=${m}`); assert.ok(c.documented, m + ' has no classification'); assert.match(c.isced.code, /^\d{3,4}$/); assert.ok(c.isco.length && c.isco.every((o) => /^\d{3,4}$/.test(o.code) && o.title.ar)); }
    assert.strictEqual((await j('/api/classification?major=nope')).documented, false);
    assert.ok(cl.majors.length >= 38);
    assert.ok((await j('/api/careers')).majors.length >= 34);
  }
  // Agent evaluation set: every case must pass (honesty rules included).
  { const ev = await require('../scripts/eval').run(api); const bad = ev.filter((x) => !x.ok); assert.deepStrictEqual(bad, [], JSON.stringify(bad)); assert.ok(ev.length >= 20); }
  assert.strictEqual((await j('/api/chat?q=job%20demand%20for%20nursing')).tools_used[0], 'get_major_demand:nursing');
  // Discover: stateless scoring, bad input rejected, honest when there is no direction.
  {
    const d = await j('/api/discover'); assert.strictEqual(d.questions.length, 18);
    for (const lg of ['ar', 'fr', 'de', 'es', 'zh', 'hi']) assert.notDeepStrictEqual((await j(`/api/discover?lang=${lg}`)).questions, d.questions, lg);
    const r = await j('/api/discover/result?a=000222000222000000'); assert.deepStrictEqual(r.top.slice(0, 2).sort(), ['I', 'S']); assert.ok(r.majors.length && r.majors.every((m) => m.name && m.fit > 0));
    assert.deepStrictEqual((await j('/api/discover/result?a=111111111111111111')).majors, []);
    const bad = await fetch(api + '/api/discover/result?a=12'); assert.strictEqual(bad.status, 400);
  }
  // My path: sourced topics only, no ranking field, bad input rejected per path.
  {
    const r = await j('/api/paths?p=medicine.DE.master&p=medicine.GB.bachelor&p=law.XX.bachelor');
    assert.strictEqual(r.paths.length, 3); assert.strictEqual(r.paths[2].error, 'bad_path');
    for (const p of r.paths.slice(0, 2)) {
      assert.strictEqual(p.total_topics, 7); assert.ok(p.documented_topics <= p.total_topics);
      assert.ok(p.topics.filter((t) => t.documented).every((t) => t.text && t.source_url), 'documented topic without source');
      assert.ok(!p.demand || (p.demand.title && /bls\.gov/.test(p.demand.url)));
      assert.ok(!('rank' in p) && !('score' in p) && !('winner' in p));
    }
    assert.strictEqual((await j('/api/paths?p=a&p=b&p=c&p=d')).paths.length, 3);
  }
  // Bulk review: needs token; approves only pending/sample facts; bad input rejected.
  {
    const H = { 'x-admin-token': 'secret', 'content-type': 'application/json' };
    assert.strictEqual((await fetch(api + '/api/admin/review')).status, 403);
    const rv = await j('/api/admin/review?set=sample', { headers: H }); assert.ok(rv.total > 0 && rv.groups.every((g) => g.facts.every((f) => f.url)));
    const id = rv.groups[0].facts[0].id;
    assert.strictEqual((await fetch(api + '/api/admin/facts-bulk', { method: 'POST', headers: H, body: JSON.stringify({ ids: ['x'], action: 'approve' }) })).status, 400);
    const ok = await j('/api/admin/facts-bulk', { method: 'POST', headers: H, body: JSON.stringify({ ids: [id], action: 'approve' }) }); assert.strictEqual(ok.changed, 1);
    const again = await j('/api/admin/facts-bulk', { method: 'POST', headers: H, body: JSON.stringify({ ids: [id], action: 'approve' }) }); assert.strictEqual(again.changed, 0);
    assert.ok(Array.isArray((await j('/api/admin/review?set=agent', { headers: H })).groups));
    const un = await j('/api/admin/untranslated', { headers: H }); assert.ok(un.total > 0 && un.items.every((x) => x.text && x.lang));
    const tr = await j('/api/admin/translations', { method: 'POST', headers: H, body: JSON.stringify({ items: [{ id: un.items[0].id, ar: 'ترجمة اختبار' }, { id: 'x', ar: 'y' }] }) }); assert.strictEqual(tr.updated, 1);
    const tr2 = await j('/api/admin/translations', { method: 'POST', headers: H, body: JSON.stringify({ items: [{ id: un.items[0].id, ar: 'تعديل' }] }) }); assert.strictEqual(tr2.updated, 0);
    assert.strictEqual((await fetch(api + '/admin')).status, 200);
  }
  // Anonymous demand signals: whitelist validation, no identity stored, admin-only read.
  {
    const H = { 'x-admin-token': 'secret', 'content-type': 'application/json' }, P = (b) => fetch(api + '/api/interest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    assert.strictEqual((await P({ kind: 'apply', country: 'GB' })).status, 200);
    assert.strictEqual((await P({ kind: 'notify', country: 'DE', topic: 'admission' })).status, 200);
    assert.strictEqual((await P({ kind: 'spam' })).status, 400);
    assert.strictEqual((await P({ kind: 'apply', country: 'ZZZ' })).status, 400);
    assert.strictEqual((await P({ kind: 'notify', country: 'DE', topic: 'nope' })).status, 400);
    assert.strictEqual((await fetch(api + '/api/admin/interest')).status, 403);
    const it = await j('/api/admin/interest', { headers: H }); assert.ok(it.items.some((x) => x.kind === 'apply' && x.country === 'GB' && x.n >= 1));
    assert.ok(it.items.every((x) => !('ip' in x)));
  }
  // Design v2: home is the landing page, fonts self-hosted, i18n parity
  const home = await fetch(api + '/'); assert.ok((await home.text()).includes('me. Student'));
  assert.strictEqual((await fetch(api + '/fonts/inter/index.css')).status, 200);
  assert.strictEqual(require('child_process').spawnSync(process.execPath, ['scripts/i18n-check.js']).status, 0);
  s.closeAllConnections(); s.close(); server.closeAllConnections(); server.close();
});
