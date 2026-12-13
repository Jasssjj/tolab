// Import researched facts as PENDING (never published): node scripts/import-facts.js data/imports/wave1-research.json
// Each fact keeps its source URL; a person approves it in admin.html after checking the source.
const fs = require('fs'), crypto = require('crypto');
const { db, tx } = require('../db');
const CATS = ['admission', 'tuition', 'housing', 'residency', 'work', 'scholarships', 'life', 'doctorate', 'recognition'];
const file = process.argv[2];
if (!file) { console.error('usage: node scripts/import-facts.js <file.json>'); process.exit(1); }
const items = JSON.parse(fs.readFileSync(file, 'utf8')).items || [];
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const srcs = db.prepare('SELECT id,url FROM sources').all();
const ins = db.prepare(`INSERT OR IGNORE INTO facts (country,category,text,source_id,source_url,confidence,status,origin,fingerprint) VALUES (?,?,?,?,?,'auto','pending','auto',?)`);
let added = 0, skipped = 0;
tx(() => {
  for (const it of items) {
    const ok = /^[A-Z]{2}$/.test(it.country) && CATS.includes(it.category) && it.text && it.text.en && /^https?:\/\//.test(it.source_url || '') && db.prepare('SELECT 1 FROM countries WHERE code=?').get(it.country);
    if (!ok) { skipped++; continue; }
    const h = hostOf(it.source_url);
    const norm = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '').toLowerCase();
    const nu = norm(it.source_url);
    // exact page first, then a source whose page is a prefix of this URL; never match on host alone (it labelled Türkiye facts with the Ireland page)
    const src = srcs.find((s) => norm(s.url) === nu) || srcs.find((s) => nu.startsWith(norm(s.url) + '/'));
    const fp = 'imp:' + crypto.createHash('sha1').update(it.country + it.category + it.source_url + it.text.en).digest('hex');
    added += Number(ins.run(it.country, it.category, JSON.stringify(it.text), src ? src.id : null, it.source_url, fp).changes);
  }
});
console.log(JSON.stringify({ file, total: items.length, added, skipped_or_duplicate: items.length - added }));
