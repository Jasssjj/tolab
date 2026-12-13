// Polite fetcher: honours robots.txt, rate-limits per host, caps size and time.
const UA = process.env.COLLECTOR_UA || 'TolabBot/0.1 (+study-abroad info aggregator; contact: set COLLECTOR_UA)';
const DELAY_MS = Number(process.env.COLLECTOR_DELAY_MS ?? 1500);
const MAX_BYTES = 2 * 1024 * 1024;

const robotsCache = new Map();
const lastHit = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseRobots(txt) {
  const rules = []; let applies = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.split('#')[0].trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === 'user-agent') applies = v === '*' || /tolabbot/i.test(v);
    else if (applies && k === 'disallow' && v) rules.push(v);
  }
  return rules;
}

async function allowed(u) {
  const url = new URL(u);
  let rules = robotsCache.get(url.origin);
  if (!rules) {
    try {
      const r = await fetch(url.origin + '/robots.txt', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) });
      rules = r.ok ? parseRobots(await r.text()) : [];
    } catch { rules = []; }
    robotsCache.set(url.origin, rules);
  }
  return !rules.some((p) => url.pathname.startsWith(p));
}

async function fetchPage(u) {
  if (!(await allowed(u))) return { ok: false, reason: 'blocked_by_robots' };
  const host = new URL(u).host;
  const wait = (lastHit.get(host) || 0) + DELAY_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastHit.set(host, Date.now());
  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
    if (!r.ok) return { ok: false, reason: `http_${r.status}` };
    if (!/text\/html|application\/xhtml/.test(r.headers.get('content-type') || '')) return { ok: false, reason: 'not_html' };
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX_BYTES) return { ok: false, reason: 'too_large' };
    return { ok: true, html: buf.toString('utf8'), finalUrl: r.url };
  } catch (e) {
    return { ok: false, reason: 'network_error: ' + (e.cause?.code || e.message) };
  }
}

module.exports = { fetchPage, parseRobots };
