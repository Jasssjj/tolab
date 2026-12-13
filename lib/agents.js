// Seven regional agents. Together they partition ALL countries (no overlaps, no gaps):
// any code not listed explicitly falls to the last agent, so newly imported countries are always owned.
const R = (s) => s.split(/\s+/).filter(Boolean);
const AGENTS = [
  { id: 'a1', name: { en: 'Western Europe & Nordics', ar: 'أوروبا الغربية والشمالية' },
    countries: R('GB IE FR DE NL BE LU CH AT LI MC IS NO SE DK FI ES PT IT MT AD SM VA GR CY FO') },
  { id: 'a2', name: { en: 'Eastern Europe, Russia & Central Asia', ar: 'أوروبا الشرقية وروسيا وآسيا الوسطى' },
    countries: R('PL CZ SK HU RO BG HR SI RS BA ME MK AL XK EE LV LT UA BY MD RU TR GE AM AZ KZ UZ TM KG TJ') },
  { id: 'a3', name: { en: 'North & Latin America', ar: 'أمريكا الشمالية واللاتينية' },
    countries: R('US CA MX GT BZ HN SV NI CR PA CU DO HT JM BS BB TT CO VE EC PE BO BR PY UY AR CL GY SR PR AG BM KY DM GD GP MS KN LC VC TC VG GF GL') },
  { id: 'a4', name: { en: 'Middle East & North Africa', ar: 'الشرق الأوسط وشمال أفريقيا' },
    countries: R('EG SA AE QA KW BH OM JO LB SY IQ IR IL PS YE MA DZ TN LY SD MR') },
  { id: 'a5', name: { en: 'Sub-Saharan Africa', ar: 'أفريقيا جنوب الصحراء' },
    countries: R('ZA NG GH KE ET TZ UG RW SN CI CM AO MZ ZM ZW BW NA MW MG MU CD CG GA ML BF NE TD SO ER DJ SS BI SL LR GM GN GW TG BJ CV LS SZ SC KM ST GQ CF RE') },
  { id: 'a6', name: { en: 'East & Southeast Asia', ar: 'شرق آسيا وجنوب شرقها' },
    countries: R('CN JP KR KP TW HK MO MN SG MY TH VN ID PH KH LA MM BN TL') },
  { id: 'a7', name: { en: 'South Asia, Oceania & others', ar: 'جنوب آسيا وأوقيانوسيا وغيرها' },
    countries: R('IN PK BD LK NP BT MV AF AU NZ FJ PG WS TO VU SB KI FM MH PW NR TV PF NC NU GU') },
];
const LAST = AGENTS[AGENTS.length - 1];
const owner = {};
for (const a of AGENTS) for (const c of a.countries) { if (owner[c]) throw new Error('country owned twice: ' + c); owner[c] = a.id; }

const agentFor = (code) => AGENTS.find((a) => a.id === (owner[String(code).toUpperCase()] || LAST.id));

// What an agent may use. Social networks only through owner exports or official APIs, never scraping.
const POLICY = {
  allowedSources: ['government', 'university', 'website', 'social_export'],
  autoPublish: false,           // every collected fact stays PENDING until a human approves
  answersOnlyFromPublished: true,
};
module.exports = { AGENTS, agentFor, POLICY };
