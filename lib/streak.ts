export function addDays(date: string, delta: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Sequência atual (continua viva até o fim do dia de hoje) e recorde. */
export function computeStreak(goalDays: Set<string>, today: string): { current: number; best: number } {
  let cursor = goalDays.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (goalDays.has(cursor)) { current++; cursor = addDays(cursor, -1); }
  const sorted = [...goalDays].sort();
  let best = 0, run = 0, prev: string | null = null;
  for (const d of sorted) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return { current, best };
}
