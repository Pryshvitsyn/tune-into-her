import { buildSuffix } from './testBuild';

export const storageKeys = {
  cycleSettings: 'partner-cycle.cycle-settings.v1' + buildSuffix,
  preferences: 'partner-cycle:preferences:v1' + buildSuffix,
  selections: 'partner-cycle:daily-selections:v1' + buildSuffix,
  guidanceFeedback: 'partner-cycle:guidance-feedback:v1' + buildSuffix,
  entitlement: 'partner-cycle:entitlement-cache:v1' + buildSuffix,
} as const;
