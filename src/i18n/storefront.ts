import type { SupportedLanguage } from '../config/constants';

// Default written language by storefront, using ISO alpha-2 and alpha-3 country codes.
// English is the default for Singapore, unknown regions and unsupported languages.
const regions: Partial<Record<SupportedLanguage, readonly string[]>> = {
  'es': 'AR ARG BO BOL CL CHL CO COL CR CRI CU CUB DO DOM EC ECU ES ESP GQ GNQ GT GTM HN HND MX MEX NI NIC PA PAN PE PER PR PRI SV SLV UY URY VE VEN'.split(' '),
  'fr': 'TF ATF BJ BEN BF BFA BL BLM CI CIV CM CMR CD COD CG COG DJ DJI FR FRA GA GAB GN GIN GP GLP GF GUF LU LUX MF MAF MC MCO MQ MTQ MU MUS YT MYT NC NCL PF PYF RE REU PM SPM SC SYC TG TGO WF WLF'.split(' '),
  'de': 'AT AUT CH CHE DE DEU LI LIE'.split(' '),
  'ru': 'BY BLR KZ KAZ RU RUS'.split(' '),
  'ms': 'BN BRN CC CCK MY MYS'.split(' '),
  'zh-Hans': 'CN CHN'.split(' '),
  'hi': 'IN IND'.split(' '),
  'it': 'IT ITA SM SMR VA VAT'.split(' '),
  'uk': 'UA UKR'.split(' '),
};

export function languageForStorefront(country?: string | null): SupportedLanguage {
  const code = country?.toUpperCase();
  if (!code) return 'en';
  for (const [language, countries] of Object.entries(regions)) {
    if (countries.includes(code)) return language as SupportedLanguage;
  }
  return 'en';
}
