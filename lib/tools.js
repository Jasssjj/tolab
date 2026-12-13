// The tool layer for the agents. READ-ONLY by design: a tool can look data up, never change it or publish anything.
// Every result carries `documented` so the agent says "not documented yet" instead of guessing.
// The definitions below use the standard JSON-schema tool format, so a language model can be plugged in later without changing this file.
const careers = require('./careers'), certs = require('./certs'), classif = require('./classif');

const definitions = [
  { name: 'get_major_demand', description: 'US job-growth projections (BLS 2025-35) for the occupations linked to a major. Returns documented:false when the major has no sourced data.', input_schema: { type: 'object', properties: { major: { type: 'string', description: 'major slug, e.g. nursing' } }, required: ['major'] } },
  { name: 'get_certifications', description: 'Professional licences and certifications linked to a major, each with the awarding body page. documented:false when none are sourced.', input_schema: { type: 'object', properties: { major: { type: 'string' } }, required: ['major'] } },
  { name: 'get_classification', description: 'ISCED-F 2013 field and ISCO-08 occupation groups for a major (curated reference, not an official crosswalk).', input_schema: { type: 'object', properties: { major: { type: 'string' } }, required: ['major'] } },
];

function execute(name, args = {}) {
  const m = String(args.major || '');
  if (name === 'get_major_demand') { const jobs = careers.careers[m]; return { documented: !!jobs, region: careers.region, period: careers.period, baseline: careers.baseline, jobs: jobs || [] }; }
  if (name === 'get_certifications') { const items = certs.certs[m]; return { documented: !!items, region: certs.region, items: items || [] }; }
  if (name === 'get_classification') { const e = classif.classif[m]; return { documented: !!e, sources: classif.sources, ...(e || {}) }; }
  return { error: 'unknown_tool' };
}
module.exports = { definitions, execute };
