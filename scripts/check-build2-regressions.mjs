import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handle } from '../backend/src/worker.ts';
import { AppTrialService, APP_TRIAL_MS } from '../src/services/trial/AppTrialService.ts';
import { languageForStorefront } from '../src/i18n/storefront.ts';

for (const [country, expected] of [[null,'en'],['SGP','en'],['ITA','it'],['UA','uk'],['rus','ru'],['JPN','en'],['CHN','zh-Hans']]) {
  assert.equal(languageForStorefront(country), expected);
}
const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../backend/migrations/0001_billing.sql', import.meta.url), 'utf8'));
const DB = { prepare(sql) { return { bind(...args) { return {
  first: async () => db.prepare(sql).get(...args) ?? null,
  run: async () => db.prepare(sql).run(...args),
}; } }; } };
const values = new Map();
let now = Date.UTC(2026, 11, 7);
const options = {
  environment: 'sandbox', endpoint: 'https://test.invalid',
  randomBytes: async size => randomBytes(size),
  storage: { getItem: async key => values.get(key) ?? null, setItem: async (key,value) => { values.set(key,value); } },
  fetch: (url,init) => handle(new Request(url,init), { ENVIRONMENT:'sandbox', DB }, now),
  clock: { now: () => now, monotonic: () => now },
};
const client = new AppTrialService(options);
assert.equal((await client.getState()).status, 'not_started');
const grant = await client.start();
assert.equal(grant.status, 'active');
assert.equal(Date.parse(grant.expiresAt) - Date.parse(grant.startedAt), APP_TRIAL_MS);
now += 3600000;
assert.equal((await new AppTrialService(options).start()).expiresAt, grant.expiresAt);
now += APP_TRIAL_MS;
assert.equal((await client.start()).status, 'expired');
assert.equal((await new AppTrialService({...options, endpoint:undefined}).start()).isActive,false);
db.close();
console.log('Storefront fallback, trial start, restart, idempotency, expiry and missing configuration passed.');
