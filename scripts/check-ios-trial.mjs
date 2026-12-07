import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { billingConfigIssues } from './billing-config.mjs';

const require = createRequire(import.meta.url);
const expoRequire = createRequire(require.resolve('expo/package.json'));
expoRequire('@expo/env').load(process.cwd());
const env = process.env;
const issues = billingConfigIssues(env, { platform: 'ios', storeDistribution: true,
  production: env.EAS_BUILD_PROFILE === 'production' });
if (issues.length) throw new Error(issues.join('\n'));

// GET with a disposable identity exercises the deployed route without starting a grant.
const res = await fetch(env.EXPO_PUBLIC_TRIAL_API_URL.replace(/\/$/, '') + '/v2/trial', {
  redirect: 'error', signal: AbortSignal.timeout(12000),
  headers: { Authorization: 'Bearer ' + randomBytes(32).toString('hex'),
    'X-Trial-Identity': randomBytes(16).toString('hex'),
    'X-App-Environment': env.EXPO_PUBLIC_BILLING_ENVIRONMENT },
});
if (!res.ok) throw new Error('Trial v2 readiness check returned HTTP ' + res.status);
const state = await res.json();
if (state.environment !== env.EXPO_PUBLIC_BILLING_ENVIRONMENT || state.startedAt !== null ||
    state.expiresAt !== null || !Number.isFinite(Date.parse(state.serverNow))) {
  throw new Error('Trial v2 returned an unexpected environment or initial state.');
}
