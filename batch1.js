// Batch 1 (research of 20 Nov 2026): Ireland, Australia, Canada, United States.
// Facts paraphrase pages read on that date; confidence 'auto' = gathered from the cited page, NOT yet checked by an editor.
// Gaps are deliberate: nothing is written where no source was read (e.g. Australia tuition, Canada/US tuition, Egypt eligibility for Australia Awards).
const sources = [
  { id: 'eu-study-ireland', type: 'government', name: 'Study in Europe (European Commission) – Ireland', url: 'https://education.ec.europa.eu/study-in-europe/country-profiles/ireland', country: 'IE', language: 'en', trust: 5 },
  { id: 'ucc-goi', type: 'university', name: 'University College Cork – Government of Ireland scholarships', url: 'https://www.ucc.ie/en/scholarships/all/allschexternal/externalschgoiies/', country: 'IE', language: 'en', trust: 4 },
  { id: 'study-australia', type: 'government', name: 'Study Australia (Australian Government)', url: 'https://www.studyaustralia.gov.au/en/plan-your-move/your-guide-to-visas/student-visa-subclass-500', country: 'AU', language: 'en', trust: 5 },
  { id: 'dfat-awards', type: 'government', name: 'DFAT – Australia Awards', url: 'https://dfat.gov.au/people-to-people/australia-awards/frequently-asked-questions', country: 'AU', language: 'en', trust: 5 },
  { id: 'cic-news', type: 'website', name: 'CIC News (reports on IRCC rules)', url: 'https://www.cicnews.com/?p=75792', country: 'CA', language: 'en', trust: 3 },
  { id: 'study-in-the-states', type: 'government', name: 'Study in the States (US Department of Homeland Security)', url: 'https://studyinthestates.dhs.gov/guide/f-1/f-1-postsecondary', country: 'US', language: 'en', trust: 5 },
];
const F = (country, category, source, source_url, en, ar) => ({ country, category, source, source_url, text: { en, ar } });
const facts = [
  F('IE', 'admission', 'eu-study-ireland', sources[0].url,
    'Apply directly to each institution. Requirements are set by the institution and are generally based on national exam results and English language ability; deadlines vary, so apply early.',
    'يُقدَّم الطلب مباشرة إلى كل مؤسسة تعليمية. تحدد المؤسسة شروطها، وهي عموماً مبنية على نتائج الامتحانات الوطنية ومستوى اللغة الإنجليزية، وتختلف المواعيد النهائية لذا يُنصح بالتقديم مبكراً.'),
  F('IE', 'tuition', 'eu-study-ireland', sources[0].url,
    'Undergraduate fees for non-EU students are typically about €9,850–€25,500 per year for business, engineering and science, and about €39,500–€55,000 for medicine and health sciences.',
    'الرسوم الجامعية للطلاب من خارج الاتحاد الأوروبي تبلغ عادةً نحو 9,850–25,500 يورو سنوياً للأعمال والهندسة والعلوم، ونحو 39,500–55,000 يورو للطب والعلوم الصحية.'),
  F('IE', 'residency', 'eu-study-ireland', sources[0].url,
    'Enrol on an eligible full-time course, then apply for a student visa before travelling if one is required. Evidence includes an acceptance letter, proof of tuition payment, proof of funds for living costs, valid health insurance and a valid passport. Register your immigration status on arrival.',
    'يُسجَّل الطالب في برنامج متفرغ مؤهل ثم يقدّم على تأشيرة الدراسة قبل السفر إن كانت مطلوبة. تشمل المستندات خطاب القبول وإثبات دفع الرسوم وإثبات القدرة المالية للمعيشة وتأمينياً صحياً ساري المفعول وجواز سفر ساري. ويجب تسجيل الإقامة لدى سلطات الهجرة عند الوصول.'),
  F('IE', 'work', 'eu-study-ireland', sources[0].url,
    'Students on recognised full-time courses of at least one year (Stamp 2) may work 20 hours per week during term and 40 hours per week from June to September and from 15 December to 15 January.',
    'يجوز للطلاب في برامج متفرغة معتمدة مدتها سنة على الأقل (Stamp 2) العمل 20 ساعة أسبوعياً أثناء الدراسة و40 ساعة أسبوعياً من يونيو إلى سبتمبر ومن 15 ديسمبر إلى 15 يناير.'),
  F('IE', 'life', 'eu-study-ireland', sources[0].url,
    'In Dublin, monthly costs including accommodation, food, transport and leisure are about €950–€1,500 or more; costs vary by location.',
    'في دبلن تبلغ التكلفة الشهرية شاملة السكن والطعام والمواصلات والترفيه نحو 950–1,500 يورو أو أكثر، وتختلف حسب المدينة.'),
  F('IE', 'scholarships', 'ucc-goi', sources[1].url,
    'The Government of Ireland International Education Scholarships support non-EU postgraduate study (master’s or PhD): a full fee waiver plus a €10,000 stipend for one year. Applicants need a conditional or final offer from an eligible Irish institution.',
    'تدعم منح حكومة أيرلندا للتعليم الدولي الدراسات العليا لغير الأوروبيين (ماجستير أو دكتوراه): إعفاء كامل من الرسوم ومخصص 10,000 يورو لسنة دراسية. يشترط الحصول على قبول مشروط أو نهائي من مؤسسة أيرلندية مؤهلة.'),

  F('AU', 'work', 'study-australia', sources[2].url,
    'Student visa (subclass 500) holders may work up to 48 hours per fortnight while the course is in session. Hours are unlimited during scheduled course breaks, and for master’s by research and doctoral students once the course starts. Check your own conditions in VEVO.',
    'يجوز لحاملي تأشيرة الطالب (subclass 500) العمل حتى 48 ساعة كل أسبوعين أثناء سير الدراسة، وبلا حد أقصى خلال العطل الرسمية للبرنامج، ولطلاب ماجستير البحث والدكتوراه بعد بدء البرنامج. تحقق من شروطك الخاصة عبر نظام VEVO.'),
  F('AU', 'residency', 'study-australia', sources[2].url,
    'Study on the Student visa (subclass 500). You must maintain Overseas Student Health Cover (OSHC) unless an exemption applies, and the Department of Home Affairs sets the evidence you must provide according to your main course. Fees and requirements change, so confirm on the Home Affairs site.',
    'تتم الدراسة بتأشيرة الطالب (subclass 500). يجب الحفاظ على التأمين الصحي للطلاب الدوليين (OSHC) ما لم ينطبق إعفاء، وتحدد وزارة الداخلية الأدلة المطلوبة بحسب برنامجك الرئيسي. تتغير الرسوم والمتطلبات، فتأكد من موقع الوزارة.'),
  F('AU', 'scholarships', 'dfat-awards', sources[3].url,
    'Australia Awards Scholarships (government-funded, run by DFAT) are open only to citizens of participating countries, each with its own eligibility criteria and priority fields. If your country is not on the participating list you cannot apply. Applications are made online through OASIS.',
    'منح Australia Awards (ممولة حكومياً وتديرها وزارة الخارجية والتجارة DFAT) مفتوحة فقط لمواطني الدول المشاركة، ولكل دولة شروطها ومجالاتها ذات الأولوية. إن لم تكن دولتك في قائمة الدول المشاركة فلا يمكنك التقديم. ويتم التقديم إلكترونياً عبر نظام OASIS.'),

  F('CA', 'work', 'cic-news', sources[4].url,
    'Eligible international students can work up to 24 hours per week off campus during academic terms and unlimited hours during scheduled breaks, if their study permit allows off-campus work; on-campus work has no hour cap. This is reported by a news site: confirm on the official IRCC page, as the rules have changed several times.',
    'يمكن للطلاب الدوليين المؤهلين العمل حتى 24 ساعة أسبوعياً خارج الحرم الجامعي أثناء الفصول الدراسية وبلا حد أقصى خلال العطل المقررة، بشرط أن يسمح تصريح الدراسة بالعمل خارج الحرم، أما العمل داخل الحرم فلا سقف له. المصدر موقع إخباري، فتأكد من صفحة IRCC الرسمية لأن القواعد تغيرت أكثر من مرة.'),

  F('US', 'admission', 'study-in-the-states', sources[5].url,
    'Only schools certified by the Student and Exchange Visitor Program (SEVP) can accept international students, so confirm your school is certified. Follow each school’s own application instructions; many require standardized tests. EducationUSA offers free advising.',
    'لا تقبل الطلاب الدوليين إلا المدارس والجامعات المعتمدة ببرنامج SEVP، فتأكد من اعتماد جامعتك. اتبع تعليمات التقديم الخاصة بكل جامعة، وكثير منها يشترط اختبارات موحدة. وتقدم EducationUSA إرشاداً مجانياً.'),
  F('US', 'residency', 'study-in-the-states', sources[5].url,
    'After you are accepted, the school’s designated school official (DSO) issues Form I-20, the “Certificate of Eligibility for Nonimmigrant Student Status”, which you need throughout the F-1 visa process.',
    'بعد القبول يصدر المسؤول المعيّن في الجامعة (DSO) نموذج I-20 «شهادة الأهلية لوضع الطالب غير المهاجر»، وهو مطلوب خلال جميع مراحل تأشيرة F-1.'),
  F('US', 'work', 'study-in-the-states', sources[5].url,
    'F-1 students may work on campus up to 20 hours per week during the term with DSO approval. Off-campus work needs at least one full academic year of study, a qualifying economic hardship, DSO approval and USCIS authorization. Optional Practical Training (OPT) is available with restrictions, and STEM graduates may apply for an extension.',
    'يجوز لطلاب F-1 العمل داخل الحرم الجامعي حتى 20 ساعة أسبوعياً أثناء الدراسة بموافقة DSO. أما العمل خارج الحرم فيتطلب سنة دراسية كاملة على الأقل وظرفاً اقتصادياً مؤهلاً وموافقة DSO وتصريحاً من USCIS. ويتوفر التدريب العملي الاختياري (OPT) بشروط، ويمكن لخريجي تخصصات STEM التقدم بتمديد.'),
];

// ---- Batch 1b (20 Nov 2026): gaps filled where an institutional or government page was read.
sources.push(
  { id: 'ucc-gem', type: 'university', name: 'University College Cork – Graduate Entry Medicine FAQ', url: 'https://www.ucc.ie/en/medical/prosstud/gem/faq/', country: 'IE', language: 'en', trust: 4 },
  { id: 'rcsi-gem', type: 'university', name: 'RCSI Dublin – Graduate Entry Medicine', url: 'https://www.rcsi.com/dublin/undergraduate/gem', country: 'IE', language: 'en', trust: 4 },
  { id: 'educanada', type: 'government', name: 'EduCanada (Government of Canada)', url: 'https://www.educanada.ca/blog-blogue/2026/study-permit-2026-demande-permis-etudes.aspx?lang=eng', country: 'CA', language: 'en', trust: 5 },
  { id: 'sfu-permit', type: 'university', name: 'Simon Fraser University – study permit tips', url: 'https://www.sfu.ca/students/isap/new/before-arriving/permit-and-documents-tips.html', country: 'CA', language: 'en', trust: 4 },
);
const src = (id) => sources.find((x) => x.id === id).url;
const M = (major, f) => ({ ...f, major });
facts.push(
  M('medicine', F('IE', 'admission', 'ucc-gem', src('ucc-gem'),
    'Graduate Entry Medicine (UCC): you need at least a second-class honours grade one (2H1) in your first honours bachelor degree and must sit the GAMSAT. A science or biomedical degree is not a prerequisite; graduates of all disciplines are welcome. Non-EU applicants apply through Atlantic Bridge.',
    'الطب لحملة البكالوريوس (جامعة كورك UCC): يُشترط تقدير 2H1 على الأقل في أول درجة بكالوريوس بمرتبة الشرف، واجتياز اختبار GAMSAT. ليس شرطاً أن تكون الشهادة في العلوم أو العلوم الطبية الحيوية، فخريجو جميع التخصصات مقبولون. ويقدّم غير الأوروبيين عبر Atlantic Bridge.')),
  M('medicine', F('IE', 'admission', 'rcsi-gem', src('rcsi-gem'),
    'Graduate Entry Medicine (RCSI Dublin): non-EU applicants must hold, or expect to hold, an honours bachelor’s degree at a competitive standard in any discipline, with a competitive GAMSAT or MCAT score. A prior science background is not required.',
    'الطب لحملة البكالوريوس (RCSI دبلن): يجب أن يحمل المتقدم من خارج الاتحاد الأوروبي، أو يتوقع أن يحمل، بكالوريوس بمرتبة الشرف بمستوى تنافسي في أي تخصص، مع نتيجة تنافسية في GAMSAT أو MCAT. لا تُشترط خلفية علمية سابقة.')),
  F('CA', 'admission', 'educanada', src('educanada'),
    'Choose a school and apply; once accepted you receive an official letter of acceptance. Apply for the study permit as early as possible, ideally several months before the programme starts. IRCC recommends including a letter of explanation of why you want to study in Canada.',
    'اختر المؤسسة وقدّم عليها، وعند القبول تحصل على خطاب قبول رسمي. قدّم على تصريح الدراسة مبكراً قدر الإمكان، ويفضّل قبل بدء البرنامج بعدة أشهر. وتوصي IRCC بإرفاق خطاب توضيحي يشرح سبب رغبتك في الدراسة في كندا.'),
  F('CA', 'residency', 'sfu-permit', src('sfu-permit'),
    'A Provincial Attestation Letter (PAL) is required for most study permit applications, with some exceptions. A study permit also needs the official letter of acceptance, biometrics and proof of funds; check IRCC for the current amounts.',
    'يُشترط خطاب تصديق إقليمي (PAL) لمعظم طلبات تصريح الدراسة مع بعض الاستثناءات. كما يتطلب التصريح خطاب القبول الرسمي والبيانات الحيوية وإثبات القدرة المالية، وتحقق من IRCC لمعرفة المبالغ الحالية.'),
);
// ---- Batch 1c (20 Nov 2026): university pages read directly (fees and admission), one flagship per country.
sources.push(
  { id: 'ubc-fees', type: 'university', name: 'University of British Columbia – undergraduate tuition fees', url: 'https://students.ubc.ca/finances/tuition-fees/undergraduate-tuition-fees', country: 'CA', language: 'en', trust: 5 },
  { id: 'unimelb-apply', type: 'university', name: 'University of Melbourne – international applications', url: 'https://study.unimelb.edu.au/how-to-apply/undergraduate-study/international-applications/applications', country: 'AU', language: 'en', trust: 5 },
  { id: 'umich-intl', type: 'university', name: 'University of Michigan – international students', url: 'https://admissions.umich.edu/i-am/international-students', country: 'US', language: 'en', trust: 5 },
);
facts.push(
  F('CA', 'tuition', 'ubc-fees', src('ubc-fees'),
    'Example: UBC Vancouver international undergraduate tuition for 2026/27 is about CAD 51,530 per year for Arts, 53,082 for Science and Computer Science, 66,200 for Applied Science (Engineering) and 66,678 for Commerce (first-year full course load). International tuition may rise by up to 3% a year. Fees differ between Canadian universities.',
    'مثال: رسوم البكالوريوس الدولية في UBC فانكوفر للعام 2026/27 نحو 51,530 دولاراً كندياً سنوياً للآداب، و53,082 للعلوم وعلوم الحاسب، و66,200 للهندسة، و66,678 للتجارة (حمل السنة الأولى الكامل). وقد ترتفع الرسوم الدولية حتى 3% سنوياً. وتختلف الرسوم بين الجامعات الكندية.'),
  F('AU', 'tuition', 'unimelb-apply', src('unimelb-apply'),
    'Example: at the University of Melbourne international students pay full fees; fees are not based on your degree but on the subjects you enrol in each semester, and each course page shows an estimate. Scholarships exist, such as about 30 awards of AUD 10,000 off first-year tuition and about 10 awards giving 100% tuition remission.',
    'مثال: في جامعة ملبورن يدفع الطلاب الدوليون الرسوم كاملة، وهي لا تعتمد على الدرجة بل على المواد التي تسجلها كل فصل، وتعرض صفحة كل برنامج تقديراً للرسوم. وتتوفر منح، منها نحو 30 منحة بخصم 10,000 دولار أسترالي من رسوم السنة الأولى ونحو 10 منح بإعفاء كامل من الرسوم.'),
  F('AU', 'admission', 'unimelb-apply', src('unimelb-apply'),
    'Example: University of Melbourne. Each degree has its own entry requirements: minimum entry score, subject prerequisites, English requirements and student visa conditions. Most international applicants apply directly to the university (VTAC is used for Australian Year 12 and IB in Australia/New Zealand); the application fee is AUD 150. Main intake is Semester 1 (February/March), and assessment takes about 2 to 4 weeks. A conditional offer is possible if results are pending.',
    'مثال: جامعة ملبورن. لكل درجة شروط قبول خاصة: حد أدنى للدرجات، ومتطلبات مواد سابقة، ومتطلبات اللغة الإنجليزية، وشروط تأشيرة الطالب. يقدّم معظم الطلاب الدوليين مباشرة للجامعة (وتُستخدم VTAC للثانوية الأسترالية وشهادة IB في أستراليا/نيوزيلندا)، ورسم التقديم 150 دولاراً أسترالياً. القبول الرئيسي في الفصل الأول (فبراير/مارس) والتقييم يستغرق نحو 2 إلى 4 أسابيع، ويمكن الحصول على قبول مشروط إن كانت النتائج معلّقة.'),
  F('US', 'tuition', 'umich-intl', src('umich-intl'),
    'Example: University of Michigan (2024-25 budget for undergraduates on temporary visas): tuition and fees $60,946, living expenses $15,328, books $1,158, transportation $400 and personal expenses $2,310, about $80,142 in total. Tuition varies by programme and is updated each June; fees at other US universities differ widely.',
    'مثال: جامعة ميشيغان (ميزانية 2024-25 للطلاب الجامعيين بتأشيرة مؤقتة): الرسوم الدراسية 60,946 دولاراً، والمعيشة 15,328، والكتب 1,158، والمواصلات 400، والمصاريف الشخصية 2,310، بإجمالي نحو 80,142 دولاراً. وتختلف الرسوم حسب البرنامج وتُحدَّث كل يونيو، وتتفاوت الرسوم كثيراً بين الجامعات الأمريكية.'),
  F('US', 'scholarships', 'umich-intl', src('umich-intl'),
    'Example: international undergraduates on temporary visas are not eligible for US federal financial aid and have very limited University of Michigan scholarships, so plan to cover the full cost. EducationUSA advising centers can point to other funding.',
    'مثال: الطلاب الدوليون في البكالوريوس بتأشيرة مؤقتة غير مؤهلين للمساعدات المالية الفيدرالية الأمريكية، وفرص المنح في جامعة ميشيغان محدودة جداً، فاستعد لتغطية التكلفة كاملة. ويمكن لمراكز EducationUSA الإرشاد إلى مصادر تمويل أخرى.'),
);
// ---- Batch 2 (28 Nov 2026), agent a1 (Western Europe): UK, France, Germany. Read via search; confidence 'auto'.
sources.push(
  { id: 'ukcisa-news', type: 'website', name: 'UKCISA – Changes to the immigration rules (Sept 2026)', url: 'https://www.ukcisa.org.uk/news/student-update-changes-to-the-immigration-rules-september-2026/', country: 'GB', language: 'en', trust: 4 },
  { id: 'ukcisa-work', type: 'website', name: 'UKCISA – Student work rules', url: 'https://www.ukcisa.org.uk/student-advice/working/student-work/', country: 'GB', language: 'en', trust: 4 },
  { id: 'campusfrance-work', type: 'government', name: 'Campus France – Working while studying in France', url: 'https://oman.campusfrance.org/node/37', country: 'FR', language: 'en', trust: 5 },
  { id: 'eu-portal-fr', type: 'government', name: 'EU Immigration Portal – Student in France', url: 'https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-france_en', country: 'FR', language: 'en', trust: 5 },
  { id: 'ausw-amt-sperrkonto', type: 'government', name: 'Auswärtiges Amt – Blocked account', url: 'https://www.auswaertiges-amt.de/en/sperrkonto/388600', country: 'DE', language: 'en', trust: 5 },
  { id: 'uni-jena-fin', type: 'university', name: 'University of Jena – Financing your studies', url: 'https://uni-jena.de/en/2070/financing-your-studies', country: 'DE', language: 'en', trust: 4 },
  { id: 'uni-muenster-cost', type: 'university', name: 'University of Münster – Cost and funding', url: 'https://www.uni-muenster.de/international/en/studierende/general-information/cost-and-funding.html', country: 'DE', language: 'en', trust: 4 },
);
facts.push(
  F('GB', 'residency', 'ukcisa-news', src('ukcisa-news'),
    'Student visa maintenance funds: for applications made on or after 30 November 2026 you must show £1,570 per month (up to 9 months) for courses in London and £1,203 per month outside London. Applications made before that date use the previous amounts (£1,529 per month in London since 11 November 2025). Funds must be held for 28 consecutive days; you also need a CAS from your university and, for degree level, English at B2.',
    'تأشيرة الطالب – مبلغ المعيشة: للطلبات المقدَّمة في 30 نوفمبر 2026 أو بعده يجب إثبات 1,570 جنيهاً إسترلينياً شهرياً (حتى 9 أشهر) للدراسة في لندن و1,203 جنيهاً شهرياً خارجها. أما الطلبات قبل هذا التاريخ فتُحسب بالمبالغ السابقة (1,529 جنيهاً شهرياً في لندن منذ 11 نوفمبر 2025). ويجب أن يبقى المبلغ 28 يوماً متتالية، مع رقم CAS من الجامعة ومستوى B2 في الإنجليزية لمرحلة الدرجة الجامعية.'),
  F('GB', 'work', 'ukcisa-work', src('ukcisa-work'),
    'On a Student visa you can usually work up to 20 hours a week in term time if your course is degree level or above, and up to 10 hours if below degree level. Full-time work is allowed in official vacations. Part-time students cannot work. Self-employment and professional sport are not allowed.',
    'بتأشيرة الطالب يمكنك عادةً العمل حتى 20 ساعة أسبوعياً في فترة الدراسة إذا كانت دراستك بمستوى البكالوريوس فأعلى، وحتى 10 ساعات لما دون ذلك، ويُسمح بالعمل الكامل في العطل الرسمية. لا يعمل الطلاب بدوام جزئي، ولا يُسمح بالعمل الحر أو الرياضة الاحترافية.'),
  F('FR', 'work', 'campusfrance-work', src('campusfrance-work'),
    'Foreign students with a student residence permit/long-stay visa may work up to 964 hours per year (60% of the legal working time) without a separate work permit; Algerian students have a lower limit (50%). Work should stay secondary to studies.',
    'يحق للطلاب الأجانب الحاملين لتصريح إقامة الطالب أو تأشيرة الإقامة الطويلة العمل حتى 964 ساعة سنوياً (60% من ساعات العمل القانونية) دون تصريح عمل منفصل، وللطلاب الجزائريين حد أدنى (50%). ويجب أن يبقى العمل ثانوياً مقارنة بالدراسة.'),
  F('DE', 'residency', 'ausw-amt-sperrkonto', src('ausw-amt-sperrkonto'),
    'Non-EU students must prove they can pay their living costs. Since 1 January 2025 the presumed annual requirement is €11,904, usually shown with a blocked account (Sperrkonto), which allows about €992 to be withdrawn per month.',
    'يجب على الطلاب من خارج الاتحاد الأوروبي إثبات قدرتهم على تغطية المعيشة. ومنذ 1 يناير 2025 يبلغ المبلغ المفترض 11,904 يورو سنوياً، ويُثبت عادةً بحساب مغلق (Sperrkonto) يسمح بسحب نحو 992 يورو شهرياً.'),
  F('DE', 'work', 'uni-jena-fin', src('uni-jena-fin'),
    'Non-EU students may work 140 full days or 280 half days (up to 4 hours each) per year without special approval; more requires permission from the Federal Employment Agency and immigration office. Work at the university as a student assistant is not counted. Note: some older pages still state 120/240 days.',
    'يُسمح للطلاب من خارج الاتحاد الأوروبي بالعمل 140 يوماً كاملاً أو 280 نصف يوم (حتى 4 ساعات) سنوياً دون موافقة خاصة، وما زاد يتطلب إذناً من وكالة العمل ومكتب الهجرة. ولا يُحتسب العمل مساعداً طلابياً في الجامعة. ملاحظة: ما زالت بعض الصفحات القديمة تذكر 120/240 يوماً.'),
  F('DE', 'tuition', 'uni-muenster-cost', src('uni-muenster-cost'),
    'Public universities generally charge no tuition fees for degree programmes, but students pay a semester contribution (administration, student services, often a transport ticket). A few exceptions exist, for example the Technical University of Munich charges non-EU students since winter 2024/25. Private universities set their own fees.',
    'لا تفرض الجامعات الحكومية عموماً رسوماً دراسية على برامج الدرجات، لكن يدفع الطلاب مساهمة فصلية (إدارة وخدمات طلابية وغالباً تذكرة مواصلات). وهناك استثناءات قليلة، منها الجامعة التقنية في ميونخ التي تفرض رسوماً على غير الأوروبيين منذ شتاء 2024/25. وتحدد الجامعات الخاصة رسومها بنفسها.'),
);
// ---- Batch 2b (28 Nov 2026): UK housing, read from university accommodation pages (agent a1).
sources.push(
  { id: 'man-guarantee', type: 'university', name: 'University of Manchester – Accommodation guarantee', url: 'https://www.manchester.ac.uk/study/accommodation/student-accommodation/guarantee/', country: 'GB', language: 'en', trust: 5 },
  { id: 'man-intl-acc', type: 'university', name: 'University of Manchester – Accommodation for international students', url: 'https://manchester.ac.uk/study/international/accommodation', country: 'GB', language: 'en', trust: 5 },
  { id: 'ucl-acc-apply', type: 'university', name: 'UCL – How to apply for accommodation', url: 'https://www.ucl.ac.uk/study/accommodation/how-apply-accommodation', country: 'GB', language: 'en', trust: 5 },
  { id: 'ucl-acc-faq', type: 'university', name: 'UCL – Accommodation FAQ', url: 'https://www.ucl.ac.uk/study/accommodation/frequently-asked-questions', country: 'GB', language: 'en', trust: 5 },
  { id: 'ed-acc-faq', type: 'university', name: 'University of Edinburgh – Accommodation FAQ', url: 'https://www.accom.ed.ac.uk/frequently-asked-questions', country: 'GB', language: 'en', trust: 5 },
  { id: 'ed-acc-prices', type: 'university', name: 'University of Edinburgh – Accommodation prices (2025/26)', url: 'https://www.ed.ac.uk/sites/default/files/2025-01/Uni%20Accommodation%20PVOD%20Nov%202024.pdf', country: 'GB', language: 'en', trust: 5 },
  { id: 'ed-pg-acc', type: 'university', name: 'University of Edinburgh – Postgraduate accommodation', url: 'https://study.ed.ac.uk/postgraduate/student-life/accommodation', country: 'GB', language: 'en', trust: 5 },
);
facts.push(
  F('GB', 'housing', 'man-guarantee', src('man-guarantee'),
    'Example: University of Manchester guarantees one offer of a room in halls to new full-time undergraduates and international postgraduates who are coming alone, apply for accommodation by 31 August, firmly accept an unconditional place by 31 August and want a full academic year (September to June). Late applicants can still apply, subject to availability.',
    'مثال: تضمن جامعة مانشستر عرض غرفة في السكن الجامعي للطلاب الجدد في البكالوريوس بدوام كامل ولطلاب الدراسات العليا الدوليين القادمين بمفردهم، بشرط التقدم للسكن قبل 31 أغسطس وقبول مقعد غير مشروط قبل التاريخ نفسه وطلب سنة دراسية كاملة (سبتمبر إلى يونيو). ويمكن للمتأخرين التقدم حسب التوفر.'),
  F('GB', 'housing', 'man-intl-acc', src('man-intl-acc'),
    'Example: Manchester has more than 8,000 rooms in 19 halls, all within about 3 km of campus. 2025/26 weekly rents for a 40–42 week contract started from £119 (single, shared facilities), £175 (single en-suite) and £184 (catered); rent covers Wi-Fi, contents insurance and utilities. Prices for 2026/27 are higher in many halls and vary by hall.',
    'مثال: تملك مانشستر أكثر من 8,000 غرفة في 19 سكناً، كلها على بعد نحو 3 كم من الحرم. وفي 2025/26 بدأت الإيجارات الأسبوعية لعقد 40–42 أسبوعاً من 119 جنيهاً (غرفة مفردة بمرافق مشتركة) و175 (مفردة بحمام خاص) و184 (مع وجبات)، وتشمل الإيجار الإنترنت وتأمين المقتنيات والخدمات. وأسعار 2026/27 أعلى في كثير من السكنات وتختلف حسب السكن.'),
  F('GB', 'housing', 'ucl-acc-apply', src('ucl-acc-apply'),
    'Example: for 2026-27 UCL guarantees one offer of accommodation to every full-time first-year undergraduate studying at UCL for the first time who applies as an individual before the deadline (10 June) and has UCL as firm choice. The guarantee is for a place in halls, not for a specific hall, room type or budget. Rent includes Wi-Fi, basic contents insurance and utilities.',
    'مثال: لعام 2026-27 يضمن UCL عرض سكن لكل طالب بكالوريوس بدوام كامل في سنته الأولى يدرس فيه لأول مرة، إذا تقدم فرداً قبل الموعد النهائي (10 يونيو) واختار UCL خياراً نهائياً. والضمان مكان في السكن الجامعي وليس سكناً أو نوع غرفة أو ميزانية بعينها. ويشمل الإيجار الإنترنت وتأميناً أساسياً للمقتنيات والخدمات.'),
  F('GB', 'housing', 'ucl-acc-faq', src('ucl-acc-faq'),
    'Example: UCL halls require a prepayment of £400 for a single room in 2026-27, applied to the first invoice. About 572 affordable rooms (around £200 per week) are available for first-year undergraduates who meet household-income criteria. Rooms in London are among the most expensive in the UK.',
    'مثال: تتطلب سكنات UCL دفعة مسبقة قدرها 400 جنيه للغرفة المفردة في 2026-27 تُخصم من أول فاتورة. ويتوفر نحو 572 غرفة بسعر ميسّر (نحو 200 جنيه أسبوعياً) لطلاب السنة الأولى ممن تنطبق عليهم معايير دخل الأسرة. وتُعد غرف لندن من الأغلى في بريطانيا.'),
  F('GB', 'housing', 'ed-acc-faq', src('ed-acc-faq'),
    'Example: University of Edinburgh guarantees accommodation to new, single undergraduates who live outside the City of Edinburgh, apply online by 31 July of the year of entry and study the whole academic year starting in September. Applicants who have Edinburgh as an insurance choice are guaranteed shared catered rooms only.',
    'مثال: تضمن جامعة إدنبرة السكن للطلاب الجدد غير المتزوجين في البكالوريوس ممن يسكنون خارج مدينة إدنبرة ويتقدمون إلكترونياً قبل 31 يوليو من سنة الالتحاق ويدرسون السنة الأكاديمية كاملة من سبتمبر. ومن اختار إدنبرة خياراً احتياطياً يُضمن له سكن مشترك مع وجبات فقط.'),
  F('GB', 'housing', 'ed-acc-prices', src('ed-acc-prices'),
    'Example: University of Edinburgh single rooms in 2025/26 cost between £7,139 and £12,630 per year (leases from September 2025 to late August/early September 2026). Rent includes utility bills, internet and contents insurance.',
    'مثال: تراوحت تكلفة الغرف المفردة في جامعة إدنبرة لعام 2025/26 بين 7,139 و12,630 جنيهاً سنوياً (عقود من سبتمبر 2025 حتى نهاية أغسطس/بداية سبتمبر 2026)، ويشمل الإيجار فواتير الخدمات والإنترنت وتأمين المقتنيات.'),
  F('GB', 'housing', 'ed-pg-acc', src('ed-pg-acc'),
    'Example: University of Edinburgh guarantees an offer of University accommodation to taught postgraduate students from outside the UK and to all research students; applicants outside the guarantee can still apply and join a waiting list.',
    'مثال: تضمن جامعة إدنبرة عرض سكن جامعي لطلاب الماجستير المقرَّر من خارج بريطانيا ولجميع طلاب البحث، ويمكن لمن لا ينطبق عليهم الضمان التقدم والانضمام إلى قائمة انتظار.'),
);
module.exports = { sources, facts, countryMajors: [['IE', 'medicine', 'en']] };
