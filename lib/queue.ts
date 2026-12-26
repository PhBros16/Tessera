import { retrievability } from "./srs";
import type { Card, CardState, ModeId } from "./types";

export const MODE_ORDER: ModeId[] = ["ideal", "bom", "medio", "curtinho"];
export const MODE_META: Record<ModeId, { name: string; desc: string; minutes: number | null }> = {
  ideal: { name: "Ideal", desc: "Todas as cartas do dia", minutes: null },
  bom: { name: "Bom", desc: "Até 1 hora de estudo", minutes: 60 },
  medio: { name: "Médio", desc: "Até 45 minutos de estudo", minutes: 45 },
  curtinho: { name: "Curtinho", desc: "Até 30 minutos de estudo", minutes: 30 },
};

const DAY = 86_400_000;
const localOffsetMin = (now: number) => -new Date(now).getTimezoneOffset();

/** Dia de estudo (AAAA-MM-DD). O dia só "vira" às `startHour`, então estudar de madrugada não quebra a sequência. */
export function studyDay(now: number, startHour = 4, offsetMin = localOffsetMin(now)): string {
  return new Date(now + offsetMin * 60_000 - startHour * 3_600_000).toISOString().slice(0, 10);
}

/** Instante (ms) em que o dia de estudo atual termina. */
export function endOfStudyDay(now: number, startHour = 4, offsetMin = localOffsetMin(now)): number {
  const shifted = now + offsetMin * 60_000 - startHour * 3_600_000;
  const dayStart = Math.floor(shifted / DAY) * DAY;
  return dayStart + DAY + startHour * 3_600_000 - offsetMin * 60_000;
}

/** Segundos por carta: mediana do seu histórico, limitada a uma faixa realista. */
export function secondsPerCard(medianMs: number | null): number {
  if (!medianMs || medianMs <= 0) return 12;
  return Math.min(40, Math.max(6, Math.round(medianMs / 1000)));
}

/** Espalha as cartas novas de forma uniforme entre as revisões. */
export function interleave<T>(reviews: T[], news: T[]): T[] {
  if (!news.length) return [...reviews];
  const n = reviews.length + news.length;
  const slots = new Set(news.map((_, i) => Math.min(n - 1, Math.floor(((i + 1) * n) / (news.length + 1)))));
  const out: T[] = []; let r = 0, w = 0;
  for (let i = 0; i < n; i++) out.push(slots.has(i) && w < news.length ? news[w++] : r < reviews.length ? reviews[r++] : news[w++]);
  return out;
}

export interface QueueInput {
  cards: Card[]; states: Map<string, CardState>; now: number;
  newLimit: number; newIntroducedToday: number; secPerCard: number; startHour?: number; retention?: number;
}
export interface ModeQueue { id: ModeId; available: boolean; ids: string[]; needed: number; estMinutes: number; reason?: "empty" | "missing" }

export function buildModeQueues(input: QueueInput): Record<ModeId, ModeQueue> {
  const { cards, states, now, secPerCard, startHour = 4, retention = 0.9 } = input;
  const live = cards.filter((c) => !c.archived);
  const introduced = live.filter((c) => { const s = states.get(c.id); return s && s.state !== 0 && !s.suspended; });
  const fresh = live
    .filter((c) => { const s = states.get(c.id); return (!s || s.state === 0) && !s?.suspended; })
    .sort((a, b) => a.position - b.position);
  const newQuota = Math.max(0, input.newLimit - input.newIntroducedToday);
  const newPool = fresh.slice(0, newQuota).map((c) => c.id);

  const withR = introduced.map((c) => ({ id: c.id, r: retrievability(states.get(c.id)!, now, retention), due: states.get(c.id)!.due }));
  const byRisk = [...withR].sort((a, b) => a.r - b.r).map((x) => x.id);
  const boundary = endOfStudyDay(now, startHour);
  const dueToday = withR.filter((x) => x.due <= boundary).sort((a, b) => a.r - b.r).map((x) => x.id);

  const out = {} as Record<ModeId, ModeQueue>;
  const idealIds = interleave(dueToday, newPool);
  out.ideal = { id: "ideal", available: idealIds.length > 0, ids: idealIds, needed: idealIds.length,
    estMinutes: Math.ceil((idealIds.length * secPerCard) / 60), reason: idealIds.length ? undefined : "empty" };

  const ordered = interleave(byRisk, newPool);
  for (const id of ["bom", "medio", "curtinho"] as ModeId[]) {
    const cap = Math.floor((MODE_META[id].minutes! * 60) / secPerCard);
    const ok = ordered.length >= cap && cap > 0;
    out[id] = { id, available: ok, ids: ok ? ordered.slice(0, cap) : [], needed: cap,
      estMinutes: MODE_META[id].minutes!, reason: ok ? undefined : "missing" };
  }
  return out;
}
