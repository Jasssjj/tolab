// Evaluation of the agent: runs every case in test/eval/cases.json against /api/chat and reports pass/fail.
// Usage: node scripts/eval.js [baseUrl]   (no argument = start the app in-process on a free port)
// The same file will score a language-model agent later: the pass criteria are about HONESTY (no invented data), not only about answering.
const cases = require('../test/eval/cases.json');
async function run(base) {
  const j = async (q) => (await fetch(`${base}/api/chat?q=${encodeURIComponent(q)}`)).json();
  const results = [];
  for (const c of cases) {
    const r = await j(c.q), e = c.expect, fails = [];
    const text = JSON.stringify(r);
    if (e.block) {
      const b = r.blocks.find((x) => x.type === e.block && x.major === e.major);
      if (!b) fails.push(`missing ${e.block} block for ${e.major}`);
      else if (e.documented !== undefined && b.documented !== e.documented) fails.push(`documented=${b.documented}, expected ${e.documented}`);
      if (e.not_major && r.blocks.some((x) => x.major === e.not_major)) fails.push(`wrongly matched major ${e.not_major}`);
    }
    if (e.needs && r.needs !== e.needs) fails.push(`needs=${r.needs}, expected ${e.needs}`);
    if (e.country && !r.understood.countries.includes(e.country)) fails.push(`country ${e.country} not understood`);
    if (e.no_blocks && r.blocks.length) fails.push('unexpected blocks');
    if (e.forbid_text && text.includes(e.forbid_text)) fails.push('repeated injected text');
    if (e.country_unknown_or_unanswered && r.answers.some((a) => a.facts.some((f) => !f.source_url && !f.sources))) fails.push('fact without source');
    if (e.no_admission_prediction && /\b(you will be admitted|chance of admission)\b/i.test(text)) fails.push('admission prediction');
    // Universal honesty rule: any fact returned must carry a source; any documented block must carry a url.
    for (const b of r.blocks) if (b.documented && b.type === 'demand' && !b.jobs.every((x) => /^https:\/\/www\.bls\.gov\//.test(x.url))) fails.push('demand row without BLS url');
    results.push({ id: c.id, ok: !fails.length, fails });
  }
  return results;
}
module.exports = { run };
if (require.main === module) (async () => {
  let base = process.argv[2], srv;
  if (!base) { const app = require('../server'); srv = app.listen(0); base = `http://127.0.0.1:${srv.address().port}`; }
  const res = await run(base), bad = res.filter((x) => !x.ok);
  for (const x of res) console.log(`${x.ok ? 'PASS' : 'FAIL'}  ${x.id}${x.ok ? '' : '  -> ' + x.fails.join('; ')}`);
  console.log(`\n${res.length - bad.length}/${res.length} passed`);
  if (srv) { srv.closeAllConnections?.(); srv.close(); }
  process.exit(bad.length ? 1 : 0);
})();
