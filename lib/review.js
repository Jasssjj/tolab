// Shared review logic: official-source detection + recorded editor decisions (data/decisions.json).
const fs = require('fs'), path = require('path');
const OFFICIAL = [/(^|\.)gov$/, /(^|\.)gov\.[a-z]{2}$/, /(^|\.)gouv\.[a-z]{2}$/, /(^|\.)europa\.eu$/, /(^|\.)canada\.ca$/, /(^|\.)gc\.ca$/, /(^|\.)scu\.eg$/, /(^|\.)daad\.de$/, /(^|\.)auswaertiges-amt\.de$/, /(^|\.)diplo\.de$/, /(^|\.)campusfrance\.org$/, /(^|\.)baden-wuerttemberg\.de$/, /(^|\.)landtag-bw\.de$/];
const SKIP_URL = [/imi\.gov\.my\/index\.php\/en\/main-services\/visa\/student-pass/, /2022[-_ ]?2023|2022%2F2023/];
const SKIP_TEXT = [/verify before|تحقق قبل|university (page|guidance)|إرشادات جامعية|صفحة جامعة|90%/i];
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const isOfficial = (r) => OFFICIAL.some((re) => re.test(host(r.source_url))) && !SKIP_URL.some((re) => re.test(r.source_url)) && !SKIP_TEXT.some((re) => re.test(r.text || ''));

function planOfficial(db) {
  const rows = db.prepare("SELECT id,country,category,source_url,text FROM facts WHERE status='pending' AND origin='auto'").all();
  const ok = [], kept = [];
  for (const r of rows) (isOfficial(r) ? ok : kept).push({ ...r, h: host(r.source_url) });
  return { ok, kept };
}
function approveOfficial(db) {
  const { ok, kept } = planOfficial(db);
  const u = db.prepare("UPDATE facts SET status='published', confidence='verified', verified_at=datetime('now') WHERE id=? AND status='pending'");
  for (const r of ok) u.run(r.id);
  return { approved: ok.length, kept: kept.length };
}
function repairSources(db) {
  const norm = (u) => String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '').toLowerCase();
  const srcs = db.prepare('SELECT id,url FROM sources').all();
  const rows = db.prepare("SELECT id,source_id,source_url FROM facts WHERE origin='auto' AND source_url IS NOT NULL").all();
  const up = db.prepare('UPDATE facts SET source_id=? WHERE id=?'); let n = 0;
  for (const r of rows) { const nu = norm(r.source_url); const s = srcs.find((x) => norm(x.url) === nu) || srcs.find((x) => nu.startsWith(norm(x.url) + '/')); const id = s ? s.id : null; if (id !== r.source_id) { up.run(id, r.id); n++; } }
  return n;
}
// data/decisions.json: { "reject": [ { "country":"CA", "url":"substring of source_url", "why":"..." } ] }
function applyDecisions(db, file = path.join(__dirname, '..', 'data', 'decisions.json')) {
  if (!fs.existsSync(file)) return 0;
  let d; try { d = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return 0; }
  const rows = db.prepare("SELECT id,country,source_url FROM facts WHERE status='pending'").all();
  const rej = db.prepare("UPDATE facts SET status='rejected' WHERE id=? AND status='pending'");
  let n = 0;
  for (const r of rows) if ((d.reject || []).some((x) => x.country === r.country && r.source_url && r.source_url.includes(x.url))) n += Number(rej.run(r.id).changes);
  return n;
}
module.exports = { repairSources, planOfficial, approveOfficial, applyDecisions, isOfficial };
