// Rule-based advisor: understands a question (country, topic, major) and answers ONLY with published facts.
// It never generates text of its own about admission rules: no match means "not documented yet".
const { parse } = require('./i18n');

const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[ً-ٰٟ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

const ALIASES = {
  GB: ['uk', 'u.k', 'britain', 'england', 'scotland', 'بريطانيا', 'انجلترا', 'المملكه المتحده', 'angleterre', 'royaume-uni', 'inglaterra', 'reino unido', '英国', 'यूके'],
  US: ['usa', 'u.s', 'america', 'امريكا', 'الولايات المتحده', 'etats-unis', 'états-unis', 'ee.uu', 'estados unidos', '美国', 'अमेरिका'],
  AE: ['uae', 'emirates', 'الامارات'], IE: ['ايرلندا', 'ارلندا', 'irlande', 'irland', 'irlanda', '爱尔兰', 'आयरलैंड'],
  AU: ['استراليا', 'australie', 'australien', '澳大利亚', 'ऑस्ट्रेलिया'], CA: ['كندا', 'kanada', 'canadá', '加拿大', 'कनाडा'],
  DE: ['المانيا', 'allemagne', 'alemania', '德国', 'जर्मनी'], FR: ['فرنسا', 'frankreich', 'francia', '法国', 'फ्रांस'],
  ES: ['اسبانيا', 'espagne', 'spanien', 'españa', '西班牙', 'स्पेन'], CN: ['الصين', 'chine', 'china', '中国', 'चीन'],
  IN: ['الهند', 'inde', 'indien', 'india', '印度', 'भारत'], MY: ['ماليزيا', 'malaisie', 'malaysia', 'malasia', '马来西亚', 'मलेशिया'],
};
const CATS = {
  admission: ['admission', 'admit', 'accept', 'requirement', 'apply', 'application', 'eligib', 'قبول', 'تقديم', 'شروط', 'يقبل', 'تقبل', 'admission', 'zulassung', 'admisión', 'inscription', '录取', '入学', 'प्रवेश'],
  tuition: ['tuition', 'fee', 'cost', 'price', 'afford', 'رسوم', 'تكلف', 'تكاليف', 'اقساط', 'frais', 'coût', 'gebühr', 'kosten', 'tasas', 'costo', '学费', '费用', 'शुल्क'],
  housing: ['housing', 'accommodation', 'dorm', 'rent', 'سكن', 'ايجار', 'logement', 'wohn', 'alojamiento', '住宿', 'आवास'],
  residency: ['residen', 'visa', 'permit', 'stay', 'اقامه', 'تاشيره', 'فيزا', 'séjour', 'aufenthalt', 'residencia', '签证', '居留', 'वीज़ा'],
  work: ['work', 'job', 'employ', 'part-time', 'عمل', 'وظيف', 'travail', 'arbeit', 'trabajo', '工作', 'काम'],
  scholarships: ['scholarship', 'grant', 'funding', 'bursary', 'بعثه', 'منحه', 'منح', 'بعثات', 'bourse', 'stipendium', 'beca', '奖学金', 'छात्रवृत्ति'],
  doctorate: ['phd', 'ph.d', 'doctorate', 'doctoral', 'دكتوراه', 'دكتوراة', 'doctorat', 'promotion', 'doctorado', '博士', 'पीएचडी'],
  recognition: ['recognition', 'recognis', 'recogniz', 'equivalen', 'equivalence', 'validate', 'attest', 'معادله', 'معادلة', 'اعتماد الشهاده', 'équivalence', 'reconnaissance', 'anerkennung', 'homologación', 'convalidación', '学历认证', '学位认证', 'मान्यता', 'समकक्षता'],
  life: ['living', 'cost of living', 'life', 'معيشه', 'حياه', 'vie', 'leben', 'vida', '生活', 'जीवन'],
};
const MAJOR_WORDS = {
  medicine: ['medicine', 'medical', 'doctor', 'طب', 'الطب', 'médecine', 'medizin', 'medicina', '医学', 'चिकित्सा'],
  engineering: ['engineering', 'هندسه', 'ingénierie', 'ingenieur', 'ingeniería', '工程', 'इंजीनियरिंग'],
  'computer-science': ['computer science', 'computing', 'cs', 'حاسب', 'informatique', 'informatik', 'informática', '计算机', 'कंप्यूटर'],
};

// What the person wants to know about a MAJOR (answered by tools, not by country facts).
const INTENTS = {
  demand: ['job', 'jobs', 'demand', 'career', 'employment', 'future', 'outlook', 'وظائف', 'وظيفه', 'سوق العمل', 'الطلب', 'مستقبل', 'فرص عمل', 'emploi', 'débouchés', 'beruf', 'zukunft', 'empleo', 'salidas', '就业', 'रोज़गार'],
  certs: ['certificat', 'certification', 'certified', 'licen', 'cpa', 'pmp', 'شهاده', 'شهادات', 'ترخيص', 'رخصه', 'certification', 'zertifikat', 'certificación', '证书', 'प्रमाणपत्र'],
  classif: ['isced', 'isco', 'esco', 'classification', 'تصنيف', 'classification', 'klassifikation', 'clasificación', '分类', 'वर्गीकरण'],
};
// Short Latin words ("cs", "isco", "job") must match as whole words, otherwise "physics" matches "cs" and "discover" matches "isco".
const has = (q, words) => words.some((w) => { const n = norm(w); return /^[a-z]{1,4}$/.test(n) ? new RegExp(`(^|[^a-z])${n}([^a-z]|$)`).test(q) : q.includes(n); });

// A major's name can be compound ("Accounting & Finance", "المحاسبة والتمويل"): match the whole name and each part.
const SPLIT = /\s*(?:&|,|\/|،|\s+and\s+|\s+et\s+|\s+und\s+|\s+y\s+|与|和|\s+और\s+|\s+و(?=\S))\s*/;
const majorTerms = (name) => Object.values(parse(name)).flatMap((n) => [n, ...String(n).split(SPLIT)]).filter((w) => (/[a-zA-Zء-ي]/.test(w) ? w.length >= 3 : w.length >= 2));
function understand(question, db) {
  const q = norm(question);
  const countries = [];
  for (const c of db.prepare('SELECT code,name FROM countries').all()) {
    const names = [c.code === 'IN' ? '' : c.code.toLowerCase() === 'us' ? '' : '', ...Object.values(parse(c.name)), ...(ALIASES[c.code] || [])].filter(Boolean).map(norm);
    if (names.some((n) => n.length >= 2 && (/^[a-z .]+$/.test(n) ? new RegExp(`(^|[^a-z])${n.replace(/\./g, '\\.')}([^a-z]|$)`).test(q) : q.includes(n)))) countries.push(c.code);
  }
  const categories = Object.keys(CATS).filter((k) => has(q, CATS[k]));
  const majors = db.prepare('SELECT slug,name FROM majors').all().filter((m) => has(q, [...(MAJOR_WORDS[m.slug] || []), ...majorTerms(m.name)])).map((m) => m.slug);
  const intents = Object.keys(INTENTS).filter((k) => has(q, INTENTS[k]));
  return { countries, categories, majors, intents };
}

module.exports = { understand, norm };
