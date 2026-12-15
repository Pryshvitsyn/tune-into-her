import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const dir = 'content/choice-v1';
const read = (path) => readFile(dir + '/' + path, 'utf8');
const phases = ['menstrual', 'follicular', 'mid_cycle', 'luteal'];
const counts = {
  context: 110,
  support: 108,
  actions: 106,
  menstrual: 16,
  follicular: 16,
  mid_cycle: 16,
  luteal: 16,
  reminders: 12,
};
const editorial = (group, n) => group + '_' + String(n).padStart(3, '0');
const hash = (s) => createHash('sha256').update(s).digest('hex');

// These positions identify the original editorial slots, never legacy bundle IDs.
// The new text is for new selections only, including where the wording changed.
export function legacySlot(group, number) {
  if (!Number.isInteger(number) || number < 1) return null;
  if (phases.includes(group)) return number <= 12 ? group + '_action_' + (number - 1) : null;
  if (['actions', 'support', 'context'].includes(group) && number <= 90)
    return (group === 'actions' ? 'action' : group) + '_' + (number - 1);
  return null;
}
export async function choiceContent(codes, check = true, validateLocales = true) {
  const raw = await read('en.json');
  // Exact fenced payload including final LF. The full external candidate has a different digest.
  assert.equal(
    hash(raw),
    'b587811f0eb12ca88999c27bb6fd96f154a57cf750d53cfd798a073ab690dd65',
    'English source changed',
  );
  const records = JSON.parse(raw);
  const expected = Object.entries(counts).flatMap(([g, n]) =>
    Array.from({ length: n }, (_, i) => editorial(g, i + 1)),
  );
  assert.deepEqual(
    records.map((r) => r.id),
    expected,
  );
  assert.equal(new Set(records.map((r) => r.text)).size, 400);
  const slots = {};
  for (const r of records) {
    assert.equal(r.id, editorial(r.group, r.number));
    const slot = legacySlot(r.group, r.number);
    if (slot) slots[slot] = r.id;
  }
  assert.equal(Object.keys(slots).length, 318);
  const archives = [];
  for (const [build, digest] of [
    [2, '01c37c8fcd4ec0b83cabe96c30e0df7778ee4d6d1954e1a9f34fe8bcc552bbef'],
    [7, 'cc4ccc131065241b8ef3f0ee1203990c431c3f233c5b61dd677988e36f76d10b'],
  ]) {
    const snapshot = await read('archive/en-build' + build + '.json');
    assert.equal(hash(snapshot), digest);
    const { phaseActions, ...base } = JSON.parse(snapshot);
    const groups = { ...base, ...phaseActions };
    const prior = records
      .filter((r) => legacySlot(r.group, r.number))
      .map((r) => groups[r.group][r.number - 1]);
    assert.ok(prior.every(Boolean));
    archives.push(prior);
  }
  assert.equal(archives[0].filter((t, i) => archives[1][i] !== t).length, 20);
  const pairs = JSON.parse(await read('pairs.json'));
  const bundles = [];
  const used = new Set();
  for (const group of ['actions', ...phases]) {
    assert.equal(pairs[group].length, counts[group]);
    for (const [index, [s, c]] of pairs[group].entries()) {
      const actionId = editorial(group, index + 1);
      const supportId = editorial('support', s);
      const contextId = editorial('context', c);
      for (const id of [actionId, supportId, contextId]) {
        assert.ok(expected.includes(id), id);
        used.add(id);
      }
      const all = group === 'actions';
      bundles.push({
        id: 'cf1_' + actionId,
        actionId,
        supportId,
        contextId,
        phases: all ? phases : [group],
        dayRange: [1, 90],
        tags: ['choice-v1'],
        learnMoreId: all ? 'follicular' : group,
      });
    }
  }
  assert.equal(used.size, 388);
  for (const field of ['actionId', 'supportId', 'contextId'])
    assert.equal(new Set(bundles.slice(0, 106).map((b) => b[field])).size, 106);
  for (const [file, data] of [
    ['catalog.json', bundles],
    ['legacy-slots.json', slots],
  ]) {
    const text = JSON.stringify(data, null, 2) + '\n';
    if (check) assert.ok((await read(file)) === text, 'Stale choice-v1/' + file);
    else await writeFile(dir + '/' + file, text);
  }
  if (validateLocales) {
    for (const code of codes.filter((l) => l !== 'en')) {
      const bank = JSON.parse(await read('locales/' + code + '.json'));
      assert.deepEqual(Object.keys(bank), expected, code);
      for (const { id, text } of records) {
        const value = bank[id];
        assert.ok(
          typeof value === 'string' &&
            value.trim() &&
            value !== text &&
            !/\uFFFD|<unk>|TODO|\{\{|<2\w+>/.test(value),
          code + ':' + id,
        );
      }
      assert.equal(
        new Set(
          Object.values(bank).map((t) =>
            t
              .normalize('NFKC')
              .toLowerCase()
              .replace(/[\s\p{P}]/gu, ''),
          ),
        ).size,
        400,
        code,
      );
    }
    console.log(
      'choice-v1:',
      records.length,
      'editorial IDs x',
      codes.length,
      'locales,',
      bundles.length,
      'packages. Linguistic and clinical sign-off pending.',
    );
  }
}
