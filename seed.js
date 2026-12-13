// Sample seed data. Every fact here is marked confidence='sample':
// a starting point that an editor must verify against the linked official source.
const { db, tx } = require('./db');

const S = (id, type, name, url, country, language, trust, crawl = []) =>
  ({ id, type, name, url, country, language, trust, crawl });

const sources = [
  S('daad', 'government', 'DAAD – German Academic Exchange Service', 'https://www.daad.de/en/study-and-research-in-germany/', 'DE', 'en', 5, ['https://www.daad.de/en/study-and-research-in-germany/']),
  S('uni-assist', 'website', 'uni-assist', 'https://www.uni-assist.de/en/', 'DE', 'en', 4),
  S('campus-france', 'government', 'Campus France', 'https://www.campusfrance.org/en', 'FR', 'en', 5, ['https://www.campusfrance.org/en']),
  S('british-council', 'government', 'Study UK – British Council', 'https://study-uk.britishcouncil.org/', 'GB', 'en', 5, ['https://study-uk.britishcouncil.org/']),
  S('ucas', 'website', 'UCAS', 'https://www.ucas.com/', 'GB', 'en', 5),
  S('es-ministerio', 'government', 'Ministerio de Ciencia, Innovación y Universidades (Spain)', 'https://www.universidades.gob.es/', 'ES', 'es', 5),
  S('campus-china', 'government', 'Campus China / CSC', 'https://www.campuschina.org/', 'CN', 'en', 5),
  S('study-in-india', 'government', 'Study in India', 'https://studyinindia.gov.in/', 'IN', 'en', 5),
  S('edu-malaysia', 'government', 'Education Malaysia Global Services', 'https://educationmalaysia.gov.my/', 'MY', 'en', 5),
];

const N = (en, ar, fr, de, es, zh, hi) => ({ en, ar, fr, de, es, zh, hi });

const countries = [
  ['DE', N('Germany', 'ألمانيا', 'Allemagne', 'Deutschland', 'Alemania', '德国', 'जर्मनी'), 'Europe', 'EUR'],
  ['FR', N('France', 'فرنسا', 'France', 'Frankreich', 'Francia', '法国', 'फ़्रांस'), 'Europe', 'EUR'],
  ['GB', N('United Kingdom', 'المملكة المتحدة', 'Royaume-Uni', 'Vereinigtes Königreich', 'Reino Unido', '英国', 'यूनाइटेड किंगडम'), 'Europe', 'GBP'],
  ['ES', N('Spain', 'إسبانيا', 'Espagne', 'Spanien', 'España', '西班牙', 'स्पेन'), 'Europe', 'EUR'],
  ['CN', N('China', 'الصين', 'Chine', 'China', 'China', '中国', 'चीन'), 'Asia', 'CNY'],
  ['IN', N('India', 'الهند', 'Inde', 'Indien', 'India', '印度', 'भारत'), 'Asia', 'INR'],
  ['MY', N('Malaysia', 'ماليزيا', 'Malaisie', 'Malaysia', 'Malasia', '马来西亚', 'मलेशिया'), 'Asia', 'MYR'],
];

const majors = [
  ['medicine', N('Medicine', 'الطب', 'Médecine', 'Medizin', 'Medicina', '医学', 'चिकित्सा'), 'health'],
  ['engineering', N('Engineering', 'الهندسة', 'Ingénierie', 'Ingenieurwesen', 'Ingeniería', '工程学', 'इंजीनियरिंग'), 'stem'],
  ['computer-science', N('Computer Science & AI', 'علوم الحاسوب والذكاء الاصطناعي', 'Informatique et IA', 'Informatik und KI', 'Informática e IA', '计算机科学与人工智能', 'कंप्यूटर विज्ञान और एआई'), 'stem'],
  ['business', N('Business & Management', 'إدارة الأعمال', 'Gestion et commerce', 'Betriebswirtschaft', 'Administración de empresas', '工商管理', 'व्यवसाय प्रबंधन'), 'social'],
  ['law', N('Law', 'القانون', 'Droit', 'Rechtswissenschaft', 'Derecho', '法学', 'कानून'), 'social'],
  ['security-studies', N('Security & Criminology', 'العلوم الأمنية وعلم الجريمة', 'Sécurité et criminologie', 'Sicherheit und Kriminologie', 'Seguridad y criminología', '安全与犯罪学', 'सुरक्षा और अपराधशास्त्र'), 'social'],
  ['education', N('Education', 'التربية والتعليم', 'Éducation', 'Pädagogik', 'Educación', '教育学', 'शिक्षा'), 'social'],
  ['languages', N('Languages & Linguistics', 'اللغات واللسانيات', 'Langues et linguistique', 'Sprach- und Literaturwissenschaft', 'Lenguas y lingüística', '语言学', 'भाषा और भाषाविज्ञान'), 'humanities'],
];

// country, major, teaching languages
const countryMajors = [
  ['DE', 'medicine', 'de'], ['DE', 'engineering', 'de,en'], ['DE', 'computer-science', 'en,de'], ['DE', 'business', 'en,de'], ['DE', 'law', 'de'], ['DE', 'education', 'de'], ['DE', 'languages', 'de,en'],
  ['FR', 'medicine', 'fr'], ['FR', 'engineering', 'fr,en'], ['FR', 'computer-science', 'fr,en'], ['FR', 'business', 'fr,en'], ['FR', 'law', 'fr'], ['FR', 'security-studies', 'fr'], ['FR', 'languages', 'fr'],
  ['GB', 'medicine', 'en'], ['GB', 'engineering', 'en'], ['GB', 'computer-science', 'en'], ['GB', 'business', 'en'], ['GB', 'law', 'en'], ['GB', 'security-studies', 'en'], ['GB', 'education', 'en'], ['GB', 'languages', 'en'],
  ['ES', 'medicine', 'es'], ['ES', 'engineering', 'es,en'], ['ES', 'computer-science', 'es,en'], ['ES', 'business', 'es,en'], ['ES', 'law', 'es'], ['ES', 'education', 'es'], ['ES', 'languages', 'es'],
  ['CN', 'medicine', 'zh,en'], ['CN', 'engineering', 'zh,en'], ['CN', 'computer-science', 'zh,en'], ['CN', 'business', 'zh,en'], ['CN', 'languages', 'zh,en'],
  ['IN', 'medicine', 'en'], ['IN', 'engineering', 'en'], ['IN', 'computer-science', 'en'], ['IN', 'business', 'en'], ['IN', 'law', 'en'], ['IN', 'security-studies', 'en'],
  ['MY', 'medicine', 'en'], ['MY', 'engineering', 'en'], ['MY', 'computer-science', 'en'], ['MY', 'business', 'en'], ['MY', 'education', 'en'],
];

const universities = [
  ['DE', 'Technical University of Munich (TUM)', 'https://www.tum.de', ['engineering', 'computer-science']],
  ['DE', 'Heidelberg University', 'https://www.uni-heidelberg.de', ['medicine', 'law']],
  ['FR', 'Sorbonne University', 'https://www.sorbonne-universite.fr', ['medicine', 'languages']],
  ['GB', 'University of Oxford', 'https://www.ox.ac.uk', ['law', 'medicine']],
  ['GB', 'University College London (UCL)', 'https://www.ucl.ac.uk', ['engineering', 'education']],
  ['ES', 'University of Salamanca', 'https://www.usal.es', ['languages', 'law']],
  ['CN', 'Tsinghua University', 'https://www.tsinghua.edu.cn', ['engineering', 'computer-science']],
  ['CN', 'Peking University', 'https://english.pku.edu.cn', ['business', 'languages']],
  ['IN', 'IIT Bombay', 'https://www.iitb.ac.in', ['engineering', 'computer-science']],
  ['MY', 'Universiti Malaya', 'https://www.um.edu.my', ['medicine', 'engineering']],
];

// facts: [country, category, source, source_url, {en, ar}]
const F = (country, category, source, source_url, en, ar) => ({ country, category, source, source_url, text: { en, ar } });
const facts = [
  // ---------- Germany
  F('DE', 'tuition', 'daad', 'https://www.daad.de/en/study-and-research-in-germany/',
    'Most public universities charge no tuition fees for the majority of programmes; students pay a semester contribution (administration, student services, often a transport ticket). Some federal states (e.g. Baden-Württemberg) charge non-EU students. Private universities charge fees.',
    'معظم الجامعات الحكومية لا تفرض رسوماً دراسية على أغلب البرامج، ويدفع الطالب رسماً فصلياً للخدمات الإدارية والطلابية (وغالباً تذكرة مواصلات). بعض الولايات (مثل بادن-فورتمبيرغ) تفرض رسوماً على الطلاب من خارج الاتحاد الأوروبي. الجامعات الخاصة تفرض رسوماً.'),
  F('DE', 'admission', 'daad', 'https://www.daad.de/en/study-and-research-in-germany/',
    'A school-leaving certificate recognised as equivalent to the German Abitur is required; otherwise a preparatory Studienkolleg year may be needed. Proof of language skills (German, or English for English-taught programmes). Applicants from some countries need an APS certificate. Apply directly or via uni-assist.',
    'يُشترط شهادة ثانوية معادلة للأبيتور الألماني، وإلا قد تلزم سنة تحضيرية (Studienkolleg). إثبات إتقان اللغة (الألمانية، أو الإنجليزية للبرامج المدرَّسة بها). بعض الجنسيات تحتاج شهادة APS. يُقدَّم الطلب مباشرة للجامعة أو عبر uni-assist.'),
  F('DE', 'residency', 'daad', 'https://www.daad.de/en/study-and-research-in-germany/',
    'Non-EU students need a student visa and then a residence permit. Proof of financial means (commonly a blocked account) and German-recognised health insurance are required.',
    'يحتاج الطالب من خارج الاتحاد الأوروبي إلى تأشيرة دراسية ثم تصريح إقامة. يُطلب إثبات القدرة المالية (غالباً حساب مغلق) وتأمين صحي معترف به في ألمانيا.'),
  F('DE', 'work', 'daad', 'https://www.daad.de/en/study-and-research-in-germany/',
    'International students may work a limited number of days per year (commonly 120 full or 240 half days) alongside studies.',
    'يُسمح للطلاب الدوليين بالعمل عدداً محدداً من الأيام سنوياً (عادةً 120 يوماً كاملاً أو 240 نصف يوم) إلى جانب الدراسة.'),
  F('DE', 'housing', 'daad', 'https://www.daad.de/en/study-and-research-in-germany/',
    'Options include student halls run by the Studierendenwerk (cheaper, often with waiting lists), private shared flats (WG) and private rooms. Start searching before arrival.',
    'الخيارات: سكن الطلبة التابع لـ Studierendenwerk (أرخص وغالباً بقوائم انتظار)، الشقق المشتركة (WG)، والغرف الخاصة. يُنصح بالبحث قبل الوصول.'),
  // ---------- France
  F('FR', 'admission', 'campus-france', 'https://www.campusfrance.org/en',
    'Applications from many countries go through the Campus France “Études en France” procedure; first-year bachelor applicants use Parcoursup and master applicants use Mon Master where applicable. French proficiency (DELF/DALF/TCF) is required for French-taught programmes.',
    'تمر طلبات كثير من الدول عبر إجراء «Études en France» لدى Campus France؛ وتُستخدم Parcoursup للسنة الأولى من البكالوريوس وMon Master للماجستير عند انطباقهما. يُشترط إثبات الفرنسية (DELF/DALF/TCF) للبرامج المدرَّسة بالفرنسية.'),
  F('FR', 'tuition', 'campus-france', 'https://www.campusfrance.org/en',
    'Public university fees are set nationally. Many non-EU students pay higher differentiated fees than EU students, with exemptions and scholarships available. Private schools set their own fees.',
    'رسوم الجامعات الحكومية تحددها الدولة. كثير من الطلاب من خارج الاتحاد الأوروبي يدفعون رسوماً تفاضلية أعلى من الأوروبيين، مع إعفاءات ومنح. المدارس الخاصة تحدد رسومها.'),
  F('FR', 'residency', 'campus-france', 'https://www.campusfrance.org/en',
    'Long-stay student visa (VLS-TS) that is validated online after arrival, acting as a residence permit for the first year.',
    'تأشيرة دراسة طويلة الأمد (VLS-TS) يتم تفعيلها إلكترونياً بعد الوصول وتعمل كتصريح إقامة للسنة الأولى.'),
  F('FR', 'work', 'campus-france', 'https://www.campusfrance.org/en',
    'Foreign students can generally work part-time up to an annual limit of roughly 964 hours.',
    'يمكن للطلاب الأجانب عموماً العمل بدوام جزئي بسقف سنوي يقارب 964 ساعة.'),
  F('FR', 'housing', 'campus-france', 'https://www.campusfrance.org/en',
    'CROUS university residences are the most affordable option but limited; private studios, shared flats and the state-backed Visale guarantee help with renting.',
    'سكن CROUS الجامعي هو الأرخص لكنه محدود؛ وتتوفر استوديوهات وشقق مشتركة، كما يساعد ضمان Visale الحكومي في الإيجار.'),
  // ---------- United Kingdom
  F('GB', 'admission', 'ucas', 'https://www.ucas.com/',
    'Undergraduate applications go through UCAS; most postgraduate programmes apply directly to the university. English proficiency (e.g. IELTS) is required, and some courses require entrance tests or interviews.',
    'تُقدَّم طلبات البكالوريوس عبر UCAS، أما أغلب برامج الدراسات العليا فتُقدَّم مباشرة للجامعة. يُشترط إثبات الإنجليزية (مثل IELTS)، وبعض التخصصات تتطلب اختبارات قبول أو مقابلات.'),
  F('GB', 'tuition', 'british-council', 'https://study-uk.britishcouncil.org/',
    'International tuition fees are set by each university and are typically higher than for home students and vary widely by subject (clinical and lab-based courses cost more).',
    'تحدد كل جامعة رسومها للطلاب الدوليين، وهي عادةً أعلى من رسوم الطلاب المحليين وتختلف كثيراً حسب التخصص (التخصصات السريرية والمخبرية أعلى كلفة).'),
  F('GB', 'residency', 'british-council', 'https://study-uk.britishcouncil.org/',
    'A Student visa is applied for with a Confirmation of Acceptance for Studies (CAS) from a licensed sponsor university. An Immigration Health Surcharge is paid with the application.',
    'تُقدَّم تأشيرة الطالب بعد الحصول على خطاب CAS من جامعة مرخَّصة كجهة كفيلة، ويُدفع رسم الرعاية الصحية للهجرة مع الطلب.'),
  F('GB', 'work', 'british-council', 'https://study-uk.britishcouncil.org/',
    'Degree-level students can typically work up to 20 hours per week in term time, subject to visa conditions.',
    'يمكن لطلاب مستوى الدرجة العلمية عادةً العمل حتى 20 ساعة أسبوعياً أثناء الدراسة وفق شروط التأشيرة.'),
  // ---------- Spain
  F('ES', 'admission', 'es-ministerio', 'https://www.universidades.gob.es/',
    'Non-EU students usually need their school qualification validated (homologación or UNEDasiss accreditation) to access bachelor degrees. Spanish proficiency (e.g. DELE) is needed for Spanish-taught programmes.',
    'يحتاج الطلاب من خارج الاتحاد الأوروبي عادةً إلى معادلة شهادتهم الثانوية (homologación أو اعتماد UNEDasiss) للالتحاق بالبكالوريوس. تُطلب إجادة الإسبانية (مثل DELE) للبرامج المدرَّسة بها.'),
  F('ES', 'tuition', 'es-ministerio', 'https://www.universidades.gob.es/',
    'Public university fees are set by each autonomous community and are generally lower than in many other destinations; private universities cost more.',
    'تحدد كل منطقة ذاتية الحكم رسوم الجامعات الحكومية، وهي عموماً أقل من كثير من الوجهات؛ والجامعات الخاصة أعلى كلفة.'),
  F('ES', 'residency', 'es-ministerio', 'https://www.universidades.gob.es/',
    'A study visa is obtained before travel, followed by the TIE foreigner identity card after arrival.',
    'تُستخرج تأشيرة دراسة قبل السفر، ثم بطاقة الهوية للأجانب (TIE) بعد الوصول.'),
  // ---------- China
  F('CN', 'scholarships', 'campus-china', 'https://www.campuschina.org/',
    'The Chinese Government Scholarship (CSC) and many university and provincial scholarships cover tuition and often accommodation and a monthly stipend; applications run through Campus China or the university.',
    'تغطي المنحة الحكومية الصينية (CSC) ومنح الجامعات والمقاطعات الرسوم الدراسية وغالباً السكن ومخصصاً شهرياً؛ ويتم التقديم عبر Campus China أو الجامعة.'),
  F('CN', 'admission', 'campus-china', 'https://www.campuschina.org/',
    'Chinese-taught programmes require HSK proficiency; English-taught programmes require English proof. A foreigner physical examination record and a no-criminal-record certificate are typically requested.',
    'تتطلب البرامج المدرَّسة بالصينية إثبات HSK، وبالإنجليزية إثبات الإنجليزية. يُطلب عادةً نموذج فحص طبي للأجانب وشهادة حسن سيرة.'),
  F('CN', 'residency', 'campus-china', 'https://www.campuschina.org/',
    'Students enter on a study visa (X1 for long-term study) and convert it to a residence permit within 30 days of arrival.',
    'يدخل الطالب بتأشيرة دراسة (X1 للدراسة الطويلة) ويحوّلها إلى تصريح إقامة خلال 30 يوماً من الوصول.'),
  // ---------- India
  F('IN', 'admission', 'study-in-india', 'https://studyinindia.gov.in/',
    'The Study in India portal lists participating institutions and handles applications for international students; individual institutions set their own admission criteria and entrance tests.',
    'تعرض بوابة Study in India المؤسسات المشاركة وتستقبل طلبات الطلاب الدوليين؛ وتحدد كل مؤسسة معايير القبول واختباراتها.'),
  F('IN', 'scholarships', 'study-in-india', 'https://studyinindia.gov.in/',
    'Government and institutional scholarships for international students exist; check eligibility on the official portal.',
    'تتوفر منح حكومية ومؤسسية للطلاب الدوليين؛ يُرجى التحقق من الأهلية في البوابة الرسمية.'),
  // ---------- Malaysia
  F('MY', 'admission', 'edu-malaysia', 'https://educationmalaysia.gov.my/',
    'International applicants apply to Malaysian public or private institutions, including branch campuses of foreign universities. English proficiency is typically required.',
    'يتقدم الطلاب الدوليون إلى مؤسسات ماليزية حكومية أو خاصة، منها فروع جامعات أجنبية. يُطلب عادةً إثبات الإنجليزية.'),
  F('MY', 'residency', 'edu-malaysia', 'https://educationmalaysia.gov.my/',
    'A Student Pass is arranged through the institution with the immigration process managed via EMGS.',
    'تُرتَّب تصريح الطالب (Student Pass) عبر المؤسسة التعليمية وتُدار إجراءات الهجرة عبر EMGS.'),
];

// Nationality-specific facts: applies to the listed ISO codes only.
const NAT = [
  { country: 'DE', category: 'admission', nationality: 'CN,IN,VN,MN', source: 'daad', source_url: 'https://www.daad.de/en/study-and-research-in-germany/',
    text: { en: 'Applicants with certificates from China, India, Vietnam or Mongolia must first obtain an APS certificate (Academic Evaluation Centre) before applying to German universities.',
            ar: 'المتقدمون بشهادات من الصين أو الهند أو فيتنام أو منغوليا يجب أن يحصلوا أولاً على شهادة APS (مركز التقييم الأكاديمي) قبل التقدم للجامعات الألمانية.' } },
];

const T = (slug, name, language, url, purpose, accepted) => ({ slug, name, language, url, purpose, accepted });
const tests = [
  T('ielts', 'IELTS', 'en', 'https://ielts.org',
    { en: 'Paper- or computer-based English test (Academic for university study; General Training for other purposes). Covers listening, reading, writing and speaking.', ar: 'اختبار إنجليزية ورقي أو حاسوبي (Academic للدراسة الجامعية وGeneral Training لأغراض أخرى) يشمل الاستماع والقراءة والكتابة والمحادثة.' },
    { en: 'Accepted by universities in almost every study destination. For some UK visa routes the “IELTS for UKVI” version is required, so check which version your university and visa need.', ar: 'مقبول في الجامعات بمعظم وجهات الدراسة. وبعض مسارات التأشيرة البريطانية تشترط نسخة «IELTS for UKVI»، فتحقق من النسخة المطلوبة لجامعتك وتأشيرتك.' }),
  T('toefl', 'TOEFL iBT', 'en', 'https://www.ets.org/toefl',
    { en: 'Internet-based academic English test, very common for admission to US and Canadian universities.', ar: 'اختبار إنجليزية أكاديمي عبر الإنترنت، شائع جداً للقبول في الجامعات الأمريكية والكندية.' },
    { en: 'Accepted by many universities worldwide for admission. It is generally not on the list of approved tests for UK visa applications, so UK applicants often need IELTS for UKVI or PTE Academic UKVI instead.', ar: 'مقبول للقبول في كثير من الجامعات عالمياً، لكنه عموماً ليس ضمن الاختبارات المعتمدة لطلبات التأشيرة البريطانية، فيحتاج المتقدمون لبريطانيا غالباً IELTS for UKVI أو PTE Academic UKVI.' }),
  T('pte', 'PTE Academic', 'en', 'https://www.pearsonpte.com',
    { en: 'Fully computer-based academic English test with quick results.', ar: 'اختبار إنجليزية أكاديمي حاسوبي بالكامل ونتائجه سريعة.' },
    { en: 'Accepted by many universities; a UKVI-approved version exists for UK visas and it is also used for Australian visa purposes. Confirm acceptance with each university.', ar: 'مقبول في جامعات كثيرة، وتوجد نسخة معتمدة للتأشيرة البريطانية (UKVI) وتُستخدم كذلك لأغراض التأشيرة الأسترالية. تأكد من القبول لدى كل جامعة.' }),
  T('det', 'Duolingo English Test', 'en', 'https://englishtest.duolingo.com',
    { en: 'Short online English test taken from home, cheaper than most alternatives.', ar: 'اختبار إنجليزية قصير عبر الإنترنت من المنزل، وأقل كلفة من معظم البدائل.' },
    { en: 'Accepted by a growing number of universities for admission only, and generally not accepted for UK or Australian visa applications. Check each university.', ar: 'تقبله جامعات متزايدة للقبول فقط، وهو عموماً غير مقبول لطلبات التأشيرة البريطانية أو الأسترالية. تحقق لدى كل جامعة.' }),
  T('testdaf', 'TestDaF / DSH', 'de', 'https://www.testdaf.de',
    { en: 'German proficiency tests for university admission in German-taught programmes (DSH is run by universities).', ar: 'اختبارات إتقان الألمانية للقبول في البرامج المدرَّسة بالألمانية (وتُجرى DSH في الجامعات نفسها).' },
    { en: 'Standard proof of German for admission in Germany. English-taught programmes usually ask for English tests instead.', ar: 'الإثبات المعتاد للألمانية للقبول في ألمانيا. البرامج المدرَّسة بالإنجليزية تطلب غالباً اختبارات الإنجليزية بدلاً منها.' }),
  T('delf', 'DELF / DALF / TCF', 'fr', 'https://www.france-education-international.fr',
    { en: 'French proficiency diplomas (DELF/DALF) and test (TCF) used for admission to French-taught programmes.', ar: 'شهادات (DELF/DALF) واختبار (TCF) لإتقان الفرنسية للقبول في البرامج المدرَّسة بالفرنسية.' },
    { en: 'Required or recommended by most French-taught programmes in France; the level depends on the programme.', ar: 'مطلوبة أو موصى بها في معظم البرامج المدرَّسة بالفرنسية في فرنسا، ويختلف المستوى حسب البرنامج.' }),
  T('dele', 'DELE', 'es', 'https://examenes.cervantes.es',
    { en: 'Official Spanish diplomas awarded by Instituto Cervantes, at levels A1–C2.', ar: 'دبلومات رسمية للغة الإسبانية يمنحها معهد ثربانتس بمستويات A1–C2.' },
    { en: 'Commonly used to prove Spanish for admission in Spain; the level depends on the university and programme.', ar: 'تُستخدم عادةً لإثبات الإسبانية للقبول في إسبانيا، ويختلف المستوى حسب الجامعة والبرنامج.' }),
  T('hsk', 'HSK', 'zh', 'https://www.chinesetest.cn',
    { en: 'China’s standardized Chinese proficiency test, with levels from beginner to advanced.', ar: 'الاختبار الصيني الموحَّد لإتقان اللغة الصينية بمستويات من المبتدئ إلى المتقدم.' },
    { en: 'Required for Chinese-taught programmes in China; the required level depends on the university and field.', ar: 'مطلوب للبرامج المدرَّسة بالصينية في الصين، ويختلف المستوى حسب الجامعة والتخصص.' }),
];

function run() {
  tx(() => {
    const iSrc = db.prepare('INSERT OR REPLACE INTO sources (id,type,name,url,country,language,trust,crawl_urls) VALUES (?,?,?,?,?,?,?,?)');
    for (const s of sources) iSrc.run(s.id, s.type, s.name, s.url, s.country, s.language, s.trust, JSON.stringify(s.crawl));

    const iC = db.prepare('INSERT OR REPLACE INTO countries (code,name,region,currency) VALUES (?,?,?,?)');
    for (const [c, n, r, cur] of countries) iC.run(c, JSON.stringify(n), r, cur);

    const iM = db.prepare('INSERT OR REPLACE INTO majors (slug,name,field) VALUES (?,?,?)');
    for (const [s, n, f] of [...majors, ...require('./lib/more-majors')]) iM.run(s, JSON.stringify(n), f);

    const iCM = db.prepare('INSERT OR REPLACE INTO country_majors (country,major,languages) VALUES (?,?,?)');
    for (const [c, m, l] of countryMajors) iCM.run(c, m, l);

    const iU = db.prepare('INSERT OR IGNORE INTO universities (country,name,url) VALUES (?,?,?)');
    const gU = db.prepare('SELECT id FROM universities WHERE country=? AND name=?');
    const iUM = db.prepare('INSERT OR IGNORE INTO university_majors (university,major) VALUES (?,?)');
    for (const [c, n, u, ms] of universities) {
      iU.run(c, n, u);
      const id = gU.get(c, n).id;
      for (const m of ms) iUM.run(id, m);
    }

    // Manual sample facts are replaced on every seed run; auto-collected facts are kept.
    db.exec("DELETE FROM facts WHERE origin='manual'");
    const iF = db.prepare("INSERT INTO facts (country,category,text,source_id,source_url,confidence,status,origin) VALUES (?,?,?,?,?,'sample','published','manual')");
    for (const f of facts) iF.run(f.country, f.category, JSON.stringify(f.text), f.source, f.source_url);
    const iN = db.prepare("INSERT INTO facts (country,category,text,source_id,source_url,confidence,status,origin,nationality) VALUES (?,?,?,?,?,'sample','published','manual',?)");
    for (const f of NAT) iN.run(f.country, f.category, JSON.stringify(f.text), f.source, f.source_url, f.nationality);

    // Batch 1: make sure the countries exist, then add researched sources and facts (confidence 'auto').
    const b1 = require('./batch1');
    const hasC = db.prepare('SELECT 1 FROM countries WHERE code=?');
    for (const c of require('./scripts/import-world').allCountries()) {
      if (['IE', 'AU', 'CA', 'US'].includes(c.code) && !hasC.get(c.code)) db.prepare('INSERT INTO countries (code,name) VALUES (?,?)').run(c.code, JSON.stringify(c.name));
    }
    for (const x of b1.sources) iSrc.run(x.id, x.type, x.name, x.url, x.country, x.language, x.trust, '[]');
    const iB = db.prepare("INSERT INTO facts (country,category,major,text,source_id,source_url,confidence,status,origin) VALUES (?,?,?,?,?,?,'auto','published','manual')");
    for (const f of b1.facts) iB.run(f.country, f.category, f.major || null, JSON.stringify(f.text), f.source, f.source_url);
    for (const [c, m, l] of b1.countryMajors) iCM.run(c, m, l);

    // Batch 3: degree recognition facts (batch3.js)
    const b3 = require('./batch3');
    for (const c of require('./scripts/import-world').allCountries()) {
      if (b3.ensureCountries.includes(c.code) && !hasC.get(c.code)) db.prepare('INSERT INTO countries (code,name) VALUES (?,?)').run(c.code, JSON.stringify(c.name));
    }
    for (const x of b3.sources) iSrc.run(x.id, x.type, x.name, x.url, x.country, x.language, x.trust, '[]');
    for (const f of b3.facts) iB.run(f.country, f.category, null, JSON.stringify(f.text), f.source, f.source_url);

    // News, rankings and cost tiers (batch2.js)
    const b2 = require('./batch2');
    const iNews = db.prepare("INSERT OR REPLACE INTO news (id,country,kind,title,summary,url,source_name,published_at,status,confidence,severity,effective_date,expires_at) VALUES (?,?,?,?,?,?,?,?,'published','auto',?,?,?)");
    for (const x of b2.news) iNews.run(x.id, x.country, x.kind, JSON.stringify(x.title), JSON.stringify(x.summary), x.url, x.source_name, x.published_at, x.severity || 'normal', x.effective_date || null, x.expires_at || null);
    const iR = db.prepare('INSERT OR REPLACE INTO university_rankings (country,uni_name,system,subject,rank_text,year,source_url) VALUES (?,?,?,?,?,?,?)');
    for (const r of b2.rankings) iR.run(r.country, r.uni_name, r.system, r.subject, r.rank_text, r.year, r.source_url);
    const iCo = db.prepare('INSERT OR REPLACE INTO country_costs (country,tier,source_id,note) VALUES (?,?,?,?)');
    for (const c of b2.costs) iCo.run(c.country, c.tier, c.source_id, c.note);

    const iT = db.prepare('INSERT OR REPLACE INTO language_tests (slug,name,language,purpose,accepted,url) VALUES (?,?,?,?,?,?)');
    for (const t of tests) iT.run(t.slug, t.name, t.language, JSON.stringify(t.purpose), JSON.stringify(t.accepted), t.url);
  });
  const n = (t) => db.prepare(`SELECT COUNT(*) c FROM ${t}`).get().c;
  console.log(`Seeded: ${n('countries')} countries, ${n('majors')} majors, ${n('universities')} universities, ${n('sources')} sources, ${n('facts')} facts`);
}

if (require.main === module) run();
module.exports = { run };
