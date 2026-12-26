import { supabase } from "./supabase";
import { type TesseraDB, type Settings, DEFAULT_SETTINGS } from "./db";
import type { Card, CardState, DailyRow, Deck, OutboxKind, ReviewLog, Session } from "./types";

const iso = (ms: number) => new Date(ms).toISOString();
const ms = (v: string | null) => (v ? Date.parse(v) : 0);
const PAGE = 1000;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

async function fetchAll(table: string, filter?: (q: any) => any): Promise<Row[]> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const out: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    let q = supabase.from(table).select("*").range(from, from + PAGE - 1);
    if (filter) q = filter(q);
    const { data, error } = await q;
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return out;
}

const toDeck = (r: Row): Deck => ({ id: r.id, ownerId: r.owner_id, language: r.language, title: r.title, description: r.description, track: r.track, level: r.level, position: r.position, archived: r.archived, updatedAt: ms(r.updated_at) });
const toCard = (r: Row): Card => ({ id: r.id, ownerId: r.owner_id, deckId: r.deck_id, language: r.language, front: r.front, back: r.back, function: r.function, register: r.register, tone: r.tone, caution: r.caution, notes: r.notes, tags: r.tags ?? [], position: r.position, archived: r.archived, updatedAt: ms(r.updated_at) });
const toState = (r: Row): CardState => ({ cardId: r.card_id, due: ms(r.due), stability: r.stability, difficulty: r.difficulty, elapsedDays: r.elapsed_days, scheduledDays: r.scheduled_days, reps: r.reps, lapses: r.lapses, state: r.state, lastReview: r.last_review ? ms(r.last_review) : null, suspended: r.suspended, updatedAt: ms(r.updated_at) });
const toLog = (r: Row): ReviewLog => ({ id: r.id, cardId: r.card_id, sessionId: r.session_id, rating: r.rating, state: r.state, due: ms(r.due), stability: r.stability, difficulty: r.difficulty, elapsedDays: r.elapsed_days, lastElapsedDays: r.last_elapsed_days, scheduledDays: r.scheduled_days, reviewedAt: ms(r.reviewed_at), durationMs: r.duration_ms });
const toSession = (r: Row): Session => ({ id: r.id, mode: r.mode, language: r.language, startedAt: ms(r.started_at), endedAt: r.ended_at ? ms(r.ended_at) : null, cardsReviewed: r.cards_reviewed, newCards: r.new_cards, durationMs: Number(r.duration_ms) });
const toDaily = (r: Row): DailyRow => ({ date: r.activity_date, language: r.language, cardsReviewed: r.cards_reviewed, newCards: r.new_cards, studyMs: Number(r.study_ms), goalMet: r.goal_met });

/** Baixa o currículo e os seus dados. Nunca sobrescreve o que ainda não foi enviado. */
export async function pull(db: TesseraDB, userId: string): Promise<void> {
  const pending = await db.outbox.toArray();
  const pendingKeys = new Set(pending.map((p) => `${p.kind}:${p.key}`));
  const since = iso(Date.now() - 90 * 86_400_000);

  const [decks, cards, states, logs, sessions, daily, settings] = await Promise.all([
    fetchAll("decks"), fetchAll("cards"), fetchAll("card_state", (q) => q.eq("user_id", userId)),
    fetchAll("review_logs", (q) => q.eq("user_id", userId).gte("reviewed_at", since)),
    fetchAll("study_sessions", (q) => q.eq("user_id", userId).gte("started_at", since)),
    fetchAll("daily_activity", (q) => q.eq("user_id", userId)),
    supabase.from("user_settings").select("*").eq("user_id", userId).maybeSingle(),
  ]);

  await db.transaction("rw", [db.decks, db.cards, db.states, db.logs, db.sessions, db.daily, db.meta], async () => {
    await db.decks.bulkPut(decks.map(toDeck).filter((d) => !pendingKeys.has(`deck:${d.id}`)));
    await db.cards.bulkPut(cards.map(toCard).filter((c) => !pendingKeys.has(`card:${c.id}`)));
    for (const r of states) {
      const remote = toState(r);
      if (pendingKeys.has(`state:${remote.cardId}`)) continue;
      const local = await db.states.get(remote.cardId);
      if (!local || remote.updatedAt > local.updatedAt) await db.states.put(remote);
    }
    await db.logs.bulkPut(logs.map(toLog));
    await db.sessions.bulkPut(sessions.map(toSession).filter((s) => !pendingKeys.has(`session:${s.id}`)));
    for (const r of daily) {
      const remote = toDaily(r);
      if (pendingKeys.has(`daily:${remote.date}|${remote.language}`)) continue;
      const local = await db.daily.get([remote.date, remote.language]);
      await db.daily.put(local ? { ...remote, cardsReviewed: Math.max(local.cardsReviewed, remote.cardsReviewed), newCards: Math.max(local.newCards, remote.newCards), studyMs: Math.max(local.studyMs, remote.studyMs), goalMet: local.goalMet || remote.goalMet } : remote);
    }
    const s = settings.data;
    if (s) {
      const value: Settings = { newPerDay: s.daily_new_cards, streakMin: s.streak_min_cards, startHour: s.day_start_hour, retention: s.desired_retention };
      await db.meta.put({ key: "settings", value: { ...DEFAULT_SETTINGS, ...value } });
    }
    await db.meta.put({ key: "lastPull", value: Date.now() });
  });
}

const ORDER: OutboxKind[] = ["deck", "card", "session", "state", "log", "daily"];

async function upsert(table: string, rows: Row[], onConflict: string, ignoreDuplicates = false) {
  for (let i = 0; i < rows.length; i += 400) {
    const { error } = await supabase.from(table).upsert(rows.slice(i, i + 400), { onConflict, ignoreDuplicates });
    if (error) throw error;
  }
}

/** Envia o que está na fila, na ordem certa (respeita as chaves estrangeiras). */
export async function push(db: TesseraDB, userId: string): Promise<void> {
  const rows = await db.outbox.orderBy("seq").toArray();
  if (!rows.length) return;
  const keys = (kind: OutboxKind) => [...new Set(rows.filter((r) => r.kind === kind).map((r) => r.key))];

  for (const kind of ORDER) {
    const ks = keys(kind);
    if (!ks.length) continue;
    if (kind === "deck") {
      const recs = (await db.decks.bulkGet(ks)).filter((d): d is Deck => !!d && d.ownerId === userId);
      await upsert("decks", recs.map((d) => ({ id: d.id, owner_id: userId, language: d.language, title: d.title, description: d.description ?? null, track: d.track ?? null, level: d.level ?? null, position: d.position, archived: d.archived })), "id");
    } else if (kind === "card") {
      const recs = (await db.cards.bulkGet(ks)).filter((c): c is Card => !!c && c.ownerId === userId);
      await upsert("cards", recs.map((c) => ({ id: c.id, owner_id: userId, deck_id: c.deckId, language: c.language, front: c.front, back: c.back, function: c.function ?? null, register: c.register ?? null, tone: c.tone ?? null, caution: c.caution ?? null, notes: c.notes ?? null, tags: c.tags, position: c.position, archived: c.archived })), "id");
    } else if (kind === "session") {
      const recs = (await db.sessions.bulkGet(ks)).filter((s): s is Session => !!s);
      await upsert("study_sessions", recs.map((s) => ({ id: s.id, user_id: userId, mode: s.mode, language: s.language, started_at: iso(s.startedAt), ended_at: s.endedAt ? iso(s.endedAt) : null, cards_reviewed: s.cardsReviewed, new_cards: s.newCards, duration_ms: s.durationMs })), "id");
    } else if (kind === "state") {
      const recs = (await db.states.bulkGet(ks)).filter((s): s is CardState => !!s);
      await upsert("card_state", recs.map((s) => ({ user_id: userId, card_id: s.cardId, due: iso(s.due), stability: s.stability, difficulty: s.difficulty, elapsed_days: s.elapsedDays, scheduled_days: s.scheduledDays, reps: s.reps, lapses: s.lapses, state: s.state, last_review: s.lastReview ? iso(s.lastReview) : null, suspended: s.suspended, updated_at: iso(s.updatedAt) })), "user_id,card_id");
    } else if (kind === "log") {
      const recs = (await db.logs.bulkGet(ks)).filter((l): l is ReviewLog => !!l);
      await upsert("review_logs", recs.map((l) => ({ id: l.id, user_id: userId, card_id: l.cardId, session_id: l.sessionId, rating: l.rating, state: l.state, due: iso(l.due), stability: l.stability, difficulty: l.difficulty, elapsed_days: l.elapsedDays, last_elapsed_days: l.lastElapsedDays, scheduled_days: l.scheduledDays, reviewed_at: iso(l.reviewedAt), duration_ms: l.durationMs })), "id", true);
    } else {
      const recs = (await Promise.all(ks.map((k) => { const [date, language] = k.split("|"); return db.daily.get([date, language]); }))).filter((d): d is DailyRow => !!d);
      await upsert("daily_activity", recs.map((d) => ({ user_id: userId, activity_date: d.date, language: d.language, cards_reviewed: d.cardsReviewed, new_cards: d.newCards, study_ms: d.studyMs, goal_met: d.goalMet })), "user_id,activity_date,language");
    }
  }
  await db.outbox.bulkDelete(rows.map((r) => r.seq!));
}

export type SyncStatus = "idle" | "syncing" | "offline" | "error";
let running: Promise<SyncStatus> | null = null;

/** Sincroniza (envia e depois baixa). Uma de cada vez; falhas nunca perdem dados locais. */
export function syncNow(db: TesseraDB, userId: string, opts: { pull?: boolean } = {}): Promise<SyncStatus> {
  if (running) return running;
  running = (async (): Promise<SyncStatus> => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline";
    try {
      await push(db, userId);
      if (opts.pull !== false) await pull(db, userId);
      return "idle";
    } catch (e) {
      console.warn("sync falhou, os dados continuam salvos no aparelho", e);
      return typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "error";
    } finally {
      running = null;
    }
  })();
  return running;
}
