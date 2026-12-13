// Regulated professions layer (research of 29 Nov 2026). Only what the cited official pages state; confidence 'auto' = not yet editor-reviewed.
// A profession/country pair that is not listed here is deliberately "not documented yet" – nothing is guessed.
const G = 'https://www.gmc-uk.org/registration-and-licensing/join-our-registers/';
const S = (name, url) => ({ name, url });
const gmcCriteria = S('GMC – our criteria for acceptable overseas qualifications', G + 'before-you-apply-guide-for-doctors/acceptable-overseas-qualifications/our-criteria-for-acceptable-overseas-qualifications');
const gmcIsAcc = S('GMC – Is my qualification acceptable', G + 'before-you-apply-guide-for-doctors/acceptable-overseas-qualifications-for-doctors/is-my-qualification-acceptable');
const gmcProv = S('GMC – Provisional registration for international medical graduates', G + 'registration-applications/application-guides/provisional-registration-for-international-medical-graduates');
const gmcFull = S('GMC – Full registration for international medical graduates', G + 'registration-applications/application-guides/full-registration-for-international-medical-graduates');
const bma = S('BMA – Before applying for a visa (international doctors)', 'https://www.bma.org.uk/advice-and-support/international-doctors/getting-a-job-in-the-uk/working-in-the-uk-and-your-visa/before-applying-for-a-visa');
const rcp = S('Royal College of Physicians – GMC sponsorship scheme', 'https://www.rcp.ac.uk/membership/rcp-community/global/general-medical-council-sponsorship-scheme/gmc-ss-eligibility-requirements-for-employing-bodies/');
const mdu = S('MDU – GMC registration from overseas', 'https://themdu.com/guidance-and-advice/guides/gmc-registration-from-overseas');
const st = (en, ar, source) => ({ text: { en, ar }, source });

const professions = {
  medicine: {
    GB: {
      body: { en: 'General Medical Council (GMC)', ar: 'المجلس الطبي العام (GMC)' },
      confidence: 'auto',
      steps: [
        st('Professional licensing is decided by the GMC, not by the academic recognition centre (ENIC). Your primary medical qualification must be an "acceptable overseas qualification" before you can sit PLAB or apply to register.',
           'الترخيص المهني يقرره المجلس الطبي العام (GMC) وليس مركز الاعتراف الأكاديمي (ENIC). ويجب أن تكون شهادتك الطبية الأساسية «مؤهلاً أجنبياً مقبولاً» قبل أن تتمكن من أداء PLAB أو التقدم للتسجيل.', gmcCriteria),
        st('One criterion: the institution that awarded the degree must have an entry in the World Directory of Medical Schools, with contact details that allow the degree to be verified.',
           'من المعايير: أن تكون الجهة المانحة للشهادة مدرجة في الدليل العالمي للكليات الطبية (WDMS) مع بيانات اتصال تتيح التحقق من الشهادة.', gmcCriteria),
        st('The GMC says there is no list of acceptable qualifications, and acceptance for one applicant does not mean acceptance for another. Contact the GMC directly and do not rely on confirmation from your medical school or any third party.',
           'يذكر GMC أنه لا توجد قائمة بالمؤهلات المقبولة، وأن قبول مؤهل لمتقدم لا يعني قبوله لمتقدم آخر. تواصل مع GMC مباشرة ولا تعتمد على تأكيد من كليتك أو أي جهة أخرى.', gmcIsAcc),
        st('The criteria may change over time, so a qualification accepted now may not stay acceptable.',
           'قد تتغير المعايير مع الوقت، فالمؤهل المقبول اليوم قد لا يبقى مقبولاً.', gmcCriteria),
        st('The primary medical qualification is verified independently by ECFMG (for a fee), and you must prove English-language knowledge unless you qualified in a country where English is the first and native language. Passing PLAB is also required unless you are exempt.',
           'تتحقق جهة مستقلة هي ECFMG من الشهادة الطبية الأساسية (برسوم)، ويجب إثبات إتقان اللغة الإنجليزية إلا إذا كنت قد تأهلت في بلد لغته الأولى الإنجليزية. كما يُشترط اجتياز PLAB ما لم تكن معفىً منه.', mdu),
        st('Provisional registration is for those who passed both parts of PLAB (or an acceptable overseas registration clinical exam) within the past two years and have not completed an internship.',
           'التسجيل المؤقت لمن اجتاز جزأي PLAB (أو اختباراً سريرياً أجنبياً مقبولاً) خلال آخر سنتين ولم يُكمل سنة الامتياز (internship).', gmcProv),
        st('Full registration needs a pass in both PLAB parts within the last two years and a completed internship.',
           'التسجيل الكامل يتطلب اجتياز جزأي PLAB خلال آخر سنتين وإكمال سنة الامتياز.', S(gmcFull.name, gmcFull.url)),
        st('Doctors applying for GP or specialist registration through the GMC equivalence routes do not need to take PLAB.',
           'الأطباء المتقدمون لتسجيل ممارس عام أو أخصائي عبر مسارات المعادلة لدى GMC لا يحتاجون لأداء PLAB.', bma),
        st('The Royal College of Physicians sponsorship scheme is an alternative to PLAB for physicians. It requires a GMC-recognised, ECFMG-verified primary medical qualification and a postgraduate qualification such as MRCP part 1 or an MD.',
           'برنامج الرعاية التابع للكلية الملكية للأطباء بديل عن PLAB للأطباء الباطنيين. يتطلب شهادة طبية أساسية يعترف بها GMC وموثّقة عبر ECFMG، ومؤهلاً بعد التخرج مثل MRCP الجزء الأول أو MD.', rcp),
      ],
    },
  },
};
const labels = { medicine: { en: 'Medicine', ar: 'الطب' } };
module.exports = { professions, labels };
