import { enqueue, uuid, type Settings, type TesseraDB } from "./db";
import { studyDay } from "./queue";
import { newCardState, rate } from "./srs";
import type { Card, CardState, Language, ModeId, Rating, Session } from "./types";

export async function startSession(db: TesseraDB, mode: ModeId | "livre", language: Language | null, now = Date.now()): Promise<Session> {
  const s: Session = { id: uuid(), mode, language, startedAt: now, endedAt: null, cardsReviewed: 0, newCards: 0, durationMs: 0 };
  await db.transaction("rw", db.sessions, db.outbox, async () => {
    await db.sessions.put(s);
    await enqueue(db, "session", s.id);
  });
  return s;
}

export interface AnswerArgs {
  card: Card; rating: Rating; durationMs: number; sessionId: string; settings: Settings; now?: number;
}

/**
 * Salva uma resposta de forma atômica: estado da carta, histórico imutável, sessão e atividade do dia.
 * Se o app fechar logo depois, nada se perde.
 */
export async function answerCard(db: TesseraDB, a: AnswerArgs): Promise<{ state: CardState; wasNew: boolean }> {
  const now = a.now ?? Date.now();
  const duration = Math.min(Math.max(a.durationMs, 0), 120_000);
  const date = studyDay(now, a.settings.startHour);

  return db.transaction("rw", [db.states, db.logs, db.sessions, db.daily, db.outbox], async () => {
    const prev = (await db.states.get(a.card.id)) ?? newCardState(a.card.id, now);
    const wasNew = prev.state === 0;
    const { state, log } = rate(prev, a.rating, now, { logId: uuid(), sessionId: a.sessionId, durationMs: duration, retention: a.settings.retention });

    await db.states.put(state);
    await db.logs.add(log);
    await enqueue(db, "state", state.cardId);
    await enqueue(db, "log", log.id);

    const session = await db.sessions.get(a.sessionId);
    if (session) {
      await db.sessions.put({ ...session, cardsReviewed: session.cardsReviewed + 1, newCards: session.newCards + (wasNew ? 1 : 0), durationMs: session.durationMs + duration });
      await enqueue(db, "session", session.id);
    }

    for (const language of [a.card.language, "all"]) {
      const cur = (await db.daily.get([date, language])) ?? { date, language, cardsReviewed: 0, newCards: 0, studyMs: 0, goalMet: false };
      const cardsReviewed = cur.cardsReviewed + 1;
      await db.daily.put({ ...cur, cardsReviewed, newCards: cur.newCards + (wasNew ? 1 : 0), studyMs: cur.studyMs + duration, goalMet: cur.goalMet || cardsReviewed >= a.settings.streakMin });
      await enqueue(db, "daily", `${date}|${language}`);
    }
    return { state, wasNew };
  });
}

export async function endSession(db: TesseraDB, sessionId: string, now = Date.now()) {
  await db.transaction("rw", db.sessions, db.outbox, async () => {
    const s = await db.sessions.get(sessionId);
    if (!s) return;
    await db.sessions.put({ ...s, endedAt: now });
    await enqueue(db, "session", s.id);
  });
}
