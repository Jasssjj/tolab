// News, QS rankings and cost tiers. Every item carries its source URL; nothing here is invented.
const T = (en, ar) => ({ en, ar });
const news = [
  { id: 1, country: 'GB', kind: 'decision', published_at: '2026-09-03',
    title: T('UK: higher Student visa funds from 30 November 2026', 'بريطانيا: رفع مبلغ المعيشة المطلوب لتأشيرة الطالب من 30 نوفمبر 2026'),
    summary: T('Applications made on or after 30 November 2026 must show £1,570 per month in London and £1,203 per month outside London, up to 9 months.', 'الطلبات المقدَّمة من 30 نوفمبر 2026 فصاعداً يجب أن تُثبت 1,570 جنيهاً شهرياً في لندن و1,203 خارجها، لمدة تصل إلى 9 أشهر.'),
    url: 'https://www.ukcisa.org.uk/news/student-update-changes-to-the-immigration-rules-september-2026/', source_name: 'UKCISA', severity: 'urgent', effective_date: '2026-11-30', expires_at: '2026-11-30' },
  { id: 2, country: 'GB', kind: 'decision', published_at: '2026-09-03', severity: 'important',
    title: T('UK rejoins Erasmus+ in 2027', 'بريطانيا تعود إلى برنامج إيراسموس+ في 2027'),
    summary: T('UKCISA notes the UK is rejoining Erasmus+ in 2027 and that the Visitor and Student routes are being adjusted accordingly.', 'يشير UKCISA إلى عودة بريطانيا إلى إيراسموس+ في 2027 وتعديل مساري الزائر والطالب تبعاً لذلك.'),
    url: 'https://www.ukcisa.org.uk/news/student-update-changes-to-the-immigration-rules-september-2026/', source_name: 'UKCISA' },
  { id: 3, country: 'US', kind: 'decision', published_at: '2026-07-20', severity: 'important',
    title: T('US: new rule limits student visa duration and changes of study', 'أمريكا: قاعدة جديدة تحدّ مدة تأشيرة الطالب وتغيير الدراسة'),
    summary: T('Reported on 20 July 2026: a rule adds time limits to student visas, bars changing major or transferring in the first year, and cuts the post-study grace period from 60 to 30 days.', 'بحسب تقرير 20 يوليو 2026: قاعدة تضيف حدوداً زمنية لتأشيرة الطالب، وتمنع تغيير التخصص أو النقل في السنة الأولى، وتخفض مهلة المغادرة بعد الدراسة من 60 إلى 30 يوماً.'),
    url: 'https://www.michiganpublic.org/2026-07-20/how-the-trump-administrations-new-rules-could-affect-international-students', source_name: 'Michigan Public / NPR' },
  { id: 4, country: 'CA', kind: 'decision', published_at: '2025-11-25', severity: 'important',
    title: T('Canada: 2026 study permit targets and PAL exemption for master’s/PhD', 'كندا: أهداف تصاريح الدراسة لعام 2026 وإعفاء الماجستير والدكتوراه من خطاب PAL'),
    summary: T('The government announced its 2026 international student targets on 25 November 2025. From 1 January 2026, master’s and doctoral students at public institutions need no provincial attestation letter.', 'أعلنت الحكومة في 25 نوفمبر 2025 أهداف الطلاب الدوليين لعام 2026. ومن 1 يناير 2026 لا يحتاج طلاب الماجستير والدكتوراه في المؤسسات العامة إلى خطاب التصديق الإقليمي.'),
    url: 'https://universityaffairs.ca/news/international-student-visa-permits-what-to-know/', source_name: 'University Affairs' },
  { id: 5, country: 'GB', kind: 'university', published_at: '2026-06-18',
    title: T('University of Manchester ranked 40th in QS World University Rankings 2027', 'جامعة مانشستر في المرتبة 40 عالمياً في تصنيف QS 2027'),
    summary: T('QS published its 2027 world rankings on 18 June 2026; the University of Manchester announced a top-40 place.', 'نشرت QS تصنيفها العالمي 2027 في 18 يونيو 2026، وأعلنت جامعة مانشستر دخولها المراتب الأربعين الأولى.'),
    url: 'https://www.manchester.ac.uk/about/news/university-of-manchester-in-top-40-in-qs-world-university-rankings-2027/', source_name: 'University of Manchester' },
  { id: 6, country: null, kind: 'university', published_at: '2026-06-18',
    title: T('QS World University Rankings 2027: MIT first for the 15th year', 'تصنيف QS العالمي 2027: معهد MIT في الصدارة للعام الخامس عشر'),
    summary: T('QS lists 1,504 institutions, including 98 new entrants, and reports stability at the top with rising challengers from East Asia and the Middle East.', 'يضم التصنيف 1,504 مؤسسة منها 98 جديدة، ويشير إلى استقرار في القمة وصعود جامعات من شرق آسيا والشرق الأوسط.'),
    url: 'https://www.qs.com/insights/qs-world-university-rankings', source_name: 'QS' },
];

// QS World University Rankings 2027 (published 18 June 2026). Subject rankings: add rows with `subject` set via scripts/import-rankings.js.
const QS = 'https://www.qs.com/insights/qs-world-university-rankings';
const rankings = [
  ['GB', 'University College London, University of London', '=8', QS], ['GB', 'University of Edinburgh', '35', QS],
  ['GB', 'University of Manchester', '40', 'https://www.manchester.ac.uk/about/news/university-of-manchester-in-top-40-in-qs-world-university-rankings-2027/'],
  ['CA', 'University of Toronto', '32', QS], ['CA', 'University of British Columbia', '45', QS],
  ['AU', 'University of Melbourne', '=22', QS], ['US', 'University of Michigan - Ann Arbor', '51', QS],
].map(([country, uni_name, rank_text, source_url]) => ({ country, uni_name, system: 'QS', subject: null, rank_text, year: 2027, source_url }));

// Cost tiers, ONLY where a documented fact supports them (see facts for the underlying figures).
const costs = [
  { country: 'DE', tier: 'free', source_id: 'uni-muenster-cost', note: 'Public universities generally charge no tuition (semester contribution only).' },
  { country: 'IE', tier: 'mid', source_id: 'eu-study-ireland', note: 'Non-EU tuition about EUR 9,850-25,500 (medicine higher).' },
  { country: 'CA', tier: 'high', source_id: 'ubc-fees', note: 'Example university: about CAD 51,530-66,678 per year.' },
  { country: 'US', tier: 'high', source_id: 'umich-intl', note: 'Example university: tuition and fees about USD 60,946 per year.' },
];
module.exports = { news, rankings, costs };
