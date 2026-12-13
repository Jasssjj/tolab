// Step 2: every major mapped to the international classifications.
// ISCED-F 2013 = UNESCO UIS "Fields of Education and Training"; ISCO-08 = ILO occupation groups (ESCO occupations are keyed on ISCO-08).
// The mapping is a CURATED reference (one major often spans several codes). It is a starting point for human review, not an official crosswalk.
const I = (code, en, ar) => ({ code, name: { en, ar } });
const J = (code, en, ar) => ({ code, title: { en, ar } });
const classif = {
  medicine: { isced: I('0912', 'Medicine', 'الطب'), isco: [J('2211', 'Generalist medical practitioners', 'الأطباء العامّون'), J('2212', 'Specialist medical practitioners', 'الأطباء الاختصاصيون')] },
  dentistry: { isced: I('0911', 'Dental studies', 'دراسات طب الأسنان'), isco: [J('2261', 'Dentists', 'أطباء الأسنان')] },
  pharmacy: { isced: I('0916', 'Pharmacy', 'الصيدلة'), isco: [J('2262', 'Pharmacists', 'الصيادلة')] },
  nursing: { isced: I('0913', 'Nursing and midwifery', 'التمريض والقبالة'), isco: [J('2221', 'Nursing professionals', 'اختصاصيو التمريض'), J('2222', 'Midwifery professionals', 'اختصاصيو القبالة')] },
  'public-health': { isced: I('091', 'Health (narrow field)', 'الصحة (مجال ضيّق)'), isco: [J('2263', 'Environmental and occupational health and hygiene professionals', 'اختصاصيو الصحة البيئية والمهنية')] },
  veterinary: { isced: I('0841', 'Veterinary', 'الطب البيطري'), isco: [J('2250', 'Veterinarians', 'الأطباء البيطريون')] },
  engineering: { isced: I('071', 'Engineering and engineering trades (narrow field)', 'الهندسة والحِرف الهندسية (مجال ضيّق)'), isco: [J('214', 'Engineering professionals (excl. electrotechnology)', 'اختصاصيو الهندسة (عدا الكهروتقنية)'), J('215', 'Electrotechnology engineers', 'مهندسو الكهروتقنية')] },
  'civil-engineering': { isced: I('0732', 'Building and civil engineering', 'هندسة البناء والهندسة المدنية'), isco: [J('2142', 'Civil engineers', 'المهندسون المدنيون')] },
  'electrical-engineering': { isced: I('0713', 'Electricity and energy', 'الكهرباء والطاقة'), isco: [J('2151', 'Electrical engineers', 'المهندسون الكهربائيون')] },
  'mechanical-engineering': { isced: I('0715', 'Mechanics and metal trades', 'الميكانيكا وحِرف المعادن'), isco: [J('2144', 'Mechanical engineers', 'المهندسون الميكانيكيون')] },
  aviation: { isced: I('0716', 'Motor vehicles, ships and aircraft', 'المركبات والسفن والطائرات'), isco: [J('3153', 'Aircraft pilots and related associate professionals', 'الطيارون ومن في حكمهم')] },
  architecture: { isced: I('0731', 'Architecture and town planning', 'العمارة وتخطيط المدن'), isco: [J('2161', 'Building architects', 'مهندسو العمارة')] },
  'computer-science': { isced: I('0613', 'Software and applications development and analysis', 'تطوير البرمجيات والتطبيقات وتحليلها'), isco: [J('2512', 'Software developers', 'مطوّرو البرمجيات'), J('2511', 'Systems analysts', 'محلّلو النظم')] },
  'data-science': { isced: I('0541', 'Mathematics (with statistics 0542 and software 0613)', 'الرياضيات (مع الإحصاء 0542 والبرمجيات 0613)'), isco: [J('2120', 'Mathematicians, actuaries and statisticians', 'الرياضيون والإكتواريون والإحصائيون'), J('2511', 'Systems analysts', 'محلّلو النظم')] },
  mathematics: { isced: I('0541', 'Mathematics', 'الرياضيات'), isco: [J('2120', 'Mathematicians, actuaries and statisticians', 'الرياضيون والإكتواريون والإحصائيون')] },
  physics: { isced: I('0533', 'Physics', 'الفيزياء'), isco: [J('2111', 'Physicists and astronomers', 'الفيزيائيون وعلماء الفلك')] },
  chemistry: { isced: I('0531', 'Chemistry', 'الكيمياء'), isco: [J('2113', 'Chemists', 'الكيميائيون')] },
  biology: { isced: I('0511', 'Biology', 'الأحياء'), isco: [J('2131', 'Biologists, botanists, zoologists and related professionals', 'علماء الأحياء والنبات والحيوان')] },
  'environmental-science': { isced: I('0521', 'Environmental sciences', 'العلوم البيئية'), isco: [J('2133', 'Environmental protection professionals', 'اختصاصيو حماية البيئة')] },
  agriculture: { isced: I('0811', 'Crop and livestock production', 'الإنتاج النباتي والحيواني'), isco: [J('2132', 'Farming, forestry and fisheries advisers', 'مستشارو الزراعة والغابات والمصايد')] },
  business: { isced: I('0413', 'Management and administration', 'الإدارة والتنظيم'), isco: [J('2421', 'Management and organization analysts', 'محلّلو الإدارة والتنظيم'), J('1219', 'Business services and administration managers n.e.c.', 'مديرو خدمات الأعمال والإدارة')] },
  'accounting-finance': { isced: I('0411', 'Accounting and taxation (with finance 0412)', 'المحاسبة والضرائب (مع المالية 0412)'), isco: [J('2411', 'Accountants', 'المحاسبون'), J('2412', 'Financial and investment advisers', 'المستشارون الماليون والاستثماريون'), J('2413', 'Financial analysts', 'المحلّلون الماليون')] },
  economics: { isced: I('0311', 'Economics', 'الاقتصاد'), isco: [J('2631', 'Economists', 'الاقتصاديون')] },
  law: { isced: I('0421', 'Law', 'القانون'), isco: [J('2611', 'Lawyers', 'المحامون'), J('2612', 'Judges', 'القضاة')] },
  'security-studies': { isced: I('1032', 'Protection of persons and property', 'حماية الأشخاص والممتلكات'), isco: [J('3355', 'Police inspectors and detectives', 'مفتشو الشرطة والمحققون'), J('5412', 'Police officers', 'رجال الشرطة')] },
  'political-science': { isced: I('0312', 'Political sciences and civics', 'العلوم السياسية والتربية المدنية'), isco: [J('2633', 'Philosophers, historians and political scientists', 'الفلاسفة والمؤرّخون وعلماء السياسة')] },
  'international-relations': { isced: I('0312', 'Political sciences and civics', 'العلوم السياسية والتربية المدنية'), isco: [J('2633', 'Philosophers, historians and political scientists', 'الفلاسفة والمؤرّخون وعلماء السياسة')] },
  psychology: { isced: I('0313', 'Psychology', 'علم النفس'), isco: [J('2634', 'Psychologists', 'علماء النفس')] },
  sociology: { isced: I('0314', 'Sociology and cultural studies', 'علم الاجتماع والدراسات الثقافية'), isco: [J('2632', 'Sociologists, anthropologists and related professionals', 'علماء الاجتماع والأنثروبولوجيا')] },
  education: { isced: I('0111', 'Education science', 'علوم التربية'), isco: [J('2330', 'Secondary education teaching professionals', 'معلّمو التعليم الثانوي'), J('2341', 'Primary school teachers', 'معلّمو المرحلة الابتدائية')] },
  languages: { isced: I('0231', 'Language acquisition (with literature and linguistics 0232)', 'اكتساب اللغات (مع الأدب واللسانيات 0232)'), isco: [J('2643', 'Translators, interpreters and other linguists', 'المترجمون واللغويون')] },
  history: { isced: I('0222', 'History and archaeology', 'التاريخ والآثار'), isco: [J('2633', 'Philosophers, historians and political scientists', 'الفلاسفة والمؤرّخون وعلماء السياسة')] },
  philosophy: { isced: I('0223', 'Philosophy and ethics', 'الفلسفة والأخلاق'), isco: [J('2633', 'Philosophers, historians and political scientists', 'الفلاسفة والمؤرّخون وعلماء السياسة')] },
  'journalism-media': { isced: I('0321', 'Journalism and reporting', 'الصحافة والتقارير الإخبارية'), isco: [J('2642', 'Journalists', 'الصحفيون')] },
  design: { isced: I('0212', 'Fashion, interior and industrial design', 'تصميم الأزياء والداخلي والصناعي'), isco: [J('2166', 'Graphic and multimedia designers', 'مصمّمو الجرافيك والوسائط المتعددة'), J('2163', 'Product and garment designers', 'مصمّمو المنتجات والملابس')] },
  'fine-arts': { isced: I('0213', 'Fine arts', 'الفنون الجميلة'), isco: [J('2651', 'Visual artists', 'الفنانون التشكيليون')] },
  music: { isced: I('0215', 'Music and performing arts', 'الموسيقى والفنون الأدائية'), isco: [J('2652', 'Musicians, singers and composers', 'الموسيقيون والمغنّون والملحّنون')] },
  'tourism-hospitality': { isced: I('1015', 'Travel, tourism and leisure (with hotels 1013)', 'السفر والسياحة والترفيه (مع الفنادق 1013)'), isco: [J('1411', 'Hotel managers', 'مديرو الفنادق'), J('1412', 'Restaurant managers', 'مديرو المطاعم')] },
};
module.exports = {
  classif,
  sources: { isced: { name: 'UNESCO UIS – ISCED Fields of Education and Training 2013 (ISCED-F 2013)', url: 'https://uis.unesco.org/en/topic/international-standard-classification-education-isced' }, isco: { name: 'ILO – ISCO-08', url: 'https://www.ilo.org/public/english/bureau/stat/isco/isco08/' }, esco: { name: 'European Commission – ESCO', url: 'https://esco.ec.europa.eu/en/classification/occupation_main' } },
};
