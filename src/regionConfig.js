export const LOCALE_STORAGE_KEY = 'lifelog-locale';

export const REGIONS = {
  AU: {
    code: 'AU',
    name: 'Australia',
    currency: 'AUD',
    locale: 'en-AU',
    tempUnit: 'C',
    defaultLang: 'en',
    defaultCity: 'Melbourne',
    rateFromAud: 1,
    helpline: { name: 'healthdirect & PANDA', phone: '1800 022 222 · 1300 726 306', url: 'https://www.healthdirect.gov.au/' },
    cities: [
      { name: 'Melbourne', timezone: 'Australia/Melbourne' },
      { name: 'Sydney', timezone: 'Australia/Sydney' },
      { name: 'Brisbane', timezone: 'Australia/Brisbane' },
      { name: 'Perth', timezone: 'Australia/Perth' },
      { name: 'Adelaide', timezone: 'Australia/Adelaide' },
      { name: 'Hobart', timezone: 'Australia/Hobart' },
      { name: 'Canberra', timezone: 'Australia/Canberra' },
      { name: 'Darwin', timezone: 'Australia/Darwin' },
    ],
    shops: [
      { name: 'Chemist Warehouse', url: q => 'https://www.chemistwarehouse.com.au/search?searchtext=' + encodeURIComponent(q) },
      { name: 'Woolworths', url: q => 'https://www.woolworths.com.au/shop/search/products?searchTerm=' + encodeURIComponent(q) },
      { name: 'Coles', url: q => 'https://www.coles.com.au/search/products?q=' + encodeURIComponent(q) },
      { name: 'Baby Bunting', url: q => 'https://www.babybunting.com.au/search?q=' + encodeURIComponent(q) },
    ],
  },
  NZ: {
    code: 'NZ',
    name: 'New Zealand',
    currency: 'NZD',
    locale: 'en-NZ',
    tempUnit: 'C',
    defaultLang: 'en',
    defaultCity: 'Auckland',
    rateFromAud: 1.09,
    helpline: { name: 'PlunketLine & Healthline', phone: '0800 933 922 · 0800 611 116', url: 'https://www.plunket.org.nz/' },
    cities: [
      { name: 'Auckland', timezone: 'Pacific/Auckland' },
      { name: 'Wellington', timezone: 'Pacific/Auckland' },
    ],
    shops: [
      { name: 'Chemist Warehouse NZ', url: q => 'https://www.chemistwarehouse.co.nz/search?searchtext=' + encodeURIComponent(q) },
      { name: 'Woolworths NZ', url: q => 'https://www.woolworths.co.nz/shop/searchproducts?search=' + encodeURIComponent(q) },
      { name: 'Baby Factory', url: q => 'https://www.babyfactory.co.nz/search?q=' + encodeURIComponent(q) },
    ],
  },
  GB: {
    code: 'GB',
    name: 'United Kingdom',
    currency: 'GBP',
    locale: 'en-GB',
    tempUnit: 'C',
    defaultLang: 'en',
    defaultCity: 'London',
    rateFromAud: 0.51,
    helpline: { name: 'NHS 111 & PANDAS UK', phone: '111 · 0808 1961 776', url: 'https://www.nhs.uk/conditions/baby/' },
    cities: [
      { name: 'London', timezone: 'Europe/London' },
      { name: 'Manchester', timezone: 'Europe/London' },
    ],
    shops: [
      { name: 'Boots UK', url: q => 'https://www.boots.com/sitesearch?searchTerm=' + encodeURIComponent(q) },
      { name: 'Tesco', url: q => 'https://www.tesco.com/groceries/en-GB/search?query=' + encodeURIComponent(q) },
      { name: 'John Lewis', url: q => 'https://www.johnlewis.com/search?search-term=' + encodeURIComponent(q) },
    ],
  },
  US: {
    code: 'US',
    name: 'United States',
    currency: 'USD',
    locale: 'en-US',
    tempUnit: 'F',
    defaultLang: 'en',
    defaultCity: 'New York',
    rateFromAud: 0.65,
    helpline: { name: '988 Lifeline & PSI', phone: '988 · 1-800-944-4773', url: 'https://www.postpartum.net/' },
    cities: [
      { name: 'New York', timezone: 'America/New_York' },
      { name: 'Los Angeles', timezone: 'America/Los_Angeles' },
    ],
    shops: [
      { name: 'Target US', url: q => 'https://www.target.com/s?searchTerm=' + encodeURIComponent(q) },
      { name: 'Walmart', url: q => 'https://www.walmart.com/search?q=' + encodeURIComponent(q) },
      { name: 'CVS Pharmacy', url: q => 'https://www.cvs.com/search?searchTerm=' + encodeURIComponent(q) },
    ],
  },
  CA: {
    code: 'CA',
    name: 'Canada',
    currency: 'CAD',
    locale: 'en-CA',
    tempUnit: 'C',
    defaultLang: 'en',
    defaultCity: 'Toronto',
    rateFromAud: 0.91,
    helpline: { name: 'Health811 & 988 Canada', phone: '811 · 988', url: 'https://www.canada.ca/en/public-health.html' },
    cities: [
      { name: 'Toronto', timezone: 'America/Toronto' },
      { name: 'Vancouver', timezone: 'America/Vancouver' },
    ],
    shops: [
      { name: 'Shoppers Drug Mart', url: q => 'https://www.shoppersdrugmart.ca/search?text=' + encodeURIComponent(q) },
      { name: 'Walmart Canada', url: q => 'https://www.walmart.ca/en/search?q=' + encodeURIComponent(q) },
    ],
  },
  SG: {
    code: 'SG',
    name: 'Singapore',
    currency: 'SGD',
    locale: 'en-SG',
    tempUnit: 'C',
    defaultLang: 'en',
    defaultCity: 'Singapore',
    rateFromAud: 0.87,
    helpline: { name: 'HealthHub & SOS', phone: '1767', url: 'https://www.healthhub.sg/' },
    cities: [{ name: 'Singapore', timezone: 'Asia/Singapore' }],
    shops: [
      { name: 'FairPrice', url: q => 'https://www.fairprice.com.sg/search?query=' + encodeURIComponent(q) },
      { name: 'Watsons SG', url: q => 'https://www.watsons.com.sg/search?text=' + encodeURIComponent(q) },
    ],
  },
  FR: {
    code: 'FR',
    name: 'France',
    currency: 'EUR',
    locale: 'fr-FR',
    tempUnit: 'C',
    defaultLang: 'fr',
    defaultCity: 'Paris',
    rateFromAud: 0.61,
    helpline: { name: 'SAMU & 3114', phone: '15 · 3114', url: 'https://www.ameli.fr/' },
    cities: [{ name: 'Paris', timezone: 'Europe/Paris' }],
    shops: [
      { name: 'Carrefour', url: q => 'https://www.carrefour.fr/s?q=' + encodeURIComponent(q) },
      { name: 'Aubert', url: q => 'https://www.aubert.com/recherche?q=' + encodeURIComponent(q) },
    ],
  },
  ES: {
    code: 'ES',
    name: 'España',
    currency: 'EUR',
    locale: 'es-ES',
    tempUnit: 'C',
    defaultLang: 'es',
    defaultCity: 'Madrid',
    rateFromAud: 0.61,
    helpline: { name: 'Emergencias & 024', phone: '112 · 024', url: 'https://www.sanidad.gob.es/' },
    cities: [{ name: 'Madrid', timezone: 'Europe/Madrid' }],
    shops: [
      { name: 'El Corte Inglés', url: q => 'https://www.elcorteingles.es/search/?s=' + encodeURIComponent(q) },
      { name: 'PromoFarma', url: q => 'https://www.promofarma.com/es/search?q=' + encodeURIComponent(q) },
    ],
  },
  DE: {
    code: 'DE',
    name: 'Deutschland',
    currency: 'EUR',
    locale: 'de-DE',
    tempUnit: 'C',
    defaultLang: 'de',
    defaultCity: 'Berlin',
    rateFromAud: 0.61,
    helpline: { name: 'Ärztlicher Dienst & 112', phone: '116 117 · 112', url: 'https://www.kindergesundheit-info.de/' },
    cities: [{ name: 'Berlin', timezone: 'Europe/Berlin' }],
    shops: [
      { name: 'dm-drogerie markt', url: q => 'https://www.dm.de/search?query=' + encodeURIComponent(q) },
      { name: 'ROSSMANN', url: q => 'https://www.rossmann.de/de/search/?text=' + encodeURIComponent(q) },
    ],
  },
  JP: {
    code: 'JP',
    name: '日本 (Japan)',
    currency: 'JPY',
    locale: 'ja-JP',
    tempUnit: 'C',
    defaultLang: 'ja',
    defaultCity: 'Tokyo',
    rateFromAud: 99,
    helpline: { name: '子ども医療電話相談 (#8000)', phone: '#8000 · 119', url: 'https://www.cfa.go.jp/' },
    cities: [{ name: 'Tokyo', timezone: 'Asia/Tokyo' }],
    shops: [
      { name: 'Akachan Honpo', url: q => 'https://shop.akachan.jp/shop/goods/search.aspx?search=x&keyword=' + encodeURIComponent(q) },
      { name: 'Matsumoto Kiyoshi', url: q => 'https://www.matsukiyococokara-online.com/store/catalogsearch/result/?q=' + encodeURIComponent(q) },
    ],
  },
};

export function detectLocalePrefs() {
  let tz = '';
  let navLang = '';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    navLang = (typeof navigator !== 'undefined' && navigator.language) || '';
  } catch {}
  let country = 'AU';
  for (const reg of Object.values(REGIONS)) {
    if (reg.cities.some(c => c.timezone === tz)) {
      country = reg.code;
      break;
    }
  }
  const region = REGIONS[country] || REGIONS.AU;
  const matchedCity = region.cities.find(c => c.timezone === tz)?.name || region.defaultCity;
  const shortLang = navLang.slice(0, 2).toLowerCase();
  const lang = country === 'AU'
    ? 'en'
    : (['en', 'fr', 'es', 'de', 'ja'].includes(shortLang) ? shortLang : region.defaultLang);
  return { country: region.code, city: matchedCity, lang, autoTranslate: country !== 'AU' && lang !== 'en' };
}

export function loadLocalePrefs() {
  try {
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const region = REGIONS[parsed?.country] || REGIONS.AU;
      const city = region.cities.some(c => c.name === parsed?.city) ? parsed.city : region.defaultCity;
      const lang = ['en', 'fr', 'es', 'de', 'ja'].includes(parsed?.lang) ? parsed.lang : region.defaultLang;
      return { country: region.code, city, lang, autoTranslate: Boolean(parsed?.autoTranslate) };
    }
  } catch {}
  return detectLocalePrefs();
}

export function saveLocalePrefs(prefs) {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new Event('lifelog-locale-changed'));
  } catch {}
}

export function formatLocalPrice(audAmount, countryCode = 'AU') {
  if (!Number.isFinite(audAmount)) return '';
  const reg = REGIONS[countryCode] || REGIONS.AU;
  const converted = audAmount * reg.rateFromAud;
  return new Intl.NumberFormat(reg.locale, {
    style: 'currency',
    currency: reg.currency,
    maximumFractionDigits: reg.currency === 'JPY' ? 0 : 2,
  }).format(converted);
}

export function formatTemp(tempC, countryCode = 'AU') {
  if (!Number.isFinite(tempC)) return '';
  const reg = REGIONS[countryCode] || REGIONS.AU;
  if (reg.tempUnit === 'F') {
    return `${Math.round((tempC * 9 / 5 + 32) * 10) / 10}°F`;
  }
  return `${Math.round(tempC * 10) / 10}°C`;
}

export function getRegionalHealthAlerts(countryCode = 'AU') {
  const alertsByCountry = {
    AU: [
      { id: 'au-nip', level: 'Schedule', title: 'National Immunisation Program (Australia)', detail: 'Free vaccines are due at birth, 2 months (from 6 weeks), 4, 6, 12 and 18 months, and 4 years. Ask your GP or council clinic.', url: 'https://www.health.gov.au/topics/immunisation/when-to-get-vaccinated/national-immunisation-program-schedule' },
      { id: 'au-safesleep', level: 'Guidance', title: 'Red Nose Australia · Safe Sleep Advisory', detail: 'Place baby on their back on a firm, flat mattress with head & face uncovered and smoke-free air.', url: 'https://rednose.org.au/section/safe-sleep' },
      { id: 'au-hd', level: '24/7 Nurse', title: 'healthdirect 1800 022 222 · PANDA 1300 726 306', detail: 'Free 24/7 registered nurse advice and perinatal mental health support across all Australian states.', url: 'https://www.healthdirect.gov.au/' },
    ],
    NZ: [
      { id: 'nz-plunket', level: '24/7 Nurse', title: 'PlunketLine 0800 933 922 · Healthline 0800 611 116', detail: 'Free 24/7 Well Child Tamariki Ora nurse and parenting advice across Aotearoa New Zealand.', url: 'https://www.plunket.org.nz/' },
      { id: 'nz-imm', level: 'Schedule', title: 'NZ National Immunisation Schedule', detail: 'Confirm 6-week, 3-month, and 5-month appointments with your GP or Tamariki Ora nurse.', url: 'https://info.health.nz/immunisations' },
    ],
    GB: [
      { id: 'uk-nhs', level: '24/7 Advice', title: 'NHS 111 & Start for Life UK', detail: 'Urgent non-emergency medical advice 24/7 and NHS infant feeding & safe sleep guidance.', url: 'https://www.nhs.uk/start-for-life/' },
    ],
    US: [
      { id: 'us-cdc', level: 'Guidance', title: 'CDC & AAP Safe Sleep & Immunisation', detail: 'Review age-aligned pediatric well-child checkups and safe sleep guidance with your pediatrician.', url: 'https://www.cdc.gov/parents/infants/' },
    ],
  };
  return alertsByCountry[countryCode] || [
    {
      id: `${countryCode}-local`,
      level: 'Local Care',
      title: `${REGIONS[countryCode]?.helpline?.name || 'Local Health Advice'} · ${REGIONS[countryCode]?.helpline?.phone || ''}`,
      detail: 'Verify immunisation schedules and urgent symptom advice with your local paediatrician or public health service.',
      url: REGIONS[countryCode]?.helpline?.url || 'https://www.who.int/',
    },
  ];
}
