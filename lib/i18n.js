// Shared language helpers. Content fields are stored as JSON objects keyed by language code.
const LANGS = ['en', 'ar', 'fr', 'de', 'es', 'zh', 'hi'];
const RTL = new Set(['ar']);

function parse(v) {
  if (v == null) return {};
  if (typeof v === 'object') return v;
  try { return JSON.parse(v); } catch { return { en: String(v) }; }
}

// Returns the best available text: requested language -> English -> any language.
function pick(v, lang) {
  const o = parse(v);
  if (o[lang]) return { text: o[lang], lang };
  if (o.en) return { text: o.en, lang: 'en' };
  const k = Object.keys(o)[0];
  return k ? { text: o[k], lang: k } : { text: '', lang: null };
}

function normLang(l) {
  l = String(l || '').toLowerCase().slice(0, 2);
  return LANGS.includes(l) ? l : 'en';
}

module.exports = { LANGS, RTL, parse, pick, normLang };
