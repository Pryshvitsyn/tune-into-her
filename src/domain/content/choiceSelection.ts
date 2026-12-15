import type { CyclePhase, CycleSettings } from '../cycle/cycleEngine';
import { calendarDayDifference, isDateOnly, type DateOnly } from '../cycle/dateOnly';

import { choiceById, choiceCatalog } from './choice';
import type { CueMetadata, DailySelection, SelectionStore, SupplyStatus } from './types';

const early = ['cf1_luteal_001', 'cf1_luteal_005'];
const followUp = ['cf1_menstrual_001', 'cf1_menstrual_015', 'cf1_menstrual_016'];
export const isSupply = (id: string) => early.includes(id) || followUp.includes(id);

export async function recordSupply(store: SelectionStore, date: DateOnly, id: string, status: SupplyStatus) {
  const rows = await store.readAll();
  const selected = rows.find((r) => r.date === date && r.cueId === id);
  if (!selected || !isSupply(id)) throw new Error('NO_SUPPLY_OFFER');
  // Only the most recent optional answer is needed. Local history deletion clears it too.
  await store.writeAll(
    rows.map((row) => {
      const copy = { ...row };
      delete copy.supply;
      if (row === selected) copy.supply = status;
      return copy;
    }),
  );
}

type Phase = CyclePhase | 'unconfirmed';
// A projected calendar rollover is not a new observation.
export function awaitingStart(settings: CycleSettings, date: DateOnly) {
  return calendarDayDifference(settings.lastKnownPeriodStart, date) >= settings.typicalCycleLength;
}

function supplyFor(date: DateOnly, phase: Phase, settings: CycleSettings, prior: DailySelection[]) {
  const elapsed = calendarDayDifference(settings.lastKnownPeriodStart, date);
  const ahead = settings.typicalCycleLength - elapsed;
  const last = prior.find((row) => isSupply(row.cueId));
  const age = last && isDateOnly(last.date) ? calendarDayDifference(last.date, date) : Infinity;
  // No implicit consent. Unknown and closed offers never trigger bleeding follow-ups.
  // A repeat offer requires the user to mark the need open again.
  const open = last?.supply === 'open' && age <= 10;
  if (phase === 'luteal' && ahead >= 3 && ahead <= 5) {
    if (open && age >= 2 && last?.cueId === early[0]) return early[1];
    const cooldown = last?.supply === 'declined' ? 90 : last?.supply === 'enough' ? 35 : 21;
    if (age >= cooldown) return early[0];
  }
  // A rolled-over estimate is not a confirmed period.
  if (
    phase === 'menstrual' &&
    elapsed >= 0 &&
    elapsed < settings.typicalPeriodLength &&
    open &&
    age >= 2 &&
    early.includes(last!.cueId)
  ) {
    return followUp[prior.filter((row) => followUp.includes(row.cueId)).length % followUp.length];
  }
  return undefined;
}

export function choosePackage(
  date: DateOnly,
  phase: Phase,
  settings: CycleSettings,
  history: DailySelection[],
  seed: number,
): string {
  if (awaitingStart(settings, date)) phase = 'unconfirmed';
  const prior = history
    .filter((r) => r.date < date && choiceById.has(r.cueId))
    .sort((a, b) => b.date.localeCompare(a.date));
  const supply = supplyFor(date, phase, settings, prior);
  if (supply) return supply;
  const eligible = choiceCatalog.filter(
    (c) => !isSupply(c.id) && (phase === 'unconfirmed' ? c.phases.length === 4 : c.phases.includes(phase)),
  );
  const offset = seed % eligible.length;
  const rotated = eligible.slice(offset).concat(eligible.slice(0, offset));
  const lastUse = new Map<string, number>();
  const recent = new Set<string>();
  for (const [i, row] of prior.entries()) {
    if (!lastUse.has(row.cueId)) lastUse.set(row.cueId, i);
    if (i < 89) {
      const c = choiceById.get(row.cueId)!;
      recent.add(c.actionId!);
      recent.add(c.supportId!);
      recent.add(c.contextId!);
    }
  }
  // 106 distinct all-phase triples. Prefer a phase-specific option every third day.
  // Previously unseen packages win ties, followed by the least recently used.
  const phaseDay = phase !== 'unconfirmed' && prior.length % 3 === 0;
  const score = (c: CueMetadata) => {
    const age = lastUse.get(c.id) ?? prior.length + 1;
    return (phaseDay === (c.phases.length === 1) ? 2 : 0) + age / (prior.length + 2);
  };
  const fresh = rotated.filter(
    (c) => !recent.has(c.actionId!) && !recent.has(c.supportId!) && !recent.has(c.contextId!),
  );
  const pool = fresh.length ? fresh : rotated.filter((c) => (lastUse.get(c.id) ?? 90) >= 89);
  if (!pool.length) throw new Error('EMPTY_CHOICE_RESERVE');
  return pool.reduce((best, c) => (score(c) > score(best) ? c : best)).id;
}
