import { createEmptyCard, fsrs, generatorParameters, Rating as FRating, State, type Card as FCard, type Grade } from "ts-fsrs";
import type { CardState, Rating, ReviewLog } from "./types";

const cache = new Map<number, ReturnType<typeof fsrs>>();

/** Agendador FSRS. Sem "passos de aprendizado" curtos: o app trabalha em dias e re-enfileira os erros na própria sessão. */
function scheduler(retention = 0.9) {
  let f = cache.get(retention);
  if (!f) {
    f = fsrs(generatorParameters({ request_retention: retention, enable_fuzz: true, enable_short_term: false }));
    cache.set(retention, f);
  }
  return f;
}

function toFsrs(s: CardState): FCard {
  return {
    due: new Date(s.due), stability: s.stability, difficulty: s.difficulty,
    elapsed_days: s.elapsedDays, scheduled_days: s.scheduledDays, learning_steps: 0,
    reps: s.reps, lapses: s.lapses, state: s.state as State,
    last_review: s.lastReview ? new Date(s.lastReview) : undefined,
  };
}

function fromFsrs(cardId: string, c: FCard, suspended: boolean, now: number): CardState {
  return {
    cardId, due: c.due.getTime(), stability: c.stability, difficulty: c.difficulty,
    elapsedDays: c.elapsed_days, scheduledDays: c.scheduled_days, reps: c.reps, lapses: c.lapses,
    state: c.state as 0 | 1 | 2 | 3, lastReview: c.last_review ? c.last_review.getTime() : null,
    suspended, updatedAt: now,
  };
}

export function newCardState(cardId: string, now: number): CardState {
  return fromFsrs(cardId, createEmptyCard(new Date(now)), false, now);
}

export interface RateOptions { logId: string; sessionId?: string | null; durationMs?: number; retention?: number }

/** Aplica uma resposta a uma carta e devolve o novo estado e o registro imutável da revisão. */
export function rate(prev: CardState, rating: Rating, now: number, opts: RateOptions): { state: CardState; log: ReviewLog } {
  const { card, log } = scheduler(opts.retention).next(toFsrs(prev), new Date(now), rating as Grade);
  return {
    state: fromFsrs(prev.cardId, card, prev.suspended, now),
    log: {
      id: opts.logId, cardId: prev.cardId, sessionId: opts.sessionId ?? null, rating,
      state: log.state as 0 | 1 | 2 | 3, due: log.due.getTime(), stability: log.stability, difficulty: log.difficulty,
      elapsedDays: log.elapsed_days, lastElapsedDays: log.last_elapsed_days, scheduledDays: log.scheduled_days,
      reviewedAt: now, durationMs: Math.max(0, Math.round(opts.durationMs ?? 0)),
    },
  };
}

/** Probabilidade (0 a 1) de lembrar da carta agora. Cartas novas retornam 0. */
export function retrievability(s: CardState, now: number, retention = 0.9): number {
  if (s.state === 0 || !s.lastReview) return 0;
  return scheduler(retention).get_retrievability(toFsrs(s), new Date(now), false);
}

export function formatInterval(days: number): string {
  if (days < 1) return "Hoje";
  if (days < 2) return "1 dia";
  if (days < 30) return `${Math.round(days)} dias`;
  if (days < 365) { const m = Math.round(days / 30); return m === 1 ? "1 mês" : `${m} meses`; }
  const y = Math.round((days / 365) * 10) / 10;
  return y === 1 ? "1 ano" : `${String(y).replace(".", ",")} anos`;
}

/** Rótulos de "quando essa carta volta" para cada botão de resposta. */
export function previewLabels(s: CardState, now: number, retention = 0.9): Record<Rating, string> {
  const rec = scheduler(retention).repeat(toFsrs(s), new Date(now));
  const out = {} as Record<Rating, string>;
  for (const r of [1, 2, 3, 4] as Rating[]) {
    const due = rec[r as unknown as FRating.Again].card.due.getTime();
    out[r] = r === 1 ? "Hoje" : formatInterval(Math.max(0, (due - now) / 86_400_000));
  }
  return out;
}
