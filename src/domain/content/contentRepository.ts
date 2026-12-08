import catalogJson from '../../../content/catalog.json';
import de from '../../../content/locales/de.json';
import en from '../../../content/locales/en.json';
import es from '../../../content/locales/es.json';
import fr from '../../../content/locales/fr.json';
import hi from '../../../content/locales/hi.json';
import it from '../../../content/locales/it.json';
import mbf from '../../../content/locales/mbf.json';
import ms from '../../../content/locales/ms.json';
import ru from '../../../content/locales/ru.json';
import uk from '../../../content/locales/uk.json';
import zhHans from '../../../content/locales/zh-Hans.json';
import type { SupportedLanguage } from '../../config/constants';

import type { CueMetadata, LocalizedCue } from './types';

const catalog = catalogJson as CueMetadata[];
const locales = { en, it, ru, uk, es, fr, de, hi, "zh-Hans": zhHans, ms, mbf } as Record<SupportedLanguage, Record<string, LocalizedCue>>;

// Reviewed combinations for internal phone testing. Resolve existing translations by
// component identity so the same idea reaches preview, Today and history.
const phases = ['menstrual', 'follicular', 'mid_cycle', 'luteal'] as const;
const reviewed = [
  ['action_10', 5, 2], ['action_17', 21, 16], ['action_18', 11, 17],
  ['action_22', 0, 68], ['support_68', 17, 39], ['support_13', 8, 11],
  ['action_0', 3, 5], ['support_16', 34, 37], ['support_28', 1, 17],
  ['menstrual_action_0', 8, 7], ['menstrual_action_11', 13, 42],
  ['follicular_action_1', 16, 6], ['follicular_action_11', 34, 0],
  ['mid_cycle_action_6', 5, 32], ['mid_cycle_action_11', 19, 11],
  ['luteal_action_7', 1, 0], ['luteal_action_0', 8, 7],
] as const;
function source(field: 'actionId' | 'supportId' | 'contextId', key: string) {
  const entry = catalog.find(item => item[field] === key);
  if (!entry) throw new Error('Missing reviewed component ' + key);
  return entry;
}
const bundles = reviewed.map(([actionId, supportIndex, contextIndex], index) => {
  const spokenAction = actionId.startsWith('support_');
  const action = source(spokenAction ? 'supportId' : 'actionId', actionId);
  const support = source('supportId', 'support_' + supportIndex);
  const context = source('contextId', 'context_' + contextIndex);
  const eligible = spokenAction || actionId.startsWith('action_') ? [...phases] : action.phases;
  const meta: CueMetadata = { ...action, id: 'review5_' + (index + 1), phases: eligible,
    tags: ['reviewed'], actionId, supportId: support.supportId, contextId: context.contextId };
  return { meta, action, spokenAction, support, context };
});
const reviewedCatalog = bundles.map(bundle => bundle.meta);

export function getCatalog(): CueMetadata[] {
  return process.env.EXPO_PUBLIC_BILLING_ENVIRONMENT === 'sandbox' ? reviewedCatalog : catalog;
}

export function getLocalizedCue(language: SupportedLanguage, id: string): LocalizedCue {
  const bundle = bundles.find(item => item.meta.id === id);
  if (bundle) {
    const bank = locales[language];
    return { cue: bank[bundle.action.id]![bundle.spokenAction ? 'support' : 'cue'], support: bank[bundle.support.id]!.support,
      context: bank[bundle.context.id]!.context };
  }
  const entry = locales[language][id] ?? locales.en[id];
  if (!entry) throw new Error(`MISSING_CUE:${id}`);
  return entry;
}

