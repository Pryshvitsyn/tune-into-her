// Run after deploying the TestFlight sandbox. Each run starts one disposable trial.
import { randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';

const url = 'https://tune-into-her-trial-sandbox.pryshvitsyna.workers.dev/v2/trial';
const headers = {
  'X-App-Environment': 'sandbox',
  'X-Trial-Identity': randomBytes(16).toString('hex'),
  Authorization: 'Bearer ' + randomBytes(32).toString('hex'),
};

async function request(method) {
  const response = await fetch(url, {
    method, headers, redirect: 'error', signal: AbortSignal.timeout(15000),
    ...(method === 'POST' ? { body: '{}' } : {}),
  });
  if (!response.ok) throw new Error(method + ' /v2/trial returned HTTP ' + response.status);
  const state = await response.json();
  assert.equal(state.environment, 'sandbox');
  return state;
}

const initial = await request('GET');
assert.equal(initial.startedAt, null);
assert.equal(initial.expiresAt, null);
const grant = await request('POST');
assert.equal(Date.parse(grant.expiresAt) - Date.parse(grant.startedAt), 30 * 86400000,
  'Expected exactly 30 days from activation');
for (const method of ['POST', 'GET']) {
  const state = await request(method);
  assert.equal(state.startedAt, grant.startedAt);
  assert.equal(state.expiresAt, grant.expiresAt);
}
console.log('OK: 30-day TestFlight trial verified.');
