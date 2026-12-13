// Imports every data/imports/*.json (idempotent: duplicates are skipped).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const dir = path.join(__dirname, '..', 'data', 'imports');
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : [];
// A brand-new database has no countries yet: build it first, otherwise every import is skipped.
const { db } = require('../db');
const root = path.join(__dirname, '..');
const run = (f) => execFileSync(process.execPath, ['--no-warnings', path.join(root, f)], { cwd: root, stdio: 'inherit' });
if (db.prepare('SELECT COUNT(*) n FROM countries').get().n < 100) {
  console.log('new database: building countries and base data first (one time)...');
  run('seed.js'); run('scripts/import-world.js'); run('scripts/add-wave2.js'); run('scripts/apply-deep-pages.js');
  run('scripts/add-sources.js');
}
let added = 0;
for (const f of files) {
  const out = execFileSync(process.execPath, ['--no-warnings', path.join(__dirname, 'import-facts.js'), path.join('data', 'imports', f)], { cwd: path.join(__dirname, '..') }).toString().trim().split('\n').pop();
  try { added += JSON.parse(out).added; } catch {}
}
console.log(`import-all: ${files.length} files, ${added} new facts`);
const fx = require('../lib/review').repairSources(db);
if (fx) console.log(`source links repaired: ${fx}`);
const rj = require('../lib/review').applyDecisions(db);
if (rj) console.log(`decisions: ${rj} outdated/university-page facts rejected`);
