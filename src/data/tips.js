// data/tips.js - sfaturi generale de buget, fiecare cu sursa ei oficiala.
// Aici sunt doar sursele; textele sunt in i18n.js (t.tips.items), scrise de noi, nu copiate.
// Reguli: doar institutii publice (banci centrale, autoritati, guverne, UE), pagini deschise si
// citite, nimic despre investitii sau produse. Dupa o reverificare, schimba CHECKED_ON.

export const CHECKED_ON = '2026-12-29';

const EU = { name: 'EBA, ESMA, EIOPA', lang: 'ro', url: 'https://www.eba.europa.eu/sites/default/files/2024-10/85eadec5-f197-4909-b909-c13e3480c21a/2023.0815_RO_02.pdf' };
const BNR = { name: 'BNR', lang: 'ro', url: 'https://www.bnr.ro/23876-educatie-financiara-pe-intelesul-tuturor' };
const ASF = { name: 'ASF', lang: 'ro', url: 'https://edutime.ro/cum-sa-iti-echilibrezi-bugetul-personal/' };
const FGDB = { name: 'FGDB', lang: 'ro', url: 'https://fgdb.ro/' };
const CFPB_RULE = { name: 'CFPB', country: 'us', lang: 'en', url: 'https://files.consumerfinance.gov/f/documents/cfpb_building_block_activities_analyzing-budgets_guide.pdf' };
const CFPB_FUND = { name: 'CFPB', country: 'us', lang: 'en', url: 'https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/' };
const FDIC = { name: 'FDIC', country: 'us', lang: 'en', url: 'https://www.fdic.gov/consumer-resource-center/2024-01/starting-small-can-lead-big-savings' };
const FCAC_BUDGET = { name: 'FCAC', country: 'ca', lang: 'en', url: 'https://www.canada.ca/en/financial-consumer-agency/services/make-budget.html' };
const FCAC_COUPLE = { name: 'FCAC', country: 'ca', lang: 'en', url: 'https://www.canada.ca/en/financial-consumer-agency/services/living-as-couple.html' };
const OSB = { name: 'OSB', country: 'ca', lang: 'en', url: 'https://ised-isde.canada.ca/site/office-superintendent-bankruptcy/en/making-your-budget' };
const CCPC_BUDGET = { name: 'CCPC', country: 'ie', lang: 'en', url: 'https://www.ccpc.ie/manage-your-money/day-to-day-finances/budgeting-resources/building-your-personal-budget-plan' };
const CCPC_DEBT = { name: 'CCPC', country: 'ie', lang: 'en', url: 'https://www.ccpc.ie/manage-your-money/financial-education-resources/money-matters/money-matters-short-course/taking-control-of-your-money/lesson-13-spot-the-signs-of-debt' };

/** In ordinea in care ajuta: intai bugetul, apoi rezerva, apoi restul. `id` = cheia din t.tips.items */
export const TIPS = [
  { id: 'essentials', sources: [EU] },
  { id: 'guide', sources: [ASF, CFPB_RULE] },
  { id: 'review', sources: [FCAC_BUDGET] },
  { id: 'early', sources: [FDIC] },
  { id: 'reserve', sources: [BNR, CFPB_FUND] },
  { id: 'yearly', sources: [CCPC_BUDGET] },
  { id: 'irregular', sources: [OSB] },
  { id: 'sharing', sources: [FCAC_COUPLE] },
  { id: 'debt', sources: [CCPC_DEBT] },
  { id: 'deposits', sources: [FGDB] },
];

/** Unde ceri ajutor gratuit in Romania. `id` = cheia din t.tips.help */
export const HELP = [
  { id: 'csalb', name: 'CSALB', lang: 'ro', url: 'https://csalb.ro/proceduri-2/' },
  { id: 'anpc', name: 'ANPC', lang: 'ro', url: 'https://www.anpc.ro/insolventa-persoane-fizice' },
];
