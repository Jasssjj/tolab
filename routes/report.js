// Deep personal report. Nothing is invented: every statement is either (a) a published fact with its source, (b) a transparent comparison between
// the student's answers and those facts, or (c) clearly labelled "general guidance". Missing data is shown as "not documented yet".
module.exports = (app, ctx) => {
  const { db, nm, normNat } = ctx;
  const { pick } = require('../lib/i18n');
  const careers = require('../lib/careers'), certs = require('../lib/certs');
  const INTEREST_MAJORS = ctx.INTEREST_MAJORS || {};
  const TIERS = ['free', 'low', 'mid', 'high'];
  const CATS = ['admission', 'tuition', 'housing', 'residency', 'work', 'scholarships', 'life', 'recognition', 'doctorate'];
  const list = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
  const pickOne = (v, allowed, dflt = '') => (allowed.includes(v) ? v : dflt);

  app.get('/api/report', (req, res) => {
    const ar = req.query.lang === 'ar';
    const T = (a, e) => (ar ? a : e);
    const lang = ar ? 'ar' : 'en';
    const P = {
      nat: normNat(req.query.nat), where: pickOne(req.query.where, ['home', 'abroad'], 'any'),
      level: pickOne(req.query.level, ['bachelor', 'master', 'doctorate']),
      gpa: pickOne(req.query.gpa, ['a', 'b', 'c', 'd']),
      interests: list(req.query.interests).filter((k) => INTEREST_MAJORS[k]),
      langs: list(req.query.langs).map((x) => x.toLowerCase().slice(0, 2)),
      english: pickOne(req.query.english, ['none', 'basic', 'good', 'cert']),
      budget: pickOne(req.query.budget, TIERS), funding: pickOne(req.query.funding, ['self', 'partial', 'full'], 'self'),
      intake: pickOne(req.query.intake, ['soon', 'year', 'later'], 'year'), family: pickOne(req.query.family, ['alone', 'spouse', 'kids'], 'alone'),
      goals: list(req.query.goals), plan: pickOne(req.query.plan, ['return', 'settle', 'open'], 'open'),
    };
    const home = normNat(req.query.home || req.query.nat);
    const wanted = req.query.major && db.prepare('SELECT slug FROM majors WHERE slug=?').get(String(req.query.major))?.slug;
    if (!P.interests.length && !wanted) return res.json({ needs: 'interests' });

    const majorRows = Object.fromEntries(db.prepare('SELECT slug,name FROM majors').all().map((m) => [m.slug, m]));
    const majorHits = {};
    for (const k of P.interests) for (const s of INTEREST_MAJORS[k]) if (majorRows[s]) (majorHits[s] ||= []).push(k);
    const docCount = (slug) => db.prepare('SELECT COUNT(*) n FROM country_majors WHERE major=?').get(slug).n;
    const suggested = Object.keys(majorHits).map((s) => ({ slug: s, name: nm(majorRows[s].name, lang), hits: majorHits[s].length, documented_in: docCount(s) }))
      .sort((a, b) => b.hits - a.hits || b.documented_in - a.documented_in).slice(0, 6);
    const targets = wanted ? [wanted] : suggested.slice(0, 3).map((m) => m.slug);
    const targetNames = targets.map((s) => nm(majorRows[s].name, lang));

    const sources = Object.fromEntries(db.prepare('SELECT * FROM sources').all().map((s) => [s.id, s]));
    const assessed = db.prepare("SELECT DISTINCT country code FROM facts WHERE status='published'").all().map((r) => r.code);
    const totalCountries = db.prepare('SELECT COUNT(*) n FROM countries').get().n;
    let candidates = assessed.slice();
    if (P.where === 'abroad' && home) candidates = candidates.filter((c) => c !== home);
    else if (P.where === 'home' && home) candidates = [home];
    else if (P.where === 'any' && home && !candidates.includes(home)) candidates.push(home);

    const budgetIdx = TIERS.indexOf(P.budget);
    const tierName = { free: T('بدون رسوم دراسية تقريبًا', 'Little or no tuition'), low: T('رسوم منخفضة', 'Low tuition'), mid: T('رسوم متوسطة', 'Mid-range tuition'), high: T('رسوم مرتفعة', 'High tuition') };
    const gpaName = { a: T('ممتاز', 'Excellent'), b: T('جيد جدًا', 'Very good'), c: T('جيد', 'Good'), d: T('مقبول', 'Acceptable') };
    const wantsWork = P.goals.includes('work') || P.plan === 'settle';
    const wantsResidency = P.goals.includes('residency') || P.plan === 'settle';
    const needsFunding = P.funding !== 'self' || P.goals.includes('scholarship');

    const factsOf = (code) => db.prepare("SELECT * FROM facts WHERE country=? AND status='published'").all(code)
      .filter((f) => !f.major || targets.includes(f.major))
      .filter((f) => !f.nationality || (P.nat && f.nationality.split(',').map((v) => v.trim().toUpperCase()).includes(P.nat)));
    const has = (rows, cat) => rows.some((f) => f.category === cat);

    const evaluate = (code) => {
      const c = db.prepare('SELECT code,name FROM countries WHERE code=?').get(code); if (!c) return null;
      const rows = factsOf(code);
      const cms = targets.length ? db.prepare(`SELECT * FROM country_majors WHERE country=? AND major IN (${targets.map(() => '?').join(',')})`).all(code, ...targets) : [];
      const courseLangs = [...new Set(cms.flatMap((m) => m.languages.split(',')))];
      const courseLevels = [...new Set(cms.flatMap((m) => m.levels.split(',')))];
      const cost = db.prepare('SELECT * FROM country_costs WHERE country=?').get(code);
      const crit = [];
      const add = (key, label, max, status, points, detail) => crit.push({ key, label, max, status, points, detail });

      // 1. Field
      if (cms.length) add('field', T('التخصص', 'Field'), 25, 'ok', 25, T(`يتوفر في المنصة: ${cms.map((m) => nm(majorRows[m.major].name, lang)).join('، ')} (لغة التدريس: ${courseLangs.join('/').toUpperCase()}).`, `Documented: ${cms.map((m) => nm(majorRows[m.major].name, lang)).join(', ')} (teaching language: ${courseLangs.join('/').toUpperCase()}).`));
      else add('field', T('التخصص', 'Field'), 25, 'unknown', 0, T('لا يوجد توثيق بعد لعرض هذا التخصص في هذه الدولة؛ هذا لا يعني أنه غير متاح، بل أننا لم نوثّقه.', 'Not documented yet for this country. That does not mean it is unavailable, only that we have not documented it.'));
      // 2. Level
      if (P.level) {
        if (!cms.length) add('level', T('المرحلة الدراسية', 'Study level'), 10, 'unknown', 0, T('غير موثّق بعد.', 'Not documented yet.'));
        else if (courseLevels.includes(P.level)) add('level', T('المرحلة الدراسية', 'Study level'), 10, 'ok', 10, T('المرحلة التي تريدها متوفرة.', 'Your chosen level is offered.'));
        else add('level', T('المرحلة الدراسية', 'Study level'), 10, 'bad', 0, T(`الموثّق لدينا: ${courseLevels.join('/')} وليس مرحلتك.`, `Documented levels: ${courseLevels.join('/')}, not yours.`));
      }
      // 3. Language fit (study languages + English level)
      if (P.langs.length) {
        const usable = courseLangs.filter((l) => P.langs.includes(l));
        if (!cms.length) add('language', T('لغة الدراسة', 'Study language'), 15, 'unknown', 0, T('غير موثّق بعد.', 'Not documented yet.'));
        else if (!usable.length) add('language', T('لغة الدراسة', 'Study language'), 15, 'bad', 0, T(`التدريس بـ ${courseLangs.join('/').toUpperCase()} وأنت لم تختر هذه اللغة.`, `Taught in ${courseLangs.join('/').toUpperCase()}, which you did not select.`));
        else if (usable.length === 1 && usable[0] === 'en' && (P.english === 'none' || P.english === 'basic')) add('language', T('لغة الدراسة', 'Study language'), 15, 'partial', 7, T('التدريس بالإنجليزية ومستواك الحالي يحتاج رفعًا قبل التقديم.', 'Taught in English; your level needs improving before applying.'));
        else add('language', T('لغة الدراسة', 'Study language'), 15, 'ok', 15, T(`تدرس بلغة تجيدها (${usable.join('/').toUpperCase()}).`, `Taught in a language you can use (${usable.join('/').toUpperCase()}).`));
      }
      // 4. Budget
      if (budgetIdx >= 0) {
        if (!cost) add('budget', T('الميزانية', 'Budget'), 15, 'unknown', 0, T('تكلفة الدراسة غير موثّقة بعد لهذه الدولة.', 'Tuition level not documented yet.'));
        else if (TIERS.indexOf(cost.tier) <= budgetIdx) add('budget', T('الميزانية', 'Budget'), 15, 'ok', 15, T(`${tierName[cost.tier]}؛ يناسب ميزانيتك. ${cost.note || ''}`, `${tierName[cost.tier]}; fits your budget. ${cost.note || ''}`));
        else add('budget', T('الميزانية', 'Budget'), 15, 'bad', 0, T(`${tierName[cost.tier]}؛ أعلى من ميزانيتك. ${cost.note || ''}`, `${tierName[cost.tier]}; above your budget. ${cost.note || ''}`));
      }
      // 5. Funding
      if (needsFunding) {
        if (has(rows, 'scholarships')) add('funding', T('التمويل والمنح', 'Funding'), 10, 'ok', 10, T('توجد معلومات موثّقة عن المنح، وتفاصيلها في ملف الدولة أدناه. قارن شروطها بمعدلك.', 'Documented scholarship information is in the country file below. Compare its conditions with your grades.'));
        else add('funding', T('التمويل والمنح', 'Funding'), 10, 'unknown', 0, T('لا توجد منح موثّقة بعد لهذه الدولة.', 'No documented scholarships yet.'));
      }
      // 6. Work
      if (wantsWork) {
        if (has(rows, 'work')) add('work', T('العمل', 'Work'), 10, 'ok', 10, T('قواعد العمل أثناء الدراسة/بعدها موثّقة.', 'Work rules (during/after study) are documented.'));
        else add('work', T('العمل', 'Work'), 10, 'unknown', 0, T('قواعد العمل غير موثّقة بعد.', 'Work rules not documented yet.'));
      }
      // 7. Residency
      if (wantsResidency) {
        if (has(rows, 'residency')) add('residency', T('الإقامة', 'Residency'), 10, 'ok', 10, T('مسار الإقامة/التأشيرة موثّق.', 'Residence/visa route is documented.'));
        else add('residency', T('الإقامة', 'Residency'), 10, 'unknown', 0, T('الإقامة غير موثّقة بعد.', 'Residency not documented yet.'));
      }
      // 8. Nationality-specific
      if (P.nat) {
        const n = db.prepare("SELECT COUNT(*) n FROM facts WHERE country=? AND status='published' AND (',' || nationality || ',') LIKE ?").get(code, `%,${P.nat},%`).n;
        if (n) add('nat', T('جنسيتك', 'Your nationality'), 5, 'ok', 5, T(`يوجد ${n} حقيقة موثّقة تخص جنسيتك.`, `${n} documented fact(s) specific to your nationality.`));
      }
      // 9. Family
      if (P.family !== 'alone') {
        if (has(rows, 'housing') || has(rows, 'life')) add('family', T('الأسرة', 'Family'), 5, 'ok', 5, T('توجد معلومات عن السكن/المعيشة، وتحقق من سياسة المرافقين.', 'Housing/life information exists; check the dependants policy.'));
        else add('family', T('الأسرة', 'Family'), 5, 'unknown', 0, T('السكن والمعيشة غير موثّقين بعد، وهما مهمان لك مع أسرتك.', 'Housing and living costs not documented yet, which matter with a family.'));
      }
      // 10. Return plan: recognition of the degree
      if (P.plan === 'return') {
        if (has(rows, 'recognition')) add('recognition', T('الاعتراف بالشهادة', 'Degree recognition'), 5, 'ok', 5, T('معلومات الاعتراف بالشهادات موثّقة.', 'Degree recognition is documented.'));
        else add('recognition', T('الاعتراف بالشهادة', 'Degree recognition'), 5, 'unknown', 0, T('لأنك تنوي العودة: اسأل جهة الاعتراف في بلدك عن قبول شهادة هذه الدولة قبل التقديم.', 'You plan to return: ask your home recognition body about this country’s degrees before applying.'));
      }
      // 11. Reliability of the documentation
      const verified = db.prepare("SELECT COUNT(DISTINCT category) n FROM facts WHERE country=? AND status='published' AND confidence='verified'").get(code).n;
      const rel = verified >= 8 ? 5 : verified >= 3 ? 3 : 1;
      add('reliability', T('موثوقية المعلومات', 'Reliability'), 5, rel >= 3 ? 'ok' : 'partial', rel, verified >= 3 ? T(`${verified} أقسام مراجَعة ومؤكَّدة.`, `${verified} sections reviewed and confirmed.`) : T('معظم معلومات هذه الدولة أولية (عينة) وتحتاج تأكيدًا من المصدر الرسمي.', 'Most information for this country is preliminary and needs confirmation at the official source.'));

      const max = crit.reduce((a, x) => a + x.max, 0), got = crit.reduce((a, x) => a + x.points, 0);
      const percent = max ? Math.round((got / max) * 100) : 0;
      const okList = crit.filter((x) => x.status === 'ok' && x.key !== 'reliability');
      const gaps = crit.filter((x) => x.status !== 'ok');
      return { c, rows, cms, courseLangs, courseLevels, cost, crit, percent, okList, gaps, documentedCats: CATS.filter((k) => has(rows, k)), is_home: code === home };
    };

    const evals = candidates.map(evaluate).filter(Boolean).sort((a, b) => b.percent - a.percent || b.documentedCats.length - a.documentedCats.length || a.c.code.localeCompare(b.c.code));
    let top = evals.slice(0, 5);
    const mine = evals.find((e) => e.is_home);
    if (mine && !top.includes(mine)) top = [...top.slice(0, 4), mine];
    const label = (p) => (p >= 75 ? T('مطابقة قوية', 'Strong fit') : p >= 50 ? T('مطابقة جيدة', 'Good fit') : T('مطابقة جزئية', 'Partial fit'));

    // Language tests useful for the destinations' teaching languages.
    const tests = (langs) => db.prepare('SELECT * FROM language_tests').all().filter((t) => langs.includes(t.language) || (langs.length === 0 && t.language === 'en'))
      .map((t) => ({ name: t.name, language: t.language, purpose: pick(t.purpose, lang).text, accepted: pick(t.accepted, lang).text, url: t.url || null }));

    const uniOf = (code) => {
      const rows = db.prepare(`SELECT u.id,u.name,u.url, (SELECT r.rank_text FROM university_rankings r WHERE r.country=u.country AND r.uni_name=u.name AND r.subject IS NULL ORDER BY r.year DESC LIMIT 1) rank_text,
        (SELECT r.system FROM university_rankings r WHERE r.country=u.country AND r.uni_name=u.name AND r.subject IS NULL ORDER BY r.year DESC LIMIT 1) sys,
        (SELECT COUNT(*) FROM university_majors um WHERE um.university=u.id AND um.major IN (${targets.map(() => '?').join(',') || "''"})) match_major
        FROM universities u WHERE u.country=? ORDER BY match_major DESC, (rank_text IS NULL), CAST(REPLACE(rank_text,'=','') AS INTEGER) LIMIT 5`).all(...targets, code);
      return rows.map((u) => ({ name: u.name, url: u.url, rank: u.rank_text, system: u.sys, offers_major: u.match_major > 0 }));
    };

    const catLabel = { admission: T('القبول والتقديم', 'Admission & applying'), tuition: T('الرسوم الدراسية', 'Tuition'), housing: T('السكن', 'Housing'), residency: T('الإقامة والتأشيرة', 'Residency & visa'), work: T('العمل', 'Work'),
      scholarships: T('المنح', 'Scholarships'), life: T('الحياة والمعيشة', 'Life & living'), recognition: T('الاعتراف بالشهادة', 'Degree recognition'), doctorate: T('الدكتوراه', 'Doctorate') };

    const CONF = { verified: 3, auto: 2, sample: 1 };
    const destinations = top.map((e, i) => {
      const dossier = CATS.map((k) => {
        const fs = e.rows.filter((f) => f.category === k).sort((a, b) => (CONF[b.confidence] || 0) - (CONF[a.confidence] || 0) || (b.major ? 1 : 0) - (a.major ? 1 : 0)).slice(0, 3);
        return { cat: k, label: catLabel[k], documented: fs.length > 0, facts: fs.map((f) => ({ text: pick(f.text, lang).text, confidence: f.confidence, verified_at: f.verified_at, source_name: sources[f.source_id]?.name || null, source_url: f.source_url || sources[f.source_id]?.url || null, for_you: !!(f.nationality && P.nat && f.nationality.includes(P.nat)) })) };
      });
      const whyYes = e.okList.slice(0, 4).map((x) => `${x.label}: ${x.detail}`);
      const whyCheck = e.gaps.map((x) => `${x.label}: ${x.detail}`);
      const langs = [...new Set([...e.courseLangs, ...(P.langs.length ? [] : [])])];
      const verify = [];
      if (dossier.some((d) => d.facts.some((f) => f.confidence !== 'verified'))) verify.push(T('بعض معلومات هذه الدولة أولية؛ تأكد منها من المصدر الرسمي المرفق تحت كل بند.', 'Some information for this country is preliminary; confirm it at the official source attached to each item.'));
      if (P.gpa && needsFunding) verify.push(T(`معدلك (${gpaName[P.gpa]}) قارنه بالحد الأدنى لأي منحة تتقدم لها؛ فكثير من المنح تضع حدًا أدنى للمعدل.`, `Compare your grades (${gpaName[P.gpa]}) with each scholarship’s minimum; many set one.`));
      if (P.family === 'kids' || P.family === 'spouse') verify.push(T('تحقق من شروط استقدام الأسرة (التأشيرة والتأمين والسكن) في المصدر الرسمي.', 'Check the rules for bringing your family (visa, insurance, housing) at the official source.'));
      return {
        rank: i + 1, code: e.c.code, name: nm(e.c.name, lang), percent: e.percent, no_data: e.is_home && e.documentedCats.length < 3, label: (e.is_home && e.documentedCats.length < 3) ? T('لم نوثّق بلدك بعد', 'Your country is not documented yet') : label(e.percent), is_home: e.is_home,
        criteria: e.crit.map((x) => ({ key: x.key, label: x.label, status: x.status, points: x.points, max: x.max, detail: x.detail })),
        why_yes: whyYes, why_check: whyCheck, verify,
        offered: e.cms.map((m) => ({ major: nm(majorRows[m.major].name, lang), languages: m.languages.split(','), levels: m.levels.split(',') })),
        cost: e.cost ? { tier: e.cost.tier, label: tierName[e.cost.tier], note: e.cost.note, source: sources[e.cost.source_id] ? { name: sources[e.cost.source_id].name, url: sources[e.cost.source_id].url } : null } : null,
        dossier, documented_categories: e.documentedCats.length, total_categories: CATS.length,
        universities: uniOf(e.c.code), language_tests: tests(e.courseLangs.length ? e.courseLangs : ['en']), langs,
      };
    });

    // "Why not": the strongest reason a documented country ranked lower (max 4).
    const shown = new Set(top.map((e) => e.c.code));
    const whyNot = evals.filter((e) => !shown.has(e.c.code)).slice(0, 4).map((e) => {
      const g = e.gaps.sort((a, b) => b.max - a.max)[0];
      return { code: e.c.code, name: nm(e.c.name, lang), percent: e.percent, reason: g ? `${g.label}: ${g.detail}` : '' };
    });

    // Readiness: strengths, risks, tips derived from the answers only.
    const readiness = [];
    const needsEn = destinations.some((d) => d.langs.includes('en'));
    if (needsEn && (P.english === 'none' || P.english === 'basic')) readiness.push({ kind: 'risk', text: T('مستوى الإنجليزية لديك هو أول عائق محتمل: معظم الوجهات تدرّس بها. ابدأ الاستعداد لاختبار معتمد الآن لأنه يستغرق أشهرًا.', 'English is your likeliest first obstacle: most destinations teach in it. Start preparing for an accepted test now; it takes months.') });
    if (P.english === 'good' || P.english === 'cert') readiness.push({ kind: 'strength', text: T('مستوى إنجليزيتك يفتح لك أكبر عدد من البرامج.', 'Your English opens the widest range of programmes.') });
    if (P.gpa === 'a' || P.gpa === 'b') readiness.push({ kind: 'strength', text: T('معدلك قوي، وهذا يرفع فرصك في المنح التي تشترط حدًا أدنى مرتفعًا للمعدل.', 'Your grades are strong, which helps with scholarships that set a high minimum.') });
    if ((P.gpa === 'c' || P.gpa === 'd') && needsFunding) readiness.push({ kind: 'risk', text: T('المنح تنافسية وغالبًا تشترط معدلًا مرتفعًا؛ ضع خطة بديلة (جامعات منخفضة الرسوم أو دراسة ممولة ذاتيًا).', 'Scholarships are competitive and often require high grades; keep a fallback (low-tuition universities or self-funding).') });
    if (P.intake === 'soon') readiness.push({ kind: 'risk', text: T('موعد قريب: قد تكون مواعيد التقديم للمنح وبعض الجامعات قد انتهت. تحقق من المواعيد أولًا، وفكّر في الدورة التالية كخطة بديلة.', 'Tight timeline: scholarship and some university deadlines may have passed. Check deadlines first and keep the next intake as a fallback.') });
    if (P.intake === 'later') readiness.push({ kind: 'strength', text: T('أمامك وقت كافٍ لتحسين اللغة وجمع الوثائق والتقديم للمنح بهدوء.', 'You have time to improve language, gather documents and apply for scholarships calmly.') });
    if (P.family !== 'alone') readiness.push({ kind: 'tip', text: T('سفرك مع أسرتك يغيّر الحسابات: تكلفة السكن والتأمين وتأشيرة المرافقين. اجعلها معيارًا أساسيًا عند المقارنة.', 'Travelling with family changes the maths: housing, insurance and dependants’ visas. Make them a main criterion.') });
    if (P.plan === 'return') readiness.push({ kind: 'tip', text: T('بما أنك تنوي العودة: تأكد قبل التقديم أن شهادة الدولة التي تختارها معترف بها في بلدك.', 'Since you plan to return: confirm before applying that degrees from your chosen country are recognised at home.') });
    if (P.plan === 'settle') readiness.push({ kind: 'tip', text: T('هدفك الاستقرار: قدّم مسار الإقامة والعمل بعد التخرج على الرسوم عند الترتيب.', 'You aim to settle: weigh post-study work and residency routes above tuition when ranking.') });
    if (!readiness.length) readiness.push({ kind: 'tip', text: T('أجب عن مزيد من الأسئلة لنُحسّن التحليل.', 'Answer more questions to sharpen the analysis.') });

    // Comparison matrix of the top 3.
    const t3 = destinations.slice(0, 3);
    const matrix = t3.length >= 2 ? [
      { row: T('نسبة المطابقة', 'Fit'), cells: t3.map((d) => d.no_data ? d.label : `${d.percent}% (${d.label})`) },
      { row: T('لغة الدراسة', 'Teaching language'), cells: t3.map((d) => d.langs.join('/').toUpperCase() || '—') },
      { row: T('الرسوم', 'Tuition'), cells: t3.map((d) => d.cost ? d.cost.label : T('غير موثّق بعد', 'Not documented yet')) },
      ...['scholarships', 'work', 'residency', 'housing'].map((k) => ({ row: catLabel[k], cells: t3.map((d) => (d.dossier.find((x) => x.cat === k).documented ? T('موثّق', 'Documented') : T('غير موثّق بعد', 'Not documented yet'))) })),
      { row: T('أقسام موثّقة', 'Sections documented'), cells: t3.map((d) => `${d.documented_categories}/${d.total_categories}`) },
    ] : [];

    // General roadmap (clearly labelled general guidance, not country facts).
    const phases = { soon: [T('الأسبوع 1–2', 'Week 1–2'), T('الأسبوع 2–4', 'Week 2–4'), T('الشهر 1–2', 'Month 1–2'), T('الشهر 2–3', 'Month 2–3'), T('الشهر 3–4', 'Month 3–4'), T('الشهر 4–6', 'Month 4–6'), T('قبل السفر', 'Before travel')],
      year: [T('الشهر 1', 'Month 1'), T('الشهر 1–2', 'Month 1–2'), T('الشهر 2–4', 'Month 2–4'), T('الشهر 3–6', 'Month 3–6'), T('الشهر 5–8', 'Month 5–8'), T('الشهر 8–11', 'Month 8–11'), T('قبل السفر', 'Before travel')],
      later: [T('الآن', 'Now'), T('خلال 3 أشهر', 'Within 3 months'), T('خلال 6 أشهر', 'Within 6 months'), T('بعد 6–9 أشهر', 'After 6–9 months'), T('بعد 9–12 شهرًا', 'After 9–12 months'), T('قبل الموعد بـ 3 أشهر', '3 months before'), T('قبل السفر', 'Before travel')] }[P.intake];
    const roadmap = [
      [T('ثبّت قائمتك النهائية', 'Fix your shortlist'), T(`اختر وجهتين إلى ثلاث من الوجهات أعلاه وتخصصًا واضحًا (${targetNames.join('، ') || '—'}).`, `Pick two or three destinations above and a clear major (${targetNames.join(', ') || '—'}).`)],
      [T('اقرأ شروط القبول من مصدرها', 'Read admission rules at the source'), T('افتح الصفحة الرسمية لكل برنامج، وسجّل المعدل المطلوب، ولغة الدراسة، والمواعيد النهائية، ورسوم التقديم.', 'Open each programme’s official page and note required grades, language, deadlines and application fee.')],
      [T('اللغة', 'Language'), T('حدّد الاختبار المقبول والدرجة المطلوبة واحجز موعدًا مبكرًا (انظر الاختبارات في ملف كل دولة).', 'Identify the accepted test and required score and book early (see the tests in each country file).')],
      [T('جهّز الوثائق', 'Prepare documents'), T('ابدأ بالتصديق والترجمة المعتمدة لأنهما أبطأ خطوة (القائمة أدناه).', 'Start with attestation and certified translation; they are the slowest step (checklist below).')],
      [T('قدّم على البرامج والمنح', 'Apply to programmes and scholarships'), T('قدّم على أكثر من برنامج (طموح، مناسب، آمن) وراجع مواعيد المنح فهي غالبًا أبكر من الجامعات.', 'Apply to several programmes (reach, match, safe) and check scholarship deadlines; they are often earlier than universities.')],
      [T('بعد القبول', 'After the offer'), T('قدّم على التأشيرة/الإقامة، رتّب السكن والتأمين الصحي، وأثبت قدرتك المالية إن طُلب.', 'Apply for visa/residence, arrange housing and health insurance, and prove funds if required.')],
      [T('قبل السفر', 'Before travel'), T('احجز السفر، وانسخ وثائقك رقميًا، وتواصل مع الجامعة بشأن الاستقبال والتسجيل.', 'Book travel, keep digital copies of documents and contact the university about arrival and enrolment.')],
    ].map(([title, text], i) => ({ when: phases[i], title, text, kind: 'general' }));

    const docs = [
      T('جواز سفر ساري (يفضّل ألا تقل صلاحيته عن 6 أشهر بعد الوصول)', 'Valid passport (ideally 6+ months beyond arrival)'),
      P.level === 'doctorate' ? T('شهادة الماجستير وكشف الدرجات، مصدّقان ومترجمان', 'Master’s certificate and transcript, attested and translated')
        : P.level === 'master' ? T('شهادة البكالوريوس وكشف الدرجات، مصدّقان ومترجمان', 'Bachelor’s certificate and transcript, attested and translated')
          : T('شهادة الثانوية وكشف الدرجات، مصدّقان ومترجمان', 'High-school certificate and transcript, attested and translated'),
      T('شهادة اللغة المطلوبة (أو إعفاء إن كانت الدراسة بلغتك)', 'Required language certificate (or an exemption)'),
      T('السيرة الذاتية وخطاب الدافع', 'CV and motivation letter'),
      P.level !== 'bachelor' ? T('خطابا توصية أكاديميان' + (P.level === 'doctorate' ? ' ومقترح بحث وموافقة مشرف' : ''), 'Two academic references' + (P.level === 'doctorate' ? ', a research proposal and a supervisor’s agreement' : '')) : null,
      T('صور شخصية بمواصفات الجهة الرسمية', 'Passport photos to the required specification'),
      T('إثبات القدرة المالية أو خطاب المنحة (إن طُلب)', 'Proof of funds or scholarship letter (if requested)'),
      T('تأمين صحي، وشهادة حسن سيرة إن طُلبت', 'Health insurance and a police certificate if requested'),
    ].filter(Boolean);

    const ask = [
      T('هل يوجد إعفاء من شرط اللغة، وما أدنى درجة مقبولة؟', 'Is there a language waiver, and what is the minimum accepted score?'),
      T('ما المواعيد النهائية الدقيقة لهذه الدورة، وهل التقديم متجدد؟', 'What are the exact deadlines for this intake, and are applications rolling?'),
      T('ما إجمالي التكلفة السنوية (الرسوم + المعيشة) لطالب من بلدي؟', 'What is the total annual cost (tuition + living) for a student from my country?'),
      T('هل أنا مؤهل لمنح الجامعة أو الحكومة، وما شروطها وموعدها؟', 'Am I eligible for university or government scholarships, and what are the conditions and dates?'),
      T('هل يُقبل تحويل ساعاتي أو معادلة مقرراتي السابقة؟', 'Are my previous credits transferable?'),
      T('ما خيارات السكن وكيف أحجز قبل الوصول؟', 'What housing is available and how do I book before arriving?'),
    ];

    const week = [
      T('اليوم: اختر وجهتين من التقرير وافتح صفحتيهما الرسميتين.', 'Today: pick two destinations and open their official pages.'),
      T('هذا الأسبوع: دوّن شروط القبول والمواعيد في جدول واحد.', 'This week: record admission rules and deadlines in one table.'),
      T('خلال 30 يومًا: احجز اختبار اللغة وابدأ التصديق والترجمة.', 'Within 30 days: book the language test and start attestation/translation.'),
      T('خلال 60 يومًا: قدّم على برنامجين على الأقل ومنحة واحدة.', 'Within 60 days: apply to at least two programmes and one scholarship.'),
    ];

    const jobs = targets.length && careers.careers[targets[0]] ? careers.careers[targets[0]][0] : null;
    res.json({
      generated: new Date().toISOString().slice(0, 10),
      profile: { nat: P.nat, level: P.level, gpa: P.gpa ? gpaName[P.gpa] : null, budget: P.budget ? tierName[P.budget] : null, funding: P.funding, english: P.english, intake: P.intake, family: P.family, plan: P.plan, goals: P.goals, langs: P.langs, interests: P.interests, where: P.where },
      majors: { targets: targetNames, suggested },
      readiness, destinations, why_not: whyNot, matrix,
      roadmap, documents: docs, ask, plan: week,
      market: jobs ? { region: careers.region, period: careers.period, title: pick(jobs.title, lang).text, growth: jobs.growth, url: jobs.url, major: targetNames[0] } : null,
      certifications: targets.length ? (certs.certs[targets[0]] || []).slice(0, 4).map((c) => ({ name: pick(c.name, lang).text, body: pick(c.body, lang).text })) : [],
      coverage: { assessed: assessed.length, total: totalCountries },
    });
  });
};
