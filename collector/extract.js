// HTML -> clean paragraphs -> candidate facts (category classification via multilingual keywords).
const cheerio = require('cheerio');
const crypto = require('crypto');

const KEYWORDS = {
  tuition: ['tuition', 'fee', 'fees', 'studiengebühr', 'semesterbeitrag', 'gebühr', 'frais de scolarité', "droits d'inscription", 'tasas', 'matrícula', 'precio', '学费', '费用', 'शुल्क', 'رسوم', 'الرسوم', 'الرسوم الدراسية', 'أقساط'],
  admission: ['admission', 'requirement', 'eligib', 'apply', 'application', 'entry requirement', 'zulassung', 'bewerbung', 'voraussetzung', 'candidature', 'inscription', 'conditions d', 'admisión', 'requisitos', 'solicitud', '入学', '申请', '要求', 'प्रवेश', 'आवेदन', 'القبول', 'شروط', 'التقديم', 'شروط القبول', 'الطلبة الوافدين', 'طلب الالتحاق'],
  housing: ['accommodation', 'housing', 'dormitor', 'residence hall', 'rent', 'wohnheim', 'wohnung', 'unterkunft', 'logement', 'résidence universitaire', 'alojamiento', 'vivienda', 'residencia', '住宿', '宿舍', 'आवास', 'छात्रावास', 'سكن', 'الإيجار'],
  residency: ['visa', 'residence permit', 'residency', 'aufenthaltserlaubnis', 'aufenthalt', 'titre de séjour', 'visado', 'permiso de residencia', '签证', '居留', 'वीज़ा', 'वीजा', 'تأشيرة', 'إقامة', 'الإقامة', 'تصريح إقامة'],
  work: ['part-time', 'work permit', 'working hours', 'work during', 'nebenjob', 'arbeiten', 'travailler', 'job étudiant', 'trabajar', 'trabajo', '兼职', '勤工', 'पार्ट-टाइम', 'العمل'],
  scholarships: ['scholarship', 'bursary', 'stipend', 'grant', 'stipendium', 'bourse', 'beca', '奖学金', 'छात्रवृत्ति', 'منحة', 'منح', 'المنح الدراسية', 'منحة دراسية'],
  life: ['cost of living', 'living costs', 'lebenshaltungskosten', 'coût de la vie', 'costo de vida', 'coste de vida', '生活费', 'जीवन यापन', 'تكاليف المعيشة', 'تكلفة المعيشة'],
};
// Strong single-keyword cues (accepted with only one hit).
const STRONG = new Set(['tuition', 'visa', 'residence permit', 'scholarship', 'cost of living', 'accommodation', '学费', '签证', '奖学金', 'تأشيرة', 'منحة']);

const norm = (s) => s.replace(/\s+/g, ' ').trim();

function paragraphs(html) {
  const $ = cheerio.load(html);
  $('script,style,noscript,nav,footer,header,form,aside,svg').remove();
  const title = norm($('title').first().text()) || null;
  const lang = ($('html').attr('lang') || '').slice(0, 2).toLowerCase() || null;
  const root = $('main').length ? $('main') : $('body');
  const out = [];
  root.find('p, li').each((_, el) => {
    // skip <li> that merely wrap other blocks
    if ($(el).find('p, li').length) return;
    const t = norm($(el).text());
    if (t.length >= 80 && t.length <= 900) out.push(t);
  });
  return { title, lang, paragraphs: [...new Set(out)] };
}

function classify(text) {
  const low = text.toLowerCase();
  let best = null;
  for (const [cat, words] of Object.entries(KEYWORDS)) {
    const hits = words.filter((w) => low.includes(w));
    const strong = hits.some((h) => STRONG.has(h));
    const score = hits.length + (strong ? 1 : 0);
    if ((hits.length >= 2 || strong) && (!best || score > best.score)) best = { category: cat, score };
  }
  return best;
}

const fingerprint = (country, category, text) =>
  crypto.createHash('sha1').update(`${country}|${category}|${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()}`).digest('hex');

const pageHash = (paras) => crypto.createHash('sha1').update(paras.join('\n')).digest('hex');

function extractCandidates(html, { country, defaultLang = 'en' }) {
  const { title, lang, paragraphs: paras } = paragraphs(html);
  const candidates = [];
  for (const p of paras) {
    const c = classify(p);
    if (c) candidates.push({ category: c.category, text: p, score: c.score, fingerprint: fingerprint(country, c.category, p) });
  }
  return { title, lang: lang || defaultLang, hash: pageHash(paras), paragraphs: paras.length, candidates };
}

module.exports = { extractCandidates, classify, paragraphs, fingerprint };
