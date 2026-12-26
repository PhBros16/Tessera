export type Language = "en" | "it";
export type ModeId = "ideal" | "bom" | "medio" | "curtinho";
export type Rating = 1 | 2 | 3 | 4; // 1 errei · 2 difícil · 3 bom · 4 fácil
export type Register = "formal" | "neutro" | "informal" | "giria";

export interface Deck {
  id: string; ownerId: string | null; language: Language; title: string;
  description?: string | null; track?: string | null; level?: string | null;
  position: number; archived: boolean; updatedAt: number;
}
export interface Card {
  id: string; ownerId: string | null; deckId: string; language: Language;
  front: string; back: string; function?: string | null; register?: Register | null;
  tone?: string | null; caution?: string | null; notes?: string | null;
  tags: string[]; position: number; archived: boolean; updatedAt: number;
}
export interface CardState {
  cardId: string; due: number; stability: number; difficulty: number;
  elapsedDays: number; scheduledDays: number; reps: number; lapses: number;
  state: 0 | 1 | 2 | 3; lastReview: number | null; suspended: boolean; updatedAt: number;
}
export interface ReviewLog {
  id: string; cardId: string; sessionId: string | null; rating: Rating; state: 0 | 1 | 2 | 3;
  due: number; stability: number; difficulty: number; elapsedDays: number;
  lastElapsedDays: number; scheduledDays: number; reviewedAt: number; durationMs: number;
}
export interface Session {
  id: string; mode: ModeId | "livre"; language: Language | null; startedAt: number;
  endedAt: number | null; cardsReviewed: number; newCards: number; durationMs: number;
}
export interface DailyRow {
  date: string; language: string; cardsReviewed: number; newCards: number; studyMs: number; goalMet: boolean;
}
export type OutboxKind = "state" | "log" | "session" | "daily" | "card" | "deck";
export interface OutboxRow { seq?: number; kind: OutboxKind; key: string }
