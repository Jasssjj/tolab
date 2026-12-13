// Batch 3 (research of 29 Nov 2026): degree recognition / equivalence. Only what the cited official pages state.
// confidence 'auto' = gathered from the cited page, NOT yet checked by an editor. Countries not listed here are deliberately empty.
const sources = [
  { id: 'uk-enic', type: 'government', name: 'UK ENIC – national agency for recognising international qualifications', url: 'https://www.enic.org.uk/our-role/about', country: 'GB', language: 'en', trust: 5 },
  { id: 'moheri-equivalency', type: 'government', name: 'Oman – Ministry of Higher Education, Research and Innovation: certificate equivalency e-service', url: 'https://eservices.moheri.gov.om/Student/beforeBundleStdRegstration.aspx', country: 'OM', language: 'en', trust: 5 },
  { id: 'moheri-abroad', type: 'government', name: 'Oman – MoHERI: recommended institutions abroad', url: 'https://eservices.moheri.gov.om/Student/FindExtUniversity.aspx', country: 'OM', language: 'en', trust: 5 },
  { id: 'es-naric', type: 'government', name: 'Spain – Ministry of Science, Innovation and Universities: ENIC-NARIC', url: 'https://www.ciencia.gob.es/en/Universidades/NARIC.html', country: 'ES', language: 'en', trust: 5 },
];
const F = (country, source, en, ar) => ({ country, category: 'recognition', source, source_url: sources.find((s) => s.id === source).url, text: { en, ar } });
const facts = [
  F('GB', 'uk-enic',
    'UK ENIC is the designated United Kingdom national agency for the recognition and comparison of international qualifications and skills, acting on behalf of the UK Government. It is part of the ENIC-NARIC network.',
    'UK ENIC هي الجهة الوطنية المعيَّنة في المملكة المتحدة للاعتراف بالمؤهلات والمهارات الدولية ومقارنتها، وتعمل نيابةً عن الحكومة البريطانية، وهي عضو في شبكة ENIC-NARIC.'),
  F('OM', 'moheri-equivalency',
    'The Ministry of Higher Education, Research and Innovation provides an electronic service for the equivalency of academic qualifications issued outside Oman. A separate request is submitted for each qualification. The service covers university-level certificates (after secondary school) and does not cover professional certificates or training courses.',
    'تقدّم وزارة التعليم العالي والبحث العلمي والابتكار خدمة إلكترونية لمعادلة المؤهلات الأكاديمية الصادرة من خارج سلطنة عُمان. يُقدَّم طلب مستقل لكل مؤهل. وتشمل الخدمة الشهادات الجامعية (ما بعد الثانوية) ولا تشمل الشهادات المهنية أو الدورات التدريبية.'),
  F('OM', 'moheri-equivalency',
    'An advanced degree is considered for equivalency only after the preceding degrees have been through equivalency, if they were also issued outside Oman. For some secondary-school certificates, a copy of the Ministry of Education equivalency is also required: this applies to international schools and to certificates issued outside Oman, except those from the GCC countries, Egypt, Iraq, Tunisia and Jordan.',
    'لا يُنظر في معادلة الدرجة العليا إلا بعد معادلة الدرجات السابقة لها إذا كانت صادرة من خارج السلطنة أيضاً. ويُشترط في بعض الحالات إرفاق معادلة شهادة الثانوية من وزارة التربية والتعليم، وذلك لشهادات المدارس الدولية والشهادات الصادرة من خارج السلطنة، عدا الصادرة من دول مجلس التعاون الخليجي ومصر والعراق وتونس والأردن.'),
  F('OM', 'moheri-abroad',
    'The Qualification Equivalency and Recognition Department of the Ministry recommends non-Omani institutions in other countries and is responsible for the equivalency of qualifications of students who study outside Oman. Its list of institutions is published on the Ministry e-services site.',
    'دائرة معادلة المؤهلات والاعتراف بها في الوزارة هي الجهة التي توصي بالمؤسسات التعليمية غير العُمانية في دول العالم، وهي المسؤولة عن معادلة مؤهلات الطلاب الدارسين خارج السلطنة. وتُنشر قائمة المؤسسات في موقع الخدمات الإلكترونية للوزارة.'),
  F('ES', 'es-naric',
    'Spain’s NARIC centre is attached to the National Office for Academic and Professional Recognition of Foreign University Diplomas, within the Ministry of Science, Innovation and Universities. It belongs to the ENIC-NARIC network.',
    'مركز NARIC في إسبانيا تابع للمكتب الوطني للاعتراف الأكاديمي والمهني بالشهادات الجامعية الأجنبية في وزارة العلوم والابتكار والجامعات، وهو عضو في شبكة ENIC-NARIC.'),
];
module.exports = { sources, facts, ensureCountries: ['OM'] };
