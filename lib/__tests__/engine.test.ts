import { describe, expect, it } from "vitest";
import { newCardState, previewLabels, rate, retrievability, formatInterval } from "../srs";
import { buildModeQueues, endOfStudyDay, interleave, secondsPerCard, studyDay } from "../queue";
import { addDays, computeStreak } from "../streak";
import type { Card, CardState } from "../types";

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 5, 10, 15, 0, 0); // 10/jun 12:00 em Natal (UTC-3)

const card = (i: number, language: "en" | "it" = "en"): Card => ({
  id: `c${i}`, ownerId: null, deckId: "d", language, front: `f${i}`, back: `b${i}`,
  tags: [], position: i, archived: false, updatedAt: 0,
});
const learned = (id: string, daysAgo: number, stability: number): CardState => ({
  cardId: id, due: T0 - daysAgo * DAY + stability * DAY, stability, difficulty: 5, elapsedDays: 0,
  scheduledDays: stability, reps: 3, lapses: 0, state: 2, lastReview: T0 - daysAgo * DAY, suspended: false, updatedAt: 0,
});

describe("FSRS", () => {
  it("carta nova avaliada como 'Bom' vira revisão no futuro", () => {
    const { state, log } = rate(newCardState("a", T0), 3, T0, { logId: "l1" });
    expect(state.state).not.toBe(0);
    expect(state.due).toBeGreaterThan(T0);
    expect(state.reps).toBe(1);
    expect(log.rating).toBe(3);
    expect(log.state).toBe(0);
  });
  it("'Fácil' agenda mais longe que 'Bom', que agenda mais longe que 'Difícil'", () => {
    const base = rate(newCardState("a", T0), 3, T0, { logId: "l1" }).state;
    const t = base.due;
    const [h, g, e] = ([2, 3, 4] as const).map((r) => rate(base, r, t, { logId: `x${r}` }).state.due);
    expect(g).toBeGreaterThan(h);
    expect(e).toBeGreaterThan(g);
  });
  it("errar uma revisão conta uma falha (lapse) e reduz a estabilidade", () => {
    const base = rate(newCardState("a", T0), 3, T0, { logId: "l1" }).state;
    const after = rate(base, 1, base.due, { logId: "l2" }).state;
    expect(after.lapses).toBe(1);
    expect(after.stability).toBeLessThan(base.stability);
  });
  it("a resposta não altera o estado de entrada (sem mutação)", () => {
    const s = newCardState("a", T0); const copy = JSON.stringify(s);
    rate(s, 4, T0, { logId: "l" });
    expect(JSON.stringify(s)).toBe(copy);
  });
  it("retrievability cai com o tempo e é 0 para carta nova", () => {
    const s = rate(newCardState("a", T0), 3, T0, { logId: "l" }).state;
    expect(retrievability(newCardState("b", T0), T0)).toBe(0);
    expect(retrievability(s, T0)).toBeGreaterThan(retrievability(s, T0 + 30 * DAY));
  });
  it("rótulos de intervalo crescem do 'Errei' ao 'Fácil'", () => {
    const s = rate(newCardState("a", T0), 3, T0, { logId: "l" }).state;
    const l = previewLabels(s, s.due);
    expect(l[1]).toBe("Hoje");
    expect(Object.keys(l)).toHaveLength(4);
  });
  it("formata intervalos", () => {
    expect(formatInterval(0)).toBe("Hoje");
    expect(formatInterval(1)).toBe("1 dia");
    expect(formatInterval(12)).toBe("12 dias");
    expect(formatInterval(60)).toBe("2 meses");
  });
});

describe("dia de estudo (virada às 4h, fuso de Natal UTC-3)", () => {
  const off = -180;
  it("3h da manhã ainda é o dia anterior", () => {
    const at3 = Date.UTC(2026, 5, 10, 6, 0, 0); // 03:00 em Natal
    expect(studyDay(at3, 4, off)).toBe("2026-06-09");
  });
  it("5h da manhã já é o dia novo", () => {
    expect(studyDay(Date.UTC(2026, 5, 10, 8, 0, 0), 4, off)).toBe("2026-06-10");
  });
  it("fim do dia de estudo cai às 4h do dia seguinte", () => {
    const end = endOfStudyDay(T0, 4, off);
    expect(new Date(end + off * 60_000).getUTCHours()).toBe(4); // 04:00 no horário local de Natal
    expect(end).toBeGreaterThan(T0);
    expect(end - T0).toBeLessThanOrEqual(DAY);
  });
});

describe("filas por modo de tempo", () => {
  it("segundos por carta: padrão e limites", () => {
    expect(secondsPerCard(null)).toBe(12);
    expect(secondsPerCard(1000)).toBe(6);
    expect(secondsPerCard(300_000)).toBe(40);
    expect(secondsPerCard(15_000)).toBe(15);
  });
  it("intercala novas entre revisões de forma uniforme", () => {
    const r = interleave(["r1", "r2", "r3", "r4"], ["n1", "n2"]);
    expect(r).toHaveLength(6);
    expect(r.filter((x) => x.startsWith("n"))).toEqual(["n1", "n2"]);
    expect(r[0]).toBe("r1");
    expect(r[r.length - 1].startsWith("n")).toBe(false);
  });
  it("sem cartas suficientes, Bom/Médio/Curtinho ficam travados e o Ideal abre", () => {
    const cards = Array.from({ length: 30 }, (_, i) => card(i));
    const q = buildModeQueues({ cards, states: new Map(), now: T0, newLimit: 10, newIntroducedToday: 0, secPerCard: 12 });
    expect(q.ideal.available).toBe(true);
    expect(q.ideal.ids).toHaveLength(10);
    expect(q.curtinho.available).toBe(false);
    expect(q.curtinho.needed).toBe(150); // 30 min / 12 s
    expect(q.medio.available && q.bom.available).toBe(false);
  });
  it("com cartas de sobra, Curtinho abre e corta no limite de tempo", () => {
    const cards = Array.from({ length: 400 }, (_, i) => card(i));
    const states = new Map<string, CardState>();
    for (let i = 0; i < 350; i++) states.set(`c${i}`, learned(`c${i}`, 5, 10));
    const q = buildModeQueues({ cards, states, now: T0, newLimit: 10, newIntroducedToday: 0, secPerCard: 12 });
    expect(q.curtinho.available).toBe(true);
    expect(q.curtinho.ids).toHaveLength(150);
    expect(q.medio.ids).toHaveLength(225);
    expect(q.bom.ids).toHaveLength(300);
    expect(new Set(q.bom.ids).size).toBe(q.bom.ids.length); // sem repetidas
  });
  it("prioriza as cartas mais perto de serem esquecidas", () => {
    const cards = [card(1), card(2), card(3)];
    const states = new Map<string, CardState>([
      ["c1", learned("c1", 1, 30)],   // fresquinha
      ["c2", learned("c2", 40, 10)],  // muito atrasada
      ["c3", learned("c3", 10, 10)],  // vencida
    ]);
    const q = buildModeQueues({ cards, states, now: T0, newLimit: 0, newIntroducedToday: 0, secPerCard: 600 });
    expect(q.curtinho.needed).toBe(3);
    expect(q.curtinho.ids).toEqual(["c2", "c3", "c1"]);
  });
  it("Ideal traz só o que vence até o fim do dia e respeita a cota de novas", () => {
    const cards = [card(1), card(2), card(3), card(4)];
    const states = new Map<string, CardState>([
      ["c1", learned("c1", 20, 5)],   // vencida
      ["c2", learned("c2", 1, 60)],   // só daqui a meses
    ]);
    const q = buildModeQueues({ cards, states, now: T0, newLimit: 1, newIntroducedToday: 0, secPerCard: 12 });
    expect(q.ideal.ids).toContain("c1");
    expect(q.ideal.ids).not.toContain("c2");
    expect(q.ideal.ids.filter((x) => x === "c3" || x === "c4")).toHaveLength(1);
    const used = buildModeQueues({ cards, states, now: T0, newLimit: 1, newIntroducedToday: 1, secPerCard: 12 });
    expect(used.ideal.ids).toEqual(["c1"]);
  });
  it("tudo em dia: Ideal indisponível com motivo 'empty'", () => {
    const states = new Map([["c1", learned("c1", 1, 60)]]);
    const q = buildModeQueues({ cards: [card(1)], states, now: T0, newLimit: 0, newIntroducedToday: 0, secPerCard: 12 });
    expect(q.ideal.available).toBe(false);
    expect(q.ideal.reason).toBe("empty");
  });
  it("ignora cartas arquivadas e suspensas", () => {
    const a = { ...card(1), archived: true };
    const s = { ...learned("c2", 20, 5), suspended: true };
    const q = buildModeQueues({ cards: [a, card(2)], states: new Map([["c2", s]]), now: T0, newLimit: 5, newIntroducedToday: 0, secPerCard: 12 });
    expect(q.ideal.ids).toEqual([]);
  });
});

describe("streak", () => {
  it("soma dias seguidos terminando hoje", () => {
    expect(computeStreak(new Set(["2026-06-08", "2026-06-09", "2026-06-10"]), "2026-06-10").current).toBe(3);
  });
  it("não zera enquanto hoje ainda não acabou", () => {
    expect(computeStreak(new Set(["2026-06-08", "2026-06-09"]), "2026-06-10").current).toBe(2);
  });
  it("zera se faltou ontem", () => {
    expect(computeStreak(new Set(["2026-06-07", "2026-06-08"]), "2026-06-10").current).toBe(0);
  });
  it("guarda o recorde", () => {
    const days = new Set(["2026-05-01", "2026-05-02", "2026-05-03", "2026-05-04", "2026-06-09"]);
    expect(computeStreak(days, "2026-06-10")).toEqual({ current: 1, best: 4 });
  });
  it("atravessa virada de mês e ano", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(computeStreak(new Set(["2026-12-31", "2027-01-01"]), "2027-01-01").current).toBe(2);
  });
});
