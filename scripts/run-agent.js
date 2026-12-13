// Usage: node scripts/run-agent.js <a1..a7|all>
// Runs the collector over the active sources owned by an agent; results go to the PENDING review queue only.
const { db } = require('../db');
const { AGENTS, agentFor } = require('../lib/agents');
const { collectSource } = require('../collector/index');
const { applyDeepPages } = require('./apply-deep-pages');
const { closeBrowser } = require('../collector/browser');

async function runAgent(a) {
  const srcs = db.prepare('SELECT * FROM sources WHERE active=1 AND country IS NOT NULL').all().filter((s) => agentFor(s.country).id === a.id);
  const t = { sources: srcs.length, pages: 0, new_facts: 0, failed: 0 };
  for (const s of srcs) { const r = await collectSource(s); if (process.argv.includes('--verbose')) console.log('  ', s.id, JSON.stringify({ pages: r.pages, unchanged: r.unchanged, rendered: r.rendered || 0, paragraphs: r.paragraphs, candidates: r.candidates, new: r.newFacts, failed: r.failed.map((f) => f.reason) })); t.pages += r.pages; t.new_facts += r.newFacts; t.failed += r.failed.length; }
  db.prepare('INSERT INTO agent_runs (agent,sources,pages,new_facts,failed) VALUES (?,?,?,?,?)').run(a.id, t.sources, t.pages, t.new_facts, t.failed);
  return { agent: a.id, ...t };
}
module.exports = { runAgent };
if (require.main === module) {
  const arg = process.argv.find((a, i) => i >= 2 && !a.startsWith('--')) || 'all';
  const list = arg === 'all' ? AGENTS : AGENTS.filter((a) => a.id === arg);
  (async () => { applyDeepPages(); for (const a of list) console.log(await runAgent(a)); await closeBrowser(); })();
}
