// Approve PENDING official-source facts. Dry run by default; apply with --yes.
const { db } = require('../db');
const R = require('../lib/review');
if (process.argv.includes('--yes')) console.log(R.approveOfficial(db));
else { const p = R.planOfficial(db); console.log(p.ok.length + ' would be approved, ' + p.kept.length + ' stay pending'); }
