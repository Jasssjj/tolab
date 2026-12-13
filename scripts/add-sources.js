// Register official sources for the Arabic-edition target countries so `npm run collect` covers them (idempotent).
const { db } = require('../db');
const S = [
  ['tr-burslari', 'government', 'Türkiye Scholarships (YTB)', 'https://turkiyeburslari.gov.tr/scholarshipsprograms', 'TR', 'en', 5, ['https://turkiyeburslari.gov.tr/scholarshipsprograms']],
  ['eg-study-in-egypt', 'government', 'Study in Egypt (Ministry of Higher Education)', 'https://admission.study-in-egypt.gov.eg', 'EG', 'en', 5, []],
  ['jo-mohe', 'government', 'وزارة التعليم العالي والبحث العلمي الأردنية', 'https://mohe.gov.jo', 'JO', 'ar', 5, []],
];
const ins = db.prepare('INSERT OR IGNORE INTO sources (id,type,name,url,country,language,trust,crawl_urls) VALUES (?,?,?,?,?,?,?,?)');
let n = 0; for (const s of S) n += Number(ins.run(s[0], s[1], s[2], s[3], s[4], s[5], s[6], JSON.stringify(s[7])).changes);
console.log('sources added:', n);
