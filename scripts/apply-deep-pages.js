// Merges collector/deep-pages.json (source id -> specific official pages) into sources.crawl_urls. Idempotent.
const fs = require('fs'), path = require('path');
const { db } = require('../db');
function applyDeepPages() {
  const map = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'collector', 'deep-pages.json'), 'utf8'));
  let touched = 0;
  for (const [id, urls] of Object.entries(map)) {
    const s = db.prepare('SELECT crawl_urls FROM sources WHERE id=?').get(id);
    if (!s) continue;
    const cur = JSON.parse(s.crawl_urls || '[]');
    const merged = [...new Set([...cur, ...urls])];
    if (merged.length !== cur.length) { db.prepare('UPDATE sources SET crawl_urls=? WHERE id=?').run(JSON.stringify(merged), id); touched++; }
  }
  return touched;
}
module.exports = { applyDeepPages };
if (require.main === module) console.log('sources updated:', applyDeepPages());
