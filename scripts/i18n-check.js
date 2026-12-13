// npm run i18n:check — English (public/i18n*.js) is the master. Reports, per language: missing keys, empty values,
// placeholder mismatches ({a}, {m}...), and values identical to English (possible untranslated copy).
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..', 'public');
const ctx = { window: {}, localStorage: {} }; vm.createContext(ctx);
for (const f of ['i18n.js', 'i18n2.js', 'i18n3.js', 'i18n4.js', 'i18n5.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
const UI = ctx.window.UI, flat = (o, p = '', out = {}) => { for (const [k, v] of Object.entries(o)) { if (v && typeof v === 'object') flat(v, p + k + '.', out); else out[p + k] = String(v); } return out; };
const en = flat(UI.en), ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');
const SAME_OK = /^(QS|EN|DE|FR|ES|ZH|HI|AR|IELTS|TOEFL|DELE|HSK|me\. Student)$/;     // names and codes may stay identical
let problems = 0;
for (const l of Object.keys(UI).filter((x) => x !== 'en')) {
  const t = flat(UI[l]), missing = Object.keys(en).filter((k) => !(k in t)), empty = Object.keys(t).filter((k) => !t[k].trim()),
    mism = Object.keys(en).filter((k) => k in t && ph(en[k]) !== ph(t[k])), same = Object.keys(en).filter((k) => t[k] === en[k] && en[k].length > 3 && !SAME_OK.test(en[k]));
  console.log(`${l}: ${missing.length} missing, ${empty.length} empty, ${mism.length} placeholder mismatches, ${same.length} identical to English`);
  if (missing.length) console.log('   missing:', missing.slice(0, 12).join(', '));
  if (mism.length) console.log('   placeholders:', mism.slice(0, 12).join(', '));
  if (same.length && process.argv.includes('--verbose')) console.log('   same as English:', same.join(', '));
  problems += missing.length + empty.length + mism.length;
}
console.log(problems ? `\n${problems} problem(s).` : '\nAll languages have every English key.'); process.exit(problems ? 1 : 0);
