import rawCatalog from '../../../content/choice-v1/catalog.json';
import records from '../../../content/choice-v1/en.json';
import de from '../../../content/choice-v1/locales/de.json';
import es from '../../../content/choice-v1/locales/es.json';
import fr from '../../../content/choice-v1/locales/fr.json';
import hi from '../../../content/choice-v1/locales/hi.json';
import it from '../../../content/choice-v1/locales/it.json';
import mbf from '../../../content/choice-v1/locales/mbf.json';
import ms from '../../../content/choice-v1/locales/ms.json';
import ru from '../../../content/choice-v1/locales/ru.json';
import uk from '../../../content/choice-v1/locales/uk.json';
import zh from '../../../content/choice-v1/locales/zh-Hans.json';
import type { SupportedLanguage } from '../../config/constants';

import type { CueMetadata, LocalizedCue } from './types';

export const CHOICE_VERSION = 5;
// The two explicit archive switches are independent of billing and app access.
export function choiceEnabled(): boolean {
  return (
    process.env.EXPO_PUBLIC_CONTENT_MODE === 'choice-v1' &&
    process.env.EXPO_PUBLIC_DISTRIBUTION === 'internal'
  );
}
const en = Object.fromEntries(records.map(({ id, text }) => [id, text]));
const banks: Record<SupportedLanguage, Record<string, string>> = {
  en,
  de,
  es,
  fr,
  hi,
  it,
  mbf,
  ms,
  ru,
  uk,
  'zh-Hans': zh,
};

export const choiceCatalog = rawCatalog as CueMetadata[];
export const choiceById = new Map(choiceCatalog.map((row) => [row.id, row]));

export function phrase(language: SupportedLanguage, id: string): string {
  const text = banks[language][id];
  if (!text || typeof text !== 'string') throw new Error('MISSING_PHRASE:' + language + ':' + id);
  return text;
}
export function choiceCue(language: SupportedLanguage, id: string): LocalizedCue {
  const row = choiceById.get(id);
  if (!row) throw new Error('MISSING_CHOICE:' + id);
  return {
    context: phrase(language, row.contextId!),
    support: phrase(language, row.supportId!),
    cue: phrase(language, row.actionId!),
  };
}
