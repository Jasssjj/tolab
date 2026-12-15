// AI research agent: finds documented facts for the weakest (country, category) gaps, then a SEPARATE verifier
// re-reads the source page. Nothing reaches visitors unless the page really contains the evidence.
//   - official domain + quote found on the page + verifier agrees  -> published as "auto" (shown as أولي), reversible from admin
//   - anything else that passes the page checks                    -> pending (human review)
//   - quote not on the page / verifier disagrees                   -> discarded (logged, never stored)
// Needs ANTHROPIC_API_KEY (entered by the owner on the host). Without it the agent is simply disabled.
const crypto = require('crypto'), dns = require('dns').promises, net = require('net');
const cheerio = require('cheerio');
const { isOfficial } = require('./review');

const CATS = ['admission', 'tuition', 'housing', 'residency', 'work', 'scholarships', 'life', 'doctorate', 'recognition'];
const CAT_HINT = {
  admission: 'admission requirements and how/where to apply as an international student',
  tuition: 'tuition fees and costs for international students',
  housing: 'student housing options and rules for international students',
  residency: 'student visa / residence permit rules and proof-of-funds requirements',
  work: 'rules on working during and after studies for international students',
  scholarships: 'government or official scholarships open to international students (state the level: bachelor/master/PhD)',
  life: 'health insurance and everyday-life requirements for international students',
  doctorate: 'how to do a doctorate (PhD) as an international student',
  recognition: 'recognition/equivalence of foreign degrees and certificates',
};
const cfg = () => ({
  key: process.env.ANTHROPIC_API_KEY || '',
  model: process.env.AGENT_MODEL || 'claude-sonnet-5-5',
  verifyModel: process.env.AGENT_VERIFY_MODEL || 'claude-haiku-5-5',
  perDay: Math.max(0, parseInt(process.env.AGENT_DAILY_TASKS || '6', 10)),
  perRun: Math.max(1, parseInt(process.env.AGENT_TASKS_PER_RUN || '3', 10)),
  auto: process.env.AGENT_AUTO !== '0',
  searches: Math.min(8, Math.max(1, parseInt(process.env.AGENT_MAX_SEARCHES || '5', 10))),
});

function ensureTables(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS ai_research_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT DEFAULT (datetime('now')), country TEXT, category TEXT,
    status TEXT, found INTEGER DEFAULT 0, published INTEGER DEFAULT 0, pending INTEGER DEFAULT 0, discarded INTEGER DEFAULT 0,
    in_tok INTEGER DEFAULT 0, out_tok INTEGER DEFAULT 0, searches INTEGER DEFAULT 0, note TEXT)`);
}

// ---------- safe page fetch (the URL comes from a model, so never trust it) ----------
const privateIp = (ip) => {
  if (net.isIPv4(ip)) { const [a, b] = ip.split('.').map(Number); return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127); }
  if (net.isIPv6(ip)) { const x = ip.toLowerCase(); return x === '::1' || x === '::' || x.startsWith('fc') || x.startsWith('fd') || x.startsWith('fe80') || x.startsWith('::ffff:'); }
  return true;
};
async function safeFetchText(url, deps = {}) {
  const f = deps.fetch || fetch, lookup = deps.lookup || ((h) => dns.lookup(h, { all: true }));
  let cur = url;
  for (let hop = 0; hop < 4; hop++) {
    const u = new URL(cur);
    if (!/^https?:$/.test(u.protocol) || (u.port && !['80', '443'].includes(u.port)) || u.username || u.password) throw new Error('blocked_url');
    const host = u.hostname;
    if (net.isIP(host) ? privateIp(host) : (await lookup(host)).some((a) => privateIp(a.address))) throw new Error('blocked_host');
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
    let r;
    try { r = await f(cur, { redirect: 'manual', signal: ctl.signal, headers: { 'user-agent': 'TolabResearchBot/1.1 (+https://tolab.me)', accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'accept-language': 'en,ar;q=0.8' } }); } finally { clearTimeout(t); }
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { cur = new URL(r.headers.get('location'), cur).toString(); continue; }
    if (!r.ok) throw new Error('http_' + r.status);
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    if (!/html|xml|text/.test(ct)) throw new Error('not_html');
    const buf = (await r.text()).slice(0, 2_000_000);
    const $ = cheerio.load(buf); $('script,style,noscript,nav,footer,header,svg').remove();
    return { url: cur, text: $('body').text().replace(/\s+/g, ' ').trim() };
  }
  throw new Error('too_many_redirects');
}
const norm = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function quoteOnPage(q, pt) {
  const w = q.split(' ').filter(Boolean);
  if (w.length < 4) return false;
  if (pt.includes(q)) return true;
  const n = 4; if (w.length < n + 2) return false;
  let hit = 0, tot = 0;
  for (let i = 0; i + n <= w.length; i++) { tot++; if (pt.includes(w.slice(i, i + n).join(' '))) hit++; }
  return tot > 0 && hit / tot >= 0.8;
}
// ---------- Claude API ----------
async function callClaude({ model, system, user, tools, max_tokens = 3000 }, deps = {}) {
  const c = cfg(); if (!c.key) throw new Error('no_key');
  const body = { model, max_tokens, system, messages: [{ role: 'user', content: user }] };
  if (tools) body.tools = tools;
  const r = await (deps.fetch || fetch)('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('api_' + r.status + (j.error && j.error.message ? ': ' + String(j.error.message).slice(0, 160) : ''));
  const text = (j.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
  const cites = [];
  for (const b of (j.content || [])) for (const ct of (b.citations || [])) if (ct && ct.url && ct.cited_text) cites.push({ url: ct.url, text: String(ct.cited_text) });
  const u = j.usage || {};
  return { text, cites, in_tok: u.input_tokens || 0, out_tok: u.output_tokens || 0, searches: (u.server_tool_use && u.server_tool_use.web_search_requests) || 0 };
}
const parseJson = (t, open, close) => {
  const m = String(t).match(/```(?:json)?\s*([\s\S]*?)```/); const s = m ? m[1] : String(t);
  const a = s.indexOf(open), b = s.lastIndexOf(close);
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch { return null; }
};

// ---------- choose what to research ----------
function pickGaps(db, n, only) {
  ensureTables(db);
  const countries = db.prepare("SELECT c.code, c.name FROM countries c WHERE c.code IN (SELECT DISTINCT country FROM facts WHERE status='published')").all();
  const have = {}; for (const r of db.prepare("SELECT country, category, COUNT(*) n FROM facts WHERE status='published' GROUP BY country, category").all()) have[r.country + ':' + r.category] = r.n;
  const recent = new Set(db.prepare("SELECT country||':'||category k FROM ai_research_runs WHERE ts > datetime('now','-14 days') AND status!='error'").all().map((r) => r.k));
  const pend = {}; for (const r of db.prepare("SELECT country, category, COUNT(*) n FROM facts WHERE status='pending' GROUP BY country, category").all()) pend[r.country + ':' + r.category] = r.n;
  let list = [];
  for (const c of countries) for (const cat of CATS) {
    if (only && ((only.country && only.country !== c.code) || (only.category && only.category !== cat))) continue;
    const k = c.code + ':' + cat;
    if (!only && (recent.has(k) || (pend[k] || 0) >= 3)) continue;
    list.push({ country: c.code, name: (() => { try { const o = JSON.parse(c.name); return o.en || Object.values(o)[0]; } catch { return c.name; } })(), category: cat, score: (have[k] || 0) * 10 + (pend[k] || 0) });
  }
  list.sort((a, b) => a.score - b.score || a.country.localeCompare(b.country));
  return list.slice(0, n);
}

// ---------- one research task ----------
async function researchOne(db, task, deps = {}) {
  const c = cfg();
  const existing = db.prepare("SELECT text FROM facts WHERE country=? AND category=? AND status IN ('published','pending') LIMIT 8").all(task.country, task.category)
    .map((r) => { try { return JSON.parse(r.text).en || ''; } catch { return ''; } }).filter(Boolean);
  const sys = `You are a careful research assistant for "Tolab", an honesty-first guide for students who want to study abroad. You find facts that are explicitly stated on official pages and never guess. If you cannot find a clear statement on an official or highly reliable page, return an empty array.`;
  const user = `Country: ${task.name} (${task.country}). Topic: ${CAT_HINT[task.category]}.
Find up to 3 NEW facts useful for an international student (most students are Arab nationals). Use web search; prefer government, ministry, national agency or university pages over blogs/agents/forums.
Rules:
- Each fact must be directly supported by ONE page; give its exact URL (a page you actually found).
- State numbers, dates and levels only if the page states them. Mention the study level when it matters (bachelor/master/PhD).
- Do not repeat these facts we already have:\n${existing.map((e) => '  - ' + e).join('\n') || '  (none)'}
- "quote": an exact contiguous excerpt (max 25 words) copied from the page, in the page's own language, that proves the fact.
- "ar" must be faithful Modern Standard Arabic of "en".
Reply with ONLY a JSON array (no prose): [{"en":"...","ar":"...","source_url":"https://...","quote":"..."}]`;
  const r = await callClaude({ model: c.model, system: sys, user, max_tokens: 3500, tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: c.searches }] }, deps);
  const items = parseJson(r.text, '[', ']');
  return { items: Array.isArray(items) ? items.slice(0, 3) : [], usage: r, cites: r.cites || [] };
}

async function verifyItem(item, deps = {}) {
  if (!item || typeof item.en !== 'string' || typeof item.ar !== 'string' || typeof item.quote !== 'string' || !/^https?:\/\//.test(item.source_url || '')) return { ok: false, why: 'malformed' };
  if (item.en.length < 25 || item.en.length > 900 || item.ar.length < 15 || item.ar.length > 1400) return { ok: false, why: 'length' };
  let page;
  let viaCites = false;
  try { page = await safeFetchText(item.source_url, deps); } catch (e) {
    const key = (u) => String(u).replace(/^https?:\/\/(www\.)?/, '').replace(/[#?].*$/, '').replace(/\/+$/, '').toLowerCase();
    const mine = (deps.cites || []).filter((x) => key(x.url) === key(item.source_url)).map((x) => x.text);
    if (!mine.length || !/not_html|http_(403|429|5\d\d)/.test(e.message)) return { ok: false, why: 'fetch:' + e.message, soft: true };
    page = { url: item.source_url, text: [...new Set(mine)].join(' ... ') }; viaCites = true;
  }
  if (!viaCites) { const q = norm(item.quote); if (!quoteOnPage(q, norm(page.text))) return { ok: false, why: 'quote_not_on_page', soft: false }; }
  const c = cfg();
  const v = await callClaude({
    model: c.verifyModel, max_tokens: 700,
    system: 'You are a strict fact-checker. Judge ONLY from the page text provided. Reply with one JSON object only, no markdown, no text before or after it.',
    user: `PAGE TEXT (truncated):\n${page.text.slice(0, 28000)}\n\nCLAIM (English): ${item.en}\nCLAIM (Arabic): ${item.ar}\n\nReturn {"supported": true|false, "arabic_faithful": true|false, "reason": "short"}. "supported" is true only if every number, date, level and condition in the claim is stated by the page text. Be strict.`,
  }, deps);
  const j0 = parseJson(v.text, '{', '}');
  const j = j0 || {};
  const why = !j0 ? 'verifier_unparsed:' + String(v.text || '').replace(/\s+/g, ' ').slice(0, 70) : (j.supported === true && j.arabic_faithful === true ? 'ok' : 'no:' + (j.supported === true ? 'arabic' : 'unsupported') + ':' + String(j.reason || '').slice(0, 70));
  return { ok: j.supported === true && j.arabic_faithful === true, why, page, usage: v, viaCites };
}

function saveFact(db, task, item, page, publish) {
  const srcs = db.prepare('SELECT id,url FROM sources').all();
  const n = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '').toLowerCase();
  const nu = n(item.source_url);
  const src = srcs.find((s) => n(s.url) === nu) || srcs.find((s) => nu.startsWith(n(s.url) + '/'));
  const fp = 'agt:' + crypto.createHash('sha1').update(task.country + task.category + item.source_url + item.en).digest('hex');
  const text = JSON.stringify({ en: item.en.trim(), ar: item.ar.trim() });
  return Number(db.prepare(`INSERT OR IGNORE INTO facts (country,category,text,source_id,source_url,confidence,status,origin,fingerprint) VALUES (?,?,?,?,?,'auto',?, 'auto', ?)`)
    .run(task.country, task.category, text, src ? src.id : null, item.source_url, publish ? 'published' : 'pending', fp).changes);
}

async function runTask(db, task, deps = {}) {
  ensureTables(db);
  const out = { country: task.country, category: task.category, found: 0, published: 0, pending: 0, discarded: 0, in_tok: 0, out_tok: 0, searches: 0, status: 'ok', note: '' };
  const add = (u) => { out.in_tok += u.in_tok || 0; out.out_tok += u.out_tok || 0; out.searches += u.searches || 0; };
  const notes = [];
  try {
    const { items, usage, cites } = await researchOne(db, task, deps); add(usage); out.found = items.length;
    for (const it of items) {
      const v = await verifyItem(it, { ...deps, cites }); if (v.usage) add(v.usage);
      if (!v.ok) { out.discarded++; notes.push(v.why); continue; }
      const publish = !v.viaCites && isOfficial({ source_url: it.source_url, text: it.en });
      if (saveFact(db, task, it, v.page, publish)) publish ? out.published++ : out.pending++; else out.discarded++;
    }
  } catch (e) { out.status = 'error'; notes.push(String(e.message).slice(0, 200)); }
  out.note = notes.slice(0, 4).join(' | ');
  db.prepare('INSERT INTO ai_research_runs (country,category,status,found,published,pending,discarded,in_tok,out_tok,searches,note) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(out.country, out.category, out.status, out.found, out.published, out.pending, out.discarded, out.in_tok, out.out_tok, out.searches, out.note);
  return out;
}

let running = false;
async function runBatch(db, { max, only, ignoreCap } = {}, deps = {}) {
  const c = cfg(); ensureTables(db);
  if (!c.key) return { ok: false, error: 'no_key' };
  if (running) return { ok: false, error: 'busy' };
  running = true;
  try {
    const today = db.prepare("SELECT COUNT(*) n FROM ai_research_runs WHERE ts > datetime('now','-1 day')").get().n;
    const room = ignoreCap ? 99 : c.perDay - today;
    const n = Math.min(max || c.perRun, room);
    if (n <= 0) return { ok: false, error: 'daily_cap' };
    const results = [];
    for (const t of pickGaps(db, n, only)) results.push(await runTask(db, t, deps));
    return { ok: true, results };
  } finally { running = false; }
}

function status(db) {
  ensureTables(db); const c = cfg();
  const rows = db.prepare('SELECT * FROM ai_research_runs ORDER BY id DESC LIMIT 25').all();
  const tot = db.prepare("SELECT COUNT(*) runs, COALESCE(SUM(published),0) published, COALESCE(SUM(pending),0) pending, COALESCE(SUM(discarded),0) discarded, COALESCE(SUM(in_tok),0) in_tok, COALESCE(SUM(out_tok),0) out_tok, COALESCE(SUM(searches),0) searches FROM ai_research_runs").get();
  return { enabled: !!c.key, auto: c.auto && !!c.key, model: c.model, verifyModel: c.verifyModel, perDay: c.perDay, perRun: c.perRun, totals: tot, recent: rows };
}

function start(db) {   // light scheduler: checks every 6 hours, never exceeds the daily cap
  const c = cfg(); if (!c.key || !c.auto) return;
  const tick = () => runBatch(db, {}).then((r) => r.ok && console.log('[agent]', JSON.stringify(r.results.map((x) => x.country + ':' + x.category + ' +' + x.published + '/' + x.pending)))).catch((e) => console.log('[agent] error', e.message));
  setTimeout(tick, 5 * 60 * 1000).unref(); setInterval(tick, 6 * 3600 * 1000).unref();
}

module.exports = { status, runBatch, runTask, start, pickGaps, verifyItem, safeFetchText, parseJson, _norm: norm };
