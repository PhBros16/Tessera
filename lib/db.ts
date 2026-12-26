import Dexie, { type Table } from "dexie";
import type { Card, CardState, DailyRow, Deck, OutboxRow, ReviewLog, Session } from "./types";

/** Banco local do aparelho. Um por usuário. Estudar nunca depende de internet. */
export class TesseraDB extends Dexie {
  decks!: Table<Deck, string>;
  cards!: Table<Card, string>;
  states!: Table<CardState, string>;
  logs!: Table<ReviewLog, string>;
  sessions!: Table<Session, string>;
  daily!: Table<DailyRow, [string, string]>;
  outbox!: Table<OutboxRow, number>;
  meta!: Table<{ key: string; value: unknown }, string>;

  constructor(userId: string) {
    super(`tessera-${userId}`);
    this.version(1).stores({
      decks: "id, language",
      cards: "id, deckId, language",
      states: "cardId, due, state",
      logs: "id, cardId, reviewedAt, sessionId",
      sessions: "id, startedAt",
      daily: "[date+language], date",
      outbox: "++seq, kind",
      meta: "key",
    });
  }
}

export interface Settings { newPerDay: number; streakMin: number; startHour: number; retention: number }
export const DEFAULT_SETTINGS: Settings = { newPerDay: 10, streakMin: 10, startHour: 4, retention: 0.9 };

export async function getSettings(db: TesseraDB): Promise<Settings> {
  const row = await db.meta.get("settings");
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) };
}

/** Marca um registro para ser enviado ao servidor. Sempre insere (sem deduplicar): evita perder mudanças durante um envio em andamento. */
export function enqueue(db: TesseraDB, kind: OutboxRow["kind"], key: string) {
  return db.outbox.add({ kind, key });
}

export const uuid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
      });
