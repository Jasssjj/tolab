// Imports every country (names in 7 languages via Intl.DisplayNames) and the Hipo world-universities list.
// Usage: node scripts/import-world.js [path/to/world_universities_and_domains.json]
// Download the dataset with:
//   curl -o data/world_universities.json https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json
const fs = require('fs');
const path = require('path');
const { db, tx } = require('../db');
const { LANGS } = require('../lib/i18n');

// Codes that Intl knows but are not countries/territories students apply to.
const SKIP = new Set(['AC', 'CP', 'DG', 'EA', 'EU', 'EZ', 'IC', 'QO', 'TA', 'UN', 'XA', 'XB', 'ZZ', 'AQ', 'BV', 'HM', 'TF', 'GS', 'UM', 'SJ']);
const dn = Object.fromEntries(LANGS.map((l) => [l, new Intl.DisplayNames([l], { type: 'region' })]));
const CURRENCY = {};
try {
  const cdn = new Intl.DisplayNames(['en'], { type: 'currency' }); void cdn;
} catch { /* currency not required */ }

function allCountries() {
  const out = [];
  for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
    const code = String.fromCharCode(a, b);
    if (SKIP.has(code)) continue;
    const en = dn.en.of(code);
    if (!en || en === code || /unknown/i.test(en)) continue;
    out.push({ code, name: Object.fromEntries(LANGS.map((l) => [l, dn[l].of(code)])) });
  }
  return out;
}

function run(file) {
  const countries = allCountries();
  let ins = 0;
  tx(() => {
    const has = db.prepare('SELECT 1 FROM countries WHERE code=?');
    const iC = db.prepare('INSERT INTO countries (code,name) VALUES (?,?)');
    for (const c of countries) if (!has.get(c.code)) { iC.run(c.code, JSON.stringify(c.name)); ins++; }
  });
  console.log(`Countries: ${countries.length} known, ${ins} newly added`);

  if (!fs.existsSync(file)) { console.log(`University file not found: ${file} (skipped)`); return; }
  const list = JSON.parse(fs.readFileSync(file, 'utf8'));
  const codes = new Set(countries.map((c) => c.code));
  let added = 0, skipped = 0;
  tx(() => {
    const iU = db.prepare('INSERT OR IGNORE INTO universities (country,name,url) VALUES (?,?,?)');
    for (const u of list) {
      const url = (u.web_pages || [])[0];
      if (!codes.has(u.alpha_two_code) || !u.name || !/^https?:\/\//i.test(url || '')) { skipped++; continue; }
      added += Number(iU.run(u.alpha_two_code, u.name.trim(), url).changes);
    }
  });
  console.log(`Universities: ${added} added, ${skipped} skipped (no valid country/URL)`);
}

if (require.main === module) run(process.argv[2] || path.join(__dirname, '..', 'data', 'world_universities.json'));
module.exports = { run, allCountries };
