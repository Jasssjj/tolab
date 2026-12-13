// Future jobs and demand per major (research of 29 Nov 2026).
// SOURCE: U.S. Bureau of Labor Statistics, Employment Projections 2025–35 / Occupational Outlook Handbook (released 27 Aug 2026).
// These are UNITED STATES national projections – they are NOT forecasts for the student's own country. A major not listed is "not documented yet".
// growth = projected % change in employment 2025–35; jobs = employment 2025; change = projected numeric change; openings = projected openings per year (growth + replacement).
const B = 'https://www.bls.gov/ooh/';
const O = (title, growth, jobs, change, openings, path) => ({ title, growth, jobs, change, openings: openings || null, url: B + path });
const baseline = { growth: 3.5, url: 'https://www.bls.gov/opub/ted/2026/total-employment-projected-to-grow-3-5-percent-between-2025-and-2035.htm' };
const careers = {
  medicine: [O({ en: 'Physicians and surgeons', ar: 'الأطباء والجراحون' }, 4, 862800, 31300, null, 'healthcare/physicians-and-surgeons.htm')],
  'computer-science': [
    O({ en: 'Software developers, QA analysts and testers', ar: 'مطوّرو البرمجيات ومحلّلو ضمان الجودة والمختبِرون' }, 10, 1905400, 185400, 106100, 'computer-and-information-technology/software-developers.htm'),
    O({ en: 'Computer programmers', ar: 'مبرمجو الحاسوب' }, -7, 110800, -8100, 4400, 'computer-and-information-technology/computer-programmers.htm')],
  nursing: [
    O({ en: 'Registered nurses', ar: 'الممرضون المسجّلون' }, 6, 3465400, 194700, 180800, 'healthcare/registered-nurses.htm'),
    O({ en: 'Nurse practitioners, nurse midwives and nurse anesthetists', ar: 'الممرضون الممارسون والقابلات التمريضيون وممرضو التخدير' }, 36, 399000, 144000, null, 'healthcare/nurse-anesthetists-nurse-midwives-and-nurse-practitioners.htm')],
  pharmacy: [O({ en: 'Pharmacists', ar: 'الصيادلة' }, 5, 325200, 17100, 12500, 'healthcare/pharmacists.htm')],
  dentistry: [
    O({ en: 'Dentists', ar: 'أطباء الأسنان' }, 6, 161400, 9000, null, 'healthcare/dentists.htm'),
    O({ en: 'Dental hygienists', ar: 'أخصائيو صحة الفم والأسنان' }, 8, 225300, 17900, null, 'healthcare/dental-hygienists.htm')],
  'data-science': [O({ en: 'Data scientists', ar: 'علماء البيانات' }, 35, 275600, 95400, 24800, 'math/data-scientists.htm')],
  'civil-engineering': [O({ en: 'Civil engineers', ar: 'المهندسون المدنيون' }, 6, 380600, 24500, null, 'architecture-and-engineering/civil-engineers.htm')],
  law: [O({ en: 'Lawyers', ar: 'المحامون' }, 5, 863700, 40600, null, 'legal/lawyers.htm')],
  'accounting-finance': [
    O({ en: 'Accountants and auditors', ar: 'المحاسبون والمدقّقون' }, 5, 1595200, 79400, 115300, 'business-and-financial/accountants-and-auditors.htm'),
    O({ en: 'Financial analysts', ar: 'المحلّلون الماليون' }, 7, 443100, 32000, null, 'business-and-financial/financial-analysts.htm'),
    O({ en: 'Bookkeeping, accounting and auditing clerks', ar: 'كتبة مسك الدفاتر والمحاسبة والتدقيق' }, -6, 1532400, -85600, null, 'office-and-administrative-support/bookkeeping-accounting-and-auditing-clerks.htm')],

  // ---- added 30 Nov 2026 (same source and period; each row copied from the BLS OOH Quick Facts of that occupation) ----
  'electrical-engineering': [O({ en: 'Electrical and electronics engineers', ar: 'مهندسو الكهرباء والإلكترونيات' }, 8, 297900, 23400, 17500, 'architecture-and-engineering/electrical-and-electronics-engineers.htm')],
  'mechanical-engineering': [O({ en: 'Mechanical engineers', ar: 'المهندسون الميكانيكيون' }, 11, 298500, 33500, null, 'architecture-and-engineering/mechanical-engineers.htm')],
  architecture: [O({ en: 'Architects', ar: 'المهندسون المعماريون' }, 4, 124600, 5300, null, 'architecture-and-engineering/architects.htm')],
  business: [
    O({ en: 'Management analysts', ar: 'محلّلو الإدارة' }, 10, 1077100, 109200, 94100, 'business-and-financial/management-analysts.htm'),
    O({ en: 'Project management specialists', ar: 'أخصائيو إدارة المشاريع' }, 7, 1094300, 73200, null, 'business-and-financial/project-management-specialists.htm')],
  economics: [O({ en: 'Economists', ar: 'الاقتصاديون' }, 5, 18600, 900, null, 'life-physical-and-social-science/economists.htm')],
  psychology: [O({ en: 'Psychologists', ar: 'علماء النفس' }, 6, 209400, 11600, null, 'life-physical-and-social-science/psychologists.htm')],
  education: [
    O({ en: 'High school teachers', ar: 'معلمو المرحلة الثانوية' }, 0, 1087500, -2500, 63500, 'education-training-and-library/high-school-teachers.htm'),
    O({ en: 'Kindergarten and elementary school teachers', ar: 'معلمو رياض الأطفال والمرحلة الابتدائية' }, 0, 1530500, -6100, null, 'education-training-and-library/kindergarten-and-elementary-school-teachers.htm')],
  physics: [O({ en: 'Physicists and astronomers', ar: 'الفيزيائيون وعلماء الفلك' }, 7, 25600, 1900, null, 'life-physical-and-social-science/physicists-and-astronomers.htm')],
  chemistry: [O({ en: 'Chemists and materials scientists', ar: 'الكيميائيون وعلماء المواد' }, 7, 93500, 6200, null, 'life-physical-and-social-science/chemists-and-materials-scientists.htm')],
  'environmental-science': [O({ en: 'Environmental scientists and specialists', ar: 'علماء البيئة والمتخصصون فيها' }, 6, 93400, 5700, null, 'life-physical-and-social-science/environmental-scientists-and-specialists.htm')],
  veterinary: [O({ en: 'Veterinarians', ar: 'الأطباء البيطريون' }, 9, 91100, 8600, 3100, 'healthcare/veterinarians.htm')],
  'public-health': [O({ en: 'Epidemiologists', ar: 'علماء الأوبئة' }, 19, 12800, 2400, null, 'life-physical-and-social-science/epidemiologists.htm')],
  aviation: [O({ en: 'Airline and commercial pilots', ar: 'طيارو الخطوط الجوية والطيارون التجاريون' }, 7, 154900, 11300, null, 'transportation-and-material-moving/airline-and-commercial-pilots.htm')],
  'journalism-media': [O({ en: 'News analysts, reporters, and journalists', ar: 'محلّلو الأخبار والمراسلون والصحفيون' }, -6, 47100, -2800, 3400, 'media-and-communication/reporters-correspondents-and-broadcast-news-analysts.htm')],
  design: [O({ en: 'Graphic designers', ar: 'مصممو الجرافيك' }, -2, 253100, -4200, null, 'arts-and-design/graphic-designers.htm')],
  languages: [O({ en: 'Interpreters and translators', ar: 'المترجمون الفوريون والتحريريون' }, 2, 73900, 1500, null, 'media-and-communication/interpreters-and-translators.htm')],
  mathematics: [O({ en: 'Operations research analysts', ar: 'محلّلو بحوث العمليات' }, 12, 113100, 13500, null, 'math/operations-research-analysts.htm')],
  // Added 1 Dec 2026 (Step 2). Same source and period (2025–35); read from each OOH profile's Quick Facts / projections table.
  'political-science': [O({ en: 'Political scientists', ar: 'علماء السياسة' }, -2, 6100, -100, null, 'life-physical-and-social-science/political-scientists.htm')],
  'international-relations': [O({ en: 'Political scientists', ar: 'علماء السياسة' }, -2, 6100, -100, null, 'life-physical-and-social-science/political-scientists.htm')],
  sociology: [O({ en: 'Sociologists', ar: 'علماء الاجتماع' }, 3.6, 3400, 100, null, 'life-physical-and-social-science/sociologists.htm')],
  history: [O({ en: 'Historians', ar: 'المؤرّخون' }, 3, 3800, 100, null, 'life-physical-and-social-science/historians.htm')],
  agriculture: [O({ en: 'Agricultural and food scientists', ar: 'علماء الزراعة والغذاء' }, 6, 37400, 2400, null, 'life-physical-and-social-science/agricultural-and-food-scientists.htm')],
  'tourism-hospitality': [O({ en: 'Lodging managers', ar: 'مديرو الفنادق والإقامة' }, 4, 54800, 2100, 5500, 'management/lodging-managers.htm')],
  biology: [
    O({ en: 'Zoologists and wildlife biologists', ar: 'علماء الحيوان والأحياء البرية' }, 4, 19500, 700, 1400, 'life-physical-and-social-science/zoologists-and-wildlife-biologists.htm'),
    O({ en: 'Biochemists and biophysicists', ar: 'الكيميائيون الحيويون والفيزيائيون الحيويون' }, 12, 35200, 4300, null, 'life-physical-and-social-science/biochemists-and-biophysicists.htm')],
  'security-studies': [
    O({ en: 'Police and detectives', ar: 'رجال الشرطة والمحققون' }, 3, 824200, 24200, 60100, 'protective-service/police-and-detectives.htm'),
    O({ en: 'Private detectives and investigators', ar: 'المحققون والمستعلمون الخاصون' }, 5, 39500, 2200, null, 'protective-service/private-detectives-and-investigators.htm')],
};
module.exports = { careers, baseline, region: 'US', period: '2025–35', source: { en: 'U.S. Bureau of Labor Statistics – Occupational Outlook Handbook', ar: 'مكتب إحصاءات العمل الأمريكي (BLS) – دليل التوقعات المهنية' } };
