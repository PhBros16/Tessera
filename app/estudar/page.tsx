"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useDb } from "@/components/DbProvider";
import { Splash } from "@/components/Splash";
import { TesseraMark } from "@/components/TesseraMark";
import { CloseIcon, FlameIcon, SpeakerIcon } from "@/components/Icons";
import { computeOverview } from "@/lib/overview";
import { MODE_META } from "@/lib/queue";
import { answerCard, endSession, startSession } from "@/lib/study";
import { newCardState, previewLabels } from "@/lib/srs";
import { speak } from "@/lib/speech";
import type { Card, CardState, Language, ModeId, Rating, Session } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;
type Phase = "loading" | "unavailable" | "study" | "done";
const LANG_NAME: Record<Language, string> = { en: "Inglês", it: "Italiano" };
const REGISTER: Record<string, string> = { formal: "Formal", neutro: "Neutro", informal: "Informal", giria: "Gíria" };
const BUTTONS: { r: Rating; label: string; cls: string }[] = [
  { r: 1, label: "Errei", cls: "bg-tomato text-white" },
  { r: 2, label: "Difícil", cls: "bg-saffron text-ink" },
  { r: 3, label: "Bom", cls: "bg-cobalt text-white" },
  { r: 4, label: "Fácil", cls: "bg-ink text-ivory" },
];

function fmtTime(ms: number) {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}min ${String(s % 60).padStart(2, "0")}s`;
}

function Chip({ children, tone = "bg-ink/[0.07] text-ink-soft" }: { children: React.ReactNode; tone?: string }) {
  return <span className={`rounded-full px-3 py-1.5 text-[13px] font-extrabold ${tone}`}>{children}</span>;
}

function Study() {
  const router = useRouter();
  const params = useSearchParams();
  const { db, settings, sync } = useDb();
  const mode = (params.get("modo") ?? "ideal") as ModeId;
  const language = (params.get("idioma") ?? "en") as Language;

  const [phase, setPhase] = useState<Phase>("loading");
  const [queue, setQueue] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [counts, setCounts] = useState<Record<Rating, number>>({ 1: 0, 2: 0, 3: 0, 4: 0 });
  const [streak, setStreak] = useState(0);
  const [totalMs, setTotalMs] = useState(0);

  const cards = useRef(new Map<string, Card>());
  const states = useRef(new Map<string, CardState>());
  const session = useRef<Session | null>(null);
  const shownAt = useRef(0);
  const started = useRef(false);
  const answered = useRef(0);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const ov = await computeOverview(db, settings, language);
      const q = ov.queues[mode];
      if (!q?.available) return setPhase("unavailable");
      ov.cards.forEach((c) => cards.current.set(c.id, c));
      ov.states.forEach((s, id) => states.current.set(id, s));
      session.current = await startSession(db, mode, language);
      setQueue(q.ids);
      setPhase("study");
    })();
  }, [db, settings, language, mode]);

  const card = phase === "study" ? cards.current.get(queue[index]) : undefined;

  const labels = useMemo(() => {
    if (!card) return null;
    const now = Date.now();
    return previewLabels(states.current.get(card.id) ?? newCardState(card.id, now), now, settings.retention);
  }, [card, settings.retention]);

  // nova carta na tela: marca o tempo e toca o áudio
  useEffect(() => {
    if (!card) return;
    shownAt.current = Date.now();
    const t = setTimeout(() => speak(card.front, card.language), 350);
    return () => clearTimeout(t);
  }, [card]);

  const finish = useCallback(async () => {
    if (session.current) await endSession(db, session.current.id);
    const ov = await computeOverview(db, settings, language);
    setStreak(ov.streak.current);
    setPhase("done");
    sync();
  }, [db, settings, language, sync]);

  const exit = useCallback(async () => {
    if (session.current && answered.current > 0) await endSession(db, session.current.id);
    sync();
    router.replace("/inicio");
  }, [db, router, sync]);

  const onRate = useCallback(async (rating: Rating) => {
    if (busy || !flipped || !card || !session.current) return;
    setBusy(true);
    const duration = Date.now() - shownAt.current;
    const { state } = await answerCard(db, { card, rating, durationMs: duration, sessionId: session.current.id, settings });
    states.current.set(card.id, state);
    answered.current += 1;
    setCounts((c) => ({ ...c, [rating]: c[rating] + 1 }));
    setTotalMs((t) => t + Math.min(duration, 120_000));
    let q = queue;
    if (rating === 1) { q = [...queue]; q.splice(Math.min(index + 4, q.length), 0, card.id); setQueue(q); } // errou: volta daqui a pouco
    if (index + 1 >= q.length) await finish();
    else { setIndex(index + 1); setFlipped(false); }
    setBusy(false);
  }, [busy, flipped, card, db, settings, queue, index, finish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== "study") return;
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); setFlipped((f) => !f); }
      else if (flipped && ["1", "2", "3", "4"].includes(e.key)) onRate(Number(e.key) as Rating);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, flipped, onRate]);

  if (phase === "loading") return <Splash />;

  if (phase === "unavailable") {
    return (
      <main className="grid min-h-dvh place-items-center px-8 text-center">
        <div>
          <h1 className="text-2xl font-semibold">Esse modo não está disponível agora</h1>
          <p className="mx-auto mt-3 max-w-xs text-ink-soft">Ele abre quando houver cartas suficientes para preencher o tempo.</p>
          <button onClick={() => router.replace("/inicio")} className="mt-8 h-14 rounded-full bg-cobalt px-8 text-lg font-extrabold text-white shadow-pop">Voltar</button>
        </div>
      </main>
    );
  }

  if (phase === "done") {
    const total = counts[1] + counts[2] + counts[3] + counts[4];
    const hit = total ? Math.round(((total - counts[1]) / total) * 100) : 0;
    const stat = (v: string, l: string) => (
      <div className="rounded-3xl bg-paper p-4 text-center shadow-soft ring-1 ring-line"><p className="font-display text-2xl font-semibold">{v}</p><p className="mt-0.5 text-[13px] font-bold text-ink-soft">{l}</p></div>
    );
    return (
      <main className="grain relative isolate flex min-h-dvh flex-col overflow-hidden">
        <div aria-hidden className="absolute -top-24 left-1/2 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-saffron/35 blur-3xl" />
        <div className="safe-top safe-bottom mx-auto flex w-full max-w-md flex-1 flex-col px-6">
          <div className="my-auto text-center">
            <div className="flex justify-center"><TesseraMark size={104} animated /></div>
            <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 0.5, ease }} className="mt-7 text-[2.2rem] font-semibold leading-tight">Sessão concluída!</motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="mt-2 text-ink-soft">Cada peça no lugar. Seu repertório cresceu hoje.</motion.p>
            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.35, duration: 0.5, ease }} className="mt-7 grid grid-cols-3 gap-3">
              {stat(String(total), "cartas")}{stat(fmtTime(totalMs), "de estudo")}{stat(`${hit}%`, "lembradas")}
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5, duration: 0.5, ease }} className="mt-3 flex items-center justify-center gap-2.5 rounded-3xl bg-ink px-5 py-4 text-ivory">
              <FlameIcon size={26} className="text-saffron" />
              <span className="text-lg font-extrabold">{streak > 0 ? `${streak} ${streak === 1 ? "dia" : "dias"} de sequência` : "Estude mais um pouco para iniciar sua sequência"}</span>
            </motion.div>
          </div>
          <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.7 }} whileTap={{ scale: 0.97 }} onClick={() => router.replace("/inicio")}
            className="mb-2 h-14 w-full rounded-full bg-cobalt text-lg font-extrabold text-white shadow-pop">Voltar ao início</motion.button>
        </div>
      </main>
    );
  }

  const face = "absolute inset-0 flex flex-col rounded-[2rem] bg-paper p-6 shadow-soft ring-1 ring-line";
  const hide = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" } as const;

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden className="absolute -right-24 top-24 -z-10 h-72 w-72 rounded-full bg-cobalt/15 blur-3xl" />
      <header className="safe-top mx-auto flex w-full max-w-md items-center gap-3 px-5">
        <motion.button whileTap={{ scale: 0.88 }} onClick={exit} aria-label="Sair da sessão" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-paper shadow-soft ring-1 ring-line"><CloseIcon size={20} /></motion.button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-ink/[0.08]">
          <motion.div className="h-full rounded-full bg-cobalt" animate={{ width: `${(index / Math.max(queue.length, 1)) * 100}%` }} transition={{ type: "spring", stiffness: 140, damping: 20 }} />
        </div>
        <span className="w-14 shrink-0 text-right text-sm font-extrabold tabular-nums text-ink-soft">{index + 1}/{queue.length}</span>
      </header>
      <p className="mx-auto mt-3 text-[13px] font-extrabold uppercase tracking-[0.16em] text-ink-soft/70">{MODE_META[mode].name} · {LANG_NAME[language]}</p>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-4">
        <div className="relative flex-1" style={{ perspective: 1400 }}>
          <AnimatePresence mode="wait" initial={false}>
            {card && (
              <motion.div key={`${index}-${card.id}`} className="absolute inset-0" initial={{ opacity: 0, x: 48, scale: 0.96 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -48, scale: 0.96 }} transition={{ duration: 0.28, ease }}>
                <motion.div role="button" tabIndex={0} aria-label="Virar carta" onClick={() => setFlipped((f) => !f)} className="relative h-full w-full cursor-pointer select-none"
                  style={{ transformStyle: "preserve-3d" }} animate={{ rotateY: flipped ? 180 : 0 }} transition={{ type: "spring", stiffness: 170, damping: 20 }}>
                  {/* frente */}
                  <div className={face} style={hide}>
                    <div className="flex items-center justify-between"><Chip>{LANG_NAME[card.language]}</Chip>{card.function && <Chip tone="bg-cobalt/10 text-cobalt">{card.function}</Chip>}</div>
                    <p className="font-display my-auto text-balance text-center text-[2.4rem] font-semibold leading-[1.12]">{card.front}</p>
                    <div className="flex items-center justify-between">
                      <motion.button type="button" whileTap={{ scale: 0.88 }} onClick={(e) => { e.stopPropagation(); speak(card.front, card.language); }} aria-label="Ouvir" className="grid h-14 w-14 place-items-center rounded-full bg-cobalt text-white shadow-pop"><SpeakerIcon size={26} /></motion.button>
                      <span className="text-sm font-bold text-ink-soft/70">Toque para virar</span>
                    </div>
                  </div>
                  {/* verso */}
                  <div className={face} style={{ ...hide, transform: "rotateY(180deg)" }}>
                    <div className="flex items-center gap-3">
                      <motion.button type="button" whileTap={{ scale: 0.88 }} onClick={(e) => { e.stopPropagation(); speak(card.front, card.language); }} aria-label="Ouvir" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cobalt/10 text-cobalt"><SpeakerIcon size={22} /></motion.button>
                      <p className="font-display text-lg font-semibold leading-snug text-ink-soft">{card.front}</p>
                    </div>
                    <div className="my-auto overflow-y-auto py-4">
                      <p className="font-display text-balance text-center text-[2rem] font-semibold leading-tight">{card.back}</p>
                      <div className="mt-5 flex flex-wrap justify-center gap-2">
                        {card.register && <Chip tone={card.register === "formal" ? "bg-cobalt/10 text-cobalt" : card.register === "giria" ? "bg-tomato/10 text-tomato" : "bg-saffron/25 text-ink"}>{REGISTER[card.register]}</Chip>}
                        {card.tone && <Chip>{card.tone}</Chip>}
                        {card.function && <Chip>{card.function}</Chip>}
                      </div>
                      {card.caution && <p className="mx-auto mt-4 max-w-xs rounded-2xl bg-tomato/10 px-4 py-3 text-center text-[14px] font-bold leading-snug text-tomato">{card.caution}</p>}
                      {card.notes && <p className="mx-auto mt-4 max-w-xs text-center text-[15px] font-semibold leading-snug text-ink-soft">{card.notes}</p>}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-4 min-h-[5.5rem]">
          <AnimatePresence mode="wait" initial={false}>
            {!flipped ? (
              <motion.button key="show" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} whileTap={{ scale: 0.97 }} onClick={() => setFlipped(true)}
                className="h-16 w-full rounded-full bg-cobalt text-lg font-extrabold text-white shadow-pop">Mostrar resposta</motion.button>
            ) : (
              <motion.div key="rate" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 14 }} className="grid grid-cols-4 gap-2">
                {BUTTONS.map((b) => (
                  <motion.button key={b.r} disabled={busy} whileTap={{ scale: 0.93 }} onClick={() => onRate(b.r)} className={`flex h-[5.25rem] flex-col items-center justify-center gap-0.5 rounded-3xl shadow-soft ${b.cls}`}>
                    <span className="text-[17px] font-extrabold">{b.label}</span>
                    <span className="text-[12px] font-bold opacity-80">{labels?.[b.r]}</span>
                  </motion.button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}

export default function EstudarPage() {
  return <Suspense fallback={<Splash />}><Study /></Suspense>;
}
