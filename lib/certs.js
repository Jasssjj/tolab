// Professional licences and certifications per major (research of 30 Nov 2026).
// Every row is taken from the page of the body that awards it (see `url`). We summarise in our own words, never decide eligibility,
// and requirements change: the student must check the body's current page. A major not listed is "not documented yet".
// kind: 'licence' = issued by a government licensing authority (state/jurisdiction); 'certification' = awarded by a professional body.
const C = (id, kind, name, body, sum, url) => ({ id, kind, name, body, summary: sum, url });
const CPA = C('cpa', 'licence', { en: 'Certified Public Accountant (CPA)', ar: 'محاسب قانوني أمريكي (CPA)' },
  { en: 'U.S. state boards of accountancy; exam by AICPA/NASBA', ar: 'مجالس المحاسبة في الولايات الأمريكية؛ الاختبار من AICPA وNASBA' },
  { en: 'A licence issued by each U.S. jurisdiction. All candidates pass the four-section Uniform CPA Exam; education and experience rules differ by jurisdiction.',
    ar: 'رخصة تصدرها كل ولاية أمريكية. يجتاز كل مرشح اختبار CPA الموحّد من أربعة أقسام، وتختلف شروط التعليم والخبرة من ولاية إلى أخرى.' },
  'https://www.aicpa-cima.com/resources/toolkit/cpa-exam');
const ACCA = C('acca', 'certification', { en: 'ACCA Qualification', ar: 'مؤهل ACCA' },
  { en: 'Association of Chartered Certified Accountants (ACCA)', ar: 'جمعية المحاسبين القانونيين المعتمدين (ACCA)' },
  { en: 'Exams, an Ethics and Professional Skills module and a practical experience requirement (at least three years); you become an ACCA member on completion.',
    ar: 'اختبارات ووحدة الأخلاقيات والمهارات المهنية ومتطلب خبرة عملية (ثلاث سنوات على الأقل)، وبعد إتمامها تصبح عضواً في ACCA.' },
  'https://www.accaglobal.com/us/en/student/getting-started/acca-qualification-structure.html');
const CFA = C('cfa', 'certification', { en: 'CFA charter', ar: 'شهادة CFA (محلل مالي معتمد)' },
  { en: 'CFA Institute', ar: 'معهد CFA' },
  { en: 'Pass three exam levels and have 4,000 hours of qualifying work experience over at least 36 months, plus references, to use the charter.',
    ar: 'اجتياز ثلاثة مستويات من الاختبار مع 4000 ساعة عمل مؤهِّلة خلال 36 شهراً على الأقل ومراجع مهنية لاستخدام اللقب.' },
  'https://www.cfainstitute.org/programs/cfa-program/charter');
const PE = (m) => C('pe', 'licence', { en: 'Professional Engineer (FE → PE exams)', ar: 'مهندس محترف (اختبارا FE ثم PE)' },
  { en: 'U.S. state licensing boards; exams by NCEES', ar: 'مجالس ترخيص الولايات الأمريكية؛ الاختبارات من NCEES' },
  { en: 'The FE exam is usually the first step for graduates of an accredited engineering degree; the PE exam is for engineers with about four years of experience. Each state board sets its own requirements.',
    ar: 'اختبار FE هو الخطوة الأولى عادةً لخريجي برنامج هندسي معتمد، واختبار PE للمهندسين بخبرة نحو أربع سنوات. وكل مجلس ولاية يضع شروطه.' },
  'https://ncees.org/exams/fe-exam/');
const certs = {
  'accounting-finance': [CPA, ACCA, CFA],
  business: [C('pmp', 'certification', { en: 'Project Management Professional (PMP)', ar: 'محترف إدارة المشاريع (PMP)' },
    { en: 'Project Management Institute (PMI)', ar: 'معهد إدارة المشاريع (PMI)' },
    { en: 'Requires documented experience leading projects, 35 hours of project-management training or CAPM, and passing the exam. PMI announced a new exam and training-hour changes in 2026, so read the current handbook.',
      ar: 'تتطلب خبرة موثّقة في قيادة المشاريع و35 ساعة تدريب في إدارة المشاريع أو شهادة CAPM واجتياز الاختبار. أعلن PMI اختباراً جديداً وتغييراً في ساعات التدريب في 2026، فاقرأ الدليل الحالي.' },
    'https://www.pmi.org/certifications/project-management-pmp'), CFA],
  'computer-science': [C('cissp', 'certification', { en: 'CISSP (cybersecurity)', ar: 'CISSP (الأمن السيبراني)' },
    { en: 'ISC2', ar: 'ISC2' },
    { en: 'Pass the exam and have five years of paid experience in two or more of eight domains; a degree can count for one year. Without the experience you can become an Associate of ISC2 first.',
      ar: 'اجتياز الاختبار مع خمس سنوات خبرة مدفوعة في مجالين أو أكثر من ثمانية مجالات، ويحتسب التعليم الجامعي سنة واحدة. وبلا الخبرة يمكنك أن تصبح «عضواً منتسباً» في ISC2 أولاً.' },
    'https://www.isc2.org/landing/why-cissp')],
  'civil-engineering': [PE()],
  'electrical-engineering': [PE()],
  'mechanical-engineering': [PE()],
  architecture: [C('are', 'licence', { en: 'Architect licence (ARE exam)', ar: 'رخصة مهندس معماري (اختبار ARE)' },
    { en: 'U.S. state licensing boards; exam and experience programme by NCARB', ar: 'مجالس ترخيص الولايات الأمريكية؛ الاختبار وبرنامج الخبرة من NCARB' },
    { en: 'There is no national licence. Typical path: an accredited degree, documented experience (AXP) and passing the six-division ARE; every jurisdiction requires the ARE.',
      ar: 'لا توجد رخصة وطنية. المسار المعتاد: شهادة معتمدة وخبرة موثّقة (AXP) واجتياز اختبار ARE بأقسامه الستة، وتشترطه كل الولايات.' },
    'https://www.ncarb.org/become-architect/earn-license')],
  nursing: [C('nclex', 'licence', { en: 'Nursing licence (NCLEX-RN exam)', ar: 'رخصة التمريض (اختبار NCLEX-RN)' },
    { en: 'U.S. state boards of nursing; exam by NCSBN', ar: 'مجالس التمريض في الولايات الأمريكية؛ الاختبار من NCSBN' },
    { en: 'In most jurisdictions passing the NCLEX-RN is required for licensure, including for internationally educated nurses, who can sit it at some centres abroad.',
      ar: 'في معظم الولايات يشترط اجتياز NCLEX-RN للترخيص، ومنهم الممرضون المتخرجون خارج أمريكا الذين يمكنهم أداؤه في بعض المراكز بالخارج.' },
    'https://www.ncsbn.org/public-files/23_IEN_manual.pdf')],
};
module.exports = { certs, region: 'US' };
