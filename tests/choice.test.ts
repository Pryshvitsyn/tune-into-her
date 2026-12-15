import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import source from '../content/choice-v1/en.json';
import slots from '../content/choice-v1/legacy-slots.json';
import { SUPPORTED_LANGUAGES } from '../src/config/constants';
import { choiceById, choiceEnabled, phrase } from '../src/domain/content/choice';
import { isSupply, recordSupply } from '../src/domain/content/choiceSelection';
import { getCatalog, getLocalizedCue } from '../src/domain/content/contentRepository';
import { selectDailyCue } from '../src/domain/content/dailyCueService';
import { dailyReminders, gratitudeForCue } from '../src/domain/content/dailyGuidance';
import { guidanceDate } from '../src/domain/content/guidanceDate';
import type { DailySelection, SelectionStore } from '../src/domain/content/types';
import { estimateCycle, type CyclePhase, type CycleSettings } from '../src/domain/cycle/cycleEngine';
import { addCalendarDays, type DateOnly } from '../src/domain/cycle/dateOnly';
import { buildDemoDays } from '../src/domain/demo/acceleratedDemo';

const base: CycleSettings = {
  lastKnownPeriodStart: '2026-01-01',
  typicalCycleLength: 28,
  typicalPeriodLength: 5,
};
const day = (n: number) => addCalendarDays(base.lastKnownPeriodStart, n);
type Phase = CyclePhase | 'unconfirmed';
class Store implements SelectionStore {
  rows: DailySelection[] = [];
  async readAll() {
    return this.rows;
  }
  async writeAll(next: DailySelection[]) {
    this.rows = next;
  }
}
const select = (store: Store, n: number, phase: Phase, settings = base) =>
  selectDailyCue({ store, date: day(n), phase, settings });

describe('internal choice-v1', () => {
  beforeEach(() => {
    vi.stubEnv('EXPO_PUBLIC_DISTRIBUTION', 'internal');
    vi.stubEnv('EXPO_PUBLIC_CONTENT_MODE', 'choice-v1');
  });
  afterEach(() => vi.unstubAllEnvs());
  it('keeps billing orthogonal and preserves all old IDs', async () => {
    for (const billing of ['sandbox', 'production', undefined]) {
      vi.stubEnv('EXPO_PUBLIC_BILLING_ENVIRONMENT', billing);
      for (const distribution of ['internal', 'production', undefined]) {
        vi.stubEnv('EXPO_PUBLIC_DISTRIBUTION', distribution);
        expect(getCatalog()).toHaveLength(distribution === 'internal' ? 170 : 610);
      }
    }
    vi.stubEnv('EXPO_PUBLIC_DISTRIBUTION', 'internal');
    vi.stubEnv('EXPO_PUBLIC_CONTENT_MODE', undefined);
    expect(choiceEnabled()).toBe(false);
    expect(getCatalog()).toHaveLength(610);
    const old = [
      ...getCatalog().map((x) => x.id),
      ...Array.from({ length: 17 }, (_, i) => 'review5_' + (i + 1)),
    ];
    const before = old.map((id) => getLocalizedCue('en', id));
    vi.stubEnv('EXPO_PUBLIC_CONTENT_MODE', 'choice-v1');
    expect(old.map((id) => getLocalizedCue('en', id))).toEqual(before);
    const store = new Store();
    store.rows = [{ date: day(0), cueId: 'review5_1', cycleFingerprint: 'original', contentVersion: 4 }];
    expect(await select(store, 0, 'luteal')).toBe('review5_1');
    expect(await select(store, 1, 'menstrual')).toMatch(/^cf1_/);
    expect(store.rows.map((r) => r.contentVersion)).toEqual([4, 5]);
    expect(() => getLocalizedCue('en', 'cf1_missing')).toThrow();
  });
  it('pins the exact payload and maps zero-based slots without confusing bundle IDs', () => {
    expect(createHash('sha256').update(readFileSync('content/choice-v1/en.json')).digest('hex')).toBe(
      'b587811f0eb12ca88999c27bb6fd96f154a57cf750d53cfd798a073ab690dd65',
    );
    expect(Object.keys(slots)).toHaveLength(318);
    expect(slots.action_0).toBe('actions_001');
    expect(slots.menstrual_action_0).toBe('menstrual_001');
    expect(slots.mid_cycle_action_11).toBe('mid_cycle_012');
    expect(slots.support_89).toBe('support_090');
    expect(getLocalizedCue('en', 'menstrual_001')).not.toEqual(getLocalizedCue('en', 'cf1_menstrual_001'));
    expect(source).toHaveLength(400);
    for (const lang of SUPPORTED_LANGUAGES) {
      const texts = source.map((r) => phrase(lang, r.id));
      expect(new Set(texts).size, lang).toBe(400);
      if (lang === 'en') expect(texts).toEqual(source.map((r) => r.text));
      else expect(texts.every((s, i) => s !== source[i]!.text)).toBe(true);
    }
  });
  it('keeps preview, restart, demo and history on a single package including gratitude', async () => {
    const preview = new Store(),
      real = new Store();
    const first = await select(preview, 0, 'menstrual');
    expect(await select(real, 0, 'menstrual')).toBe(first);
    const restored = new Store();
    restored.rows = JSON.parse(JSON.stringify(real.rows));
    expect(await select(restored, 0, 'luteal')).toBe(first);
    expect(guidanceDate(new Date(2026, 2, 29, 7, 59))).toBe('2026-03-28');
    expect(guidanceDate(new Date(2026, 2, 29, 8, 0))).toBe('2026-03-29');
    const demo = await buildDemoDays('en');
    for (const language of SUPPORTED_LANGUAGES) {
      const other = await buildDemoDays(language);
      expect(other.map((row) => row.cueId)).toEqual(demo.map((row) => row.cueId));
      for (const row of other) {
        expect(row.cue).toEqual(getLocalizedCue(language, row.cueId));
        expect(row.reminders.filter((r) => r.id === 'gratitude').map((r) => r.text)).toEqual([
          gratitudeForCue(row.cueId, language),
        ]);
      }
    }
  });
  it('keeps an estimated rollover on general guidance even with the catalog passed explicitly', async () => {
    const store = new Store();
    for (let n=28; n<40; n++) {
      const id = await selectDailyCue({ store, date: day(n), phase: 'menstrual', settings: base, catalog: getCatalog() });
      expect(choiceById.get(id)?.phases).toHaveLength(4);
    }
  });

  it('makes follow-up conditional on an explicit open need and a recorded start', async () => {
    for (const answer of [undefined, 'declined', 'enough', 'open'] as const) {
      const store = new Store();
      expect(isSupply(await select(store, 22, 'luteal'))).toBe(false);
      const first = await select(store, 23, 'luteal');
      expect(first).toBe('cf1_luteal_001');
      if (answer) await recordSupply(store, day(23), first, answer);
      expect(isSupply(await select(store, 24, 'luteal'))).toBe(false);
      const follow = await select(store, 25, 'luteal');
      expect(isSupply(follow)).toBe(answer === 'open');
      if (answer === 'open') {
        expect(follow).toBe('cf1_luteal_005');
        await recordSupply(store, day(25), follow, 'open');
      }
      expect(isSupply(await select(store, 28, 'menstrual'))).toBe(false);
      const next = { ...base, lastKnownPeriodStart: day(28) };
      expect(isSupply(await select(store, 29, 'menstrual', next))).toBe(answer === 'open');
      expect(isSupply(await select(store, 32, 'menstrual', next))).toBe(false);
      expect(isSupply(await select(store, 51, 'luteal', next))).toBe(
        answer === undefined || answer === 'open',
      );
    }
    const store = new Store();
    await expect(recordSupply(store, day(0), 'cf1_actions_001', 'open')).rejects.toThrow();
  });

  it('exercises the real selection path and all 400 distinct source IDs', async () => {
    const seen = new Set<string>();
    const cases = [];
    for (const [length, mode] of [
      [21, 'open'],
      [28, 'open'],
      [35, 'open'],
      [40, 'open'],
      [24, 'unanswered'],
      [28, 'declined'],
      [31, 'enough'],
      [33, 'unanswered'],
      [0, 'unconfirmed'],
    ] as const) {
      const store = new Store();
      const packages = new Set<string>();
      let minimum = 90;
      const history: string[][] = [];
      for (let n = 0; n < 540; n++) {
        const settings = {
          ...base,
          typicalCycleLength: length || 28,
          lastKnownPeriodStart: length ? day(n - (n % length)) : day(0),
        };
        const phase = length
          ? estimateCycle({ ...settings, currentLocalDate: day(n) }).estimatedPhase
          : 'unconfirmed';
        const id = await select(store, n, phase, settings);
        const row = choiceById.get(id)!;
        if (length) expect(row.phases).toContain(phase);
        else expect(row.phases).toHaveLength(4);
        if (isSupply(id) && mode !== 'unanswered' && mode !== 'unconfirmed')
          await recordSupply(store, day(n), id, mode);
        packages.add(id);
        const reminders = dailyReminders(day(n), 'en', id);
        const thanks = gratitudeForCue(id, 'en');
        const gratitude = thanks === phrase('en', 'reminders_005') ? 'reminders_005' : 'reminders_006';
        expect(phrase('en', gratitude)).toBe(thanks);
        expect(reminders.filter((r) => r.id === 'gratitude')).toHaveLength(1);
        const ids = [row.actionId!, row.supportId!, row.contextId!];
        const cue = getLocalizedCue('en', id);
        expect([cue.cue, cue.support, cue.context]).toEqual(ids.map((k) => phrase('en', k)));
        [...ids, ...reminders.slice(0, 2).map((r) => r.id), gratitude].forEach((k) => seen.add(k));
        history.push(ids);
        if (n >= 89)
          for (let j = 0; j < 3; j++)
            minimum = Math.min(minimum, new Set(history.slice(-90).map((v) => v[j])).size);
      }
      const regular = store.rows.filter((row) => !isSupply(row.cueId));
      for (let i = 0; i < regular.length; i++) {
        const row = regular[i]!;
        const last = regular.slice(Math.max(0, i - 89), i).findLast((x) => x.cueId === row.cueId);
        if (last) expect(row.date >= addCalendarDays(last.date as DateOnly, 90)).toBe(true);
      }
      expect(minimum).toBeGreaterThanOrEqual(80);
      if (!length) expect(minimum).toBe(90);
      cases.push({
        cycle: length || 'unconfirmed',
        supplyResponse: mode,
        days: store.rows.length,
        packages: packages.size,
        minimumDistinctPerBlockIn90: minimum,
      });
    }
    const missing = source.filter((row) => !seen.has(row.id)).map((row) => row.id);
    const report = { cases, sourceIdsDisplayed: seen.size, missing };
    if (process.env.TIH_REPORT === 'write')
      writeFileSync('content/choice-v1/coverage.json', JSON.stringify(report, null, 2) + '\n');
    else expect(report).toEqual(JSON.parse(readFileSync('content/choice-v1/coverage.json', 'utf8')));
    expect(missing).toEqual([]);
    expect(seen.size).toBe(400);
  }, 30000);
});
