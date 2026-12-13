// Wave 2: official-source facts for 8 more destinations. Facts are paraphrased from the
// official pages cited in source_url; published as confidence 'sample' (= needs human verification).
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(process.env.TOLAB_DB || require('path').join(__dirname, '..', 'data', 'tolab.db'));
const S = [
 ['jp-studyinjapan','government','Study in Japan (JASSO)','https://www.studyinjapan.go.jp/en/','JP'],
 ['kr-studyinkorea','government','Study in Korea (NIIED)','https://www.studyinkorea.go.kr/en/','KR'],
 ['nl-ind','government','IND – Immigration and Naturalisation Service','https://ind.nl/en/study/pages/study-at-university.aspx','NL'],
 ['nl-studyineurope','government','Study in Europe (European Commission) – Netherlands','https://education.ec.europa.eu/study-in-europe/countries/netherlands','NL'],
 ['se-migrationsverket','government','Swedish Migration Agency','https://www.migrationsverket.se/en/you-want-to-apply/study/higher-education.html','SE'],
 ['tr-burslari','government','Türkiye Scholarships (YTB)','https://turkiyeburslari.gov.tr/whyturkiyescholarships','TR'],
 ['tr-studyineurope','government','Study in Europe (European Commission) – Türkiye','https://education.ec.europa.eu/study-in-europe/country-profiles/turkiye','TR'],
 ['nz-inz','government','Immigration New Zealand','https://www.immigration.govt.nz/visas/fee-paying-student-visa/','NZ'],
 ['it-esteri','government','Italian Ministry of Foreign Affairs – Studying in Italy','https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/studiare-in-italia/','IT'],
 ['sa-moe','government','Saudi Ministry of Education','https://moe.gov.sa/en/education/admission-and-registration/publicuniversitiesscholarships','SA'],
];
const F = [
 ['JP','scholarships','jp-studyinjapan','https://www.studyinjapan.go.jp/en/planning/about-scholarship/',
  'The Japanese government (MEXT) has invited international students to study at state expense since 1954; applications go through Japanese embassies or consulates abroad, or through Japanese universities. Most scholarships cover only part of the costs.',
  'تستضيف الحكومة اليابانية (وزارة التعليم MEXT) طلاباً دوليين على نفقة الدولة منذ 1954، ويُقدَّم الطلب عبر السفارات أو القنصليات اليابانية في الخارج أو عبر الجامعات اليابانية. معظم المنح تغطي جزءاً فقط من التكاليف.'],
 ['JP','admission','jp-studyinjapan','https://www.studyinjapan.go.jp/en/_mt/2024/10/studyinjapan2024_ENG.pdf',
  'Many Japanese universities use the Examination for Japanese University Admission for International Students (EJU), held twice a year (June and November), in Japan and in 13 other countries and regions.',
  'تعتمد جامعات يابانية كثيرة على امتحان القبول الجامعي للطلاب الدوليين (EJU) الذي يُعقد مرتين سنوياً (يونيو ونوفمبر) داخل اليابان وفي 13 دولة ومنطقة أخرى.'],
 ['KR','residency','kr-studyinkorea','https://studyinkorea.go.kr/ko/plan/visaAndStay.do',
  'Students in degree programmes need a D-2 visa; non-degree programmes (such as language training) use the D-4 visa. A D-2 stay is granted for up to 2 years per issuance, with extensions.',
  'يحتاج طلاب البرامج الدراسية الحاصلة على درجة إلى تأشيرة D-2، أما البرامج غير الدرجية (مثل تعلّم اللغة) فتستخدم تأشيرة D-4. تمنح D-2 إقامة تصل إلى سنتين في كل إصدار مع إمكانية التمديد.'],
 ['KR','work','kr-studyinkorea','https://www.studyinkorea.go.kr/ko/life/residenceAndStayInfo.do',
  'D-2 student visa holders may work part-time only with prior permission from the immigration office, and the rules depend on study level and Korean-language proficiency.',
  'لا يجوز لحاملي تأشيرة D-2 العمل بدوام جزئي إلا بعد الحصول على إذن مسبق من مكتب الهجرة، وتختلف الشروط حسب المستوى الدراسي ومستوى اللغة الكورية.'],
 ['NL','tuition','nl-studyineurope','https://education.ec.europa.eu/study-in-europe/countries/netherlands',
  'EU/EEA students pay the statutory fee (EUR 2,530 per year in 2024-25). Non-EU/EEA students pay between EUR 6,000 and EUR 20,000 per year depending on programme and institution.',
  'يدفع طلاب الاتحاد الأوروبي/المنطقة الاقتصادية الأوروبية الرسم القانوني (2,530 يورو سنوياً في 2024-25)، بينما يدفع الطلاب من خارجها بين 6,000 و20,000 يورو سنوياً بحسب البرنامج والمؤسسة.'],
 ['NL','work','nl-ind','https://ind.nl/en/study/pages/study-at-university.aspx',
  'On a student residence permit you may work as an employee only if your employer holds a work permit (TWV) for you: either up to 16 hours a week, or full-time in June, July and August.',
  'بموجب إقامة الدراسة لا يجوز العمل موظفاً إلا إذا حصل صاحب العمل على تصريح عمل (TWV) لك: إما حتى 16 ساعة أسبوعياً أو دوام كامل في يونيو ويوليو وأغسطس.'],
 ['NL','residency','nl-ind','https://ind.nl/en/residence-permits/study/student-residence-permit-for-university-or-higher-professional-education',
  'Your educational institution submits the student residence permit application for you. The IND application fee is EUR 254 (check the IND page for current fees and exceptions).',
  'تقدّم المؤسسة التعليمية طلب إقامة الطالب نيابةً عنك. رسم الطلب لدى دائرة الهجرة IND هو 254 يورو (راجع صفحة IND للرسوم الحالية والاستثناءات).'],
 ['SE','residency','se-migrationsverket','https://www.migrationsverket.se/en/you-want-to-apply/study/higher-education.html',
  'Non-EU/EEA citizens studying more than three months need a residence permit, normally applied for before arriving. You must be finally admitted to full-time, on-campus studies (distance learning does not qualify).',
  'يحتاج مواطنو الدول خارج الاتحاد الأوروبي/المنطقة الاقتصادية الأوروبية إلى تصريح إقامة للدراسة أكثر من ثلاثة أشهر، ويُقدَّم عادةً قبل الوصول. يجب أن تكون مقبولاً قبولاً نهائياً في دراسة بدوام كامل حضورية (التعليم عن بُعد لا يكفي).'],
 ['SE','tuition','se-migrationsverket','https://www.migrationsverket.se/en/you-want-to-apply/study/higher-education',
  'Citizens of countries outside the EU/EEA and Switzerland pay tuition fees. You count as finally admitted only after paying, and the first instalment must be paid before applying for the residence permit. Exchange and doctoral students are generally exempt.',
  'يدفع مواطنو الدول خارج الاتحاد الأوروبي والمنطقة الاقتصادية وسويسرا رسوماً دراسية، ولا تُعدّ مقبولاً نهائياً إلا بعد الدفع، ويجب دفع القسط الأول قبل التقدم لتصريح الإقامة. يُعفى عموماً طلاب التبادل والدكتوراه.'],
 ['TR','scholarships','tr-burslari','https://turkiyeburslari.gov.tr/whyturkiyescholarships',
  'Türkiye Scholarships (state-funded) provide university and department placement, tuition, a monthly stipend, health insurance, accommodation and a one-year Turkish course. Applications for 2026 ran 10 January - 20 February via the online TBBS system.',
  'تقدّم منح تركيا (ممولة حكومياً) قبولاً جامعياً وتخصصاً، والرسوم الدراسية، ومخصصاً شهرياً، وتأميناً صحياً، وسكناً، ودورة لغة تركية لمدة عام. كان التقديم لعام 2026 من 10 يناير إلى 20 فبراير عبر نظام TBBS الإلكتروني.'],
 ['TR','tuition','tr-studyineurope','https://education.ec.europa.eu/study-in-europe/country-profiles/turkiye',
  'Public universities charge roughly EUR 250-700 per year for bachelor programmes and EUR 500-1,200 for master programmes; private (foundation) universities charge more. A student visa is required before arrival.',
  'تتقاضى الجامعات الحكومية نحو 250-700 يورو سنوياً للبكالوريوس و500-1,200 يورو للماجستير، وتتقاضى الجامعات الخاصة (الوقفية) أكثر. تأشيرة الطالب مطلوبة قبل الوصول.'],
 ['NZ','residency','nz-inz','https://www.immigration.govt.nz/visas/fee-paying-student-visa/',
  'To study more than 3 months you need a student visa and an offer of place from an approved provider. You must show you have paid tuition for one course or one year of study, whichever is shorter.',
  'للدراسة أكثر من 3 أشهر تحتاج تأشيرة طالب وعرض قبول من مؤسسة معتمدة، ويجب إثبات دفع الرسوم الدراسية لمقرر واحد أو لسنة دراسية، أيهما أقصر.'],
 ['NZ','work','nz-inz','https://immigration.govt.nz/about-us/media-centre/common-topics/student-visas',
  'Work rights depend on the conditions of your student visa: typically up to 20 hours per week during study, full-time during scheduled holidays, and full-time for masters-by-research and doctoral students. Check your visa conditions.',
  'تعتمد حقوق العمل على شروط تأشيرتك: عادةً حتى 20 ساعة أسبوعياً أثناء الدراسة، ودوام كامل في العطل الرسمية، ودوام كامل لطلاب ماجستير البحث والدكتوراه. راجع شروط تأشيرتك.'],
 ['IT','admission','it-esteri','https://www.esteri.it/en/ministero/sportello_info/domandefrequenti/studiare-in-italia/',
  'Non-EU students who live abroad and need a study visa must first pre-enrol on the Universitaly portal; the chosen university validates the application. Regional DSU funding is available for students.',
  'يجب على الطلاب من خارج الاتحاد الأوروبي المقيمين في الخارج والذين يحتاجون تأشيرة دراسة التسجيل المسبق أولاً عبر بوابة Universitaly، وتتحقق الجامعة المختارة من الطلب. يتوفر دعم إقليمي DSU للطلاب.'],
 ['SA','scholarships','sa-moe','https://moe.gov.sa/en/education/admission-and-registration/publicuniversitiesscholarships',
  'Saudi public universities offer fully funded scholarships to international students without tuition fees; applications are made through public universities and the official Study in Saudi platform.',
  'تقدّم الجامعات الحكومية السعودية منحاً ممولة بالكامل للطلاب الدوليين دون رسوم دراسية، ويُقدَّم الطلب عبر الجامعات الحكومية ومنصة «ادرس في السعودية» الرسمية.'],
];
db.exec('BEGIN');
const si = db.prepare("INSERT OR IGNORE INTO sources(id,type,name,url,country,language,trust,crawl_urls,active) VALUES(?,?,?,?,?,?,?,?,1)");
for (const [id,type,name,url,c] of S) si.run(id,type,name,url,c,'en',5,JSON.stringify([url]));
const fi = db.prepare("INSERT INTO facts(country,major,category,text,source_id,source_url,confidence,status,origin,fingerprint) VALUES(?,?,?,?,?,?,?,?,?,?)");
const ex = db.prepare('SELECT 1 FROM facts WHERE fingerprint=?');
let n = 0;
for (const [c,cat,sid,url,en,ar] of F) {
  const fp = 'w2:' + c + ':' + cat + ':' + sid;
  if (ex.get(fp)) continue;
  fi.run(c,null,cat,JSON.stringify({en,ar}),sid,url,'sample','published','manual',fp); n++;
}
db.exec('COMMIT');
console.log('sources', S.length, 'facts added', n);
