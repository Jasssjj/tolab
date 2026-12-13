// Collector pipeline:  sources -> fetch -> extract -> classify -> pending facts (human review) -> published.
// Usage: node collector/index.js [--source <id>] [--url <override-url> --source <id>]
const { db, tx } = require('../db');
const { fetchPage } = require('./fetcher');
const { extractCandidates } = require('./extract');
const { renderPage } = require('./browser');

async function collectSource(src, overrideUrls) {
  let urls = overrideUrls || JSON.parse(src.crawl_urls || '[]');
  if (!urls.length && src.url) urls = [src.url];   // no crawl list -> crawl the source's own page
  const stats = { source: src.id, pages: 0, unchanged: 0, failed: [], newFacts: 0, paragraphs: 0, candidates: 0 };
  if (!src.country) { stats.failed.push({ url: '-', reason: 'source_has_no_country' }); return stats; }

  for (const url of urls) {
    const page = await fetchPage(url);
    if (!page.ok) { stats.failed.push({ url, reason: page.reason }); continue; }
    stats.pages++;
    let r = extractCandidates(page.html, { country: src.country, defaultLang: src.language });
    if (r.paragraphs === 0) {                              // probably built by JavaScript -> render in a real browser if installed
      const html = await renderPage(url);
      if (html) { r = extractCandidates(html, { country: src.country, defaultLang: src.language }); stats.rendered = (stats.rendered || 0) + 1; }
    }
    stats.paragraphs += r.paragraphs; stats.candidates += r.candidates.length;

    const seen = db.prepare('SELECT 1 FROM raw_docs WHERE url=? AND hash=?').get(url, r.hash);
    if (seen) { stats.unchanged++; continue; }          // page unchanged since last crawl

    tx(() => {
      db.prepare('INSERT OR IGNORE INTO raw_docs (source_id,url,hash,title) VALUES (?,?,?,?)').run(src.id, url, r.hash, r.title);
      const ins = db.prepare(`INSERT OR IGNORE INTO facts
        (country,category,text,source_id,source_url,confidence,status,origin,fingerprint)
        VALUES (?,?,?,?,?,'auto','pending','auto',?)`);
      for (const c of r.candidates) {
        // The snippet is stored verbatim in the page's own language; translation happens at review time.
        const res = ins.run(src.country, c.category, JSON.stringify({ [r.lang]: c.text }), src.id, url, c.fingerprint);
        stats.newFacts += Number(res.changes);
      }
    });
  }
  return stats;
}

async function main() {
  const args = process.argv.slice(2);
  const get = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const only = get('--source'), url = get('--url');
  const sources = db.prepare('SELECT * FROM sources WHERE active=1' + (only ? ' AND id=?' : '')).all(...(only ? [only] : []));
  if (!sources.length) { console.log('No matching sources.'); return; }
  for (const s of sources) {
    const st = await collectSource(s, url ? [url] : null);
    console.log(JSON.stringify(st));
  }
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { collectSource };
