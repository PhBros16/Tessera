"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useDb } from "@/components/DbProvider";
import type { Settings, TesseraDB } from "./db";
import { buildModeQueues, secondsPerCard, studyDay } from "./queue";
import { computeStreak } from "./streak";
import type { CardState, Language } from "./types";

export async function computeOverview(db: TesseraDB, settings: Settings, language: Language, now = Date.now()) {
  const cards = await db.cards.where("language").equals(language).toArray();
  const states = new Map<string, CardState>((await db.states.toArray()).map((s) => [s.cardId, s]));
  const recent = await db.logs.orderBy("reviewedAt").reverse().limit(300).toArray();
  const durations = recent.map((l) => l.durationMs).filter((d) => d > 0).sort((a, b) => a - b);
  const median = durations.length >= 20 ? durations[Math.floor(durations.length / 2)] : null;

  const today = studyDay(now, settings.startHour);
  const todayLang = await db.daily.get([today, language]);
  const todayAll = await db.daily.get([today, "all"]);
  const goalDays = new Set((await db.daily.toArray()).filter((d) => d.language === "all" && d.goalMet).map((d) => d.date));

  const queues = buildModeQueues({
    cards, states, now, newLimit: settings.newPerDay, newIntroducedToday: todayLang?.newCards ?? 0,
    secPerCard: secondsPerCard(median), startHour: settings.startHour, retention: settings.retention,
  });
  return {
    cards, states, queues, total: cards.length,
    learned: cards.filter((c) => (states.get(c.id)?.state ?? 0) !== 0).length,
    streak: computeStreak(goalDays, today),
    todayReviewed: todayAll?.cardsReviewed ?? 0, goalMet: !!todayAll?.goalMet,
  };
}

export function useOverview(language: Language) {
  const { db, settings } = useDb();
  return useLiveQuery(() => computeOverview(db, settings, language), [db, language, settings], undefined);
}
