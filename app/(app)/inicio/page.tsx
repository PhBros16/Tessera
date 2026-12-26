"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { AccountMenu } from "@/components/AccountMenu";
import { useDb } from "@/components/DbProvider";
import { ChevronIcon, FlameIcon, LockIcon, PlusIcon, StarIcon, TimerIcon } from "@/components/Icons";
import { MODE_META, MODE_ORDER } from "@/lib/queue";
import { useOverview } from "@/lib/overview";
import type { Language, ModeId } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;
const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } } };
const item: Variants = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } };

const LANGS: { id: Language; label: string }[] = [{ id: "en", label: "Inglês" }, { id: "it", label: "Italiano" }];
const TILE: Record<ModeId, string> = { ideal: "bg-cobalt", bom: "bg-tomato", medio: "bg-saffron text-ink", curtinho: "bg-ink" };

const greeting = (h: number) => (h < 5 ? "Boa madrugada" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite");

export default function Inicio() {
  const { settings, status } = useDb();
  const [lang, setLang] = useState<Language>("en");
  const [hello, setHello] = useState("Olá");
  useEffect(() => { setHello(greeting(new Date().getHours())); const s = localStorage.getItem("tessera-lang"); if (s === "en" || s === "it") setLang(s); }, []);
  const pick = (l: Language) => { setLang(l); localStorage.setItem("tessera-lang", l); };
  const ov = useOverview(lang);
  const ideal = ov?.queues.ideal;
  const goal = Math.min(ov?.todayReviewed ?? 0, settings.streakMin);

  return (
    <motion.div variants={list} initial="hidden" animate="show">
      <motion.header variants={item} className="safe-top flex items-center justify-between pb-1">
        <div>
          <p className="text-sm font-extrabold text-ink-soft">{hello}</p>
          <h1 className="whitespace-nowrap text-[1.7rem] font-semibold leading-tight">Vamos estudar?</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 items-center gap-1.5 rounded-full bg-paper px-3.5 shadow-soft ring-1 ring-line" title="Sequência de dias">
            <FlameIcon size={20} className={ov?.goalMet ? "text-tomato" : ov?.streak.current ? "text-saffron" : "text-ink-soft/40"} />
            <span className={`text-base font-extrabold ${ov?.streak.current ? "text-ink" : "text-ink-soft"}`}>{ov?.streak.current ?? 0}</span>
          </div>
          <AccountMenu />
        </div>
      </motion.header>

      <motion.div variants={item} className="relative mt-5 grid grid-cols-2 rounded-full bg-ink/[0.06] p-1.5">
        {LANGS.map((l) => (
          <button key={l.id} type="button" onClick={() => pick(l.id)} className="relative z-10 h-11 rounded-full text-[15px] font-extrabold">
            {lang === l.id && <motion.span layoutId="lang" className="absolute inset-0 -z-10 rounded-full bg-paper shadow-soft" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
            <span className={lang === l.id ? "text-ink" : "text-ink-soft"}>{l.label}</span>
          </button>
        ))}
      </motion.div>

      <motion.section variants={item} className="relative mt-5 overflow-hidden rounded-4xl bg-ink p-6 text-ivory shadow-soft">
        <motion.div aria-hidden className="absolute -right-6 -top-8 h-32 w-32 rounded-[2rem] bg-saffron/90" animate={{ rotate: [12, 18, 12] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }} />
        <motion.div aria-hidden className="absolute right-9 top-9 h-16 w-16 rounded-[1.4rem] bg-tomato" animate={{ rotate: [-10, -16, -10] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} />
        {!ov ? (
          <div className="relative h-[11.5rem]"><div className="h-7 w-44 animate-pulse rounded-full bg-ivory/15" /><div className="mt-4 h-4 w-52 animate-pulse rounded-full bg-ivory/10" /><div className="absolute inset-x-0 bottom-0 h-14 animate-pulse rounded-full bg-ivory/10" /></div>
        ) : ov.total === 0 ? (
          <div className="relative"><div className="max-w-[13.5rem]">
            <h2 className="text-2xl font-semibold leading-snug">{status === "syncing" ? "Baixando sua biblioteca…" : "Biblioteca vazia"}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ivory/75">{status === "offline" ? "Sem internet. Conecte-se uma vez para baixar o currículo." : "As cartas aparecem aqui assim que a sincronização terminar."}</p></div>
            <div className="mt-6 flex h-14 items-center justify-center rounded-full bg-ivory/15 text-lg font-extrabold text-ivory/60"><LockIcon size={20} className="mr-2" /> Estudar agora</div>
          </div>
        ) : ideal?.available ? (
          <div className="relative">
            <div className="max-w-[13.5rem]">
              <h2 className="text-2xl font-semibold leading-snug">{ideal.ids.length} {ideal.ids.length === 1 ? "carta" : "cartas"} para hoje</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ivory/75">Cerca de {ideal.estMinutes} min. Meta do dia: {goal}/{settings.streakMin}.</p>
            </div>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-ivory/15"><motion.div className="h-full rounded-full bg-saffron" initial={{ width: 0 }} animate={{ width: `${(goal / settings.streakMin) * 100}%` }} transition={{ duration: 0.8, ease }} /></div>
            <Link href={`/estudar?modo=ideal&idioma=${lang}`} className="mt-5 block">
              <motion.span whileTap={{ scale: 0.97 }} whileHover={{ y: -2 }} className="flex h-14 items-center justify-center gap-2 rounded-full bg-cobalt text-lg font-extrabold text-white shadow-pop">Estudar agora <ChevronIcon size={20} /></motion.span>
            </Link>
          </div>
        ) : (
          <div className="relative">
            <div className="max-w-[13.5rem]"><h2 className="text-2xl font-semibold leading-snug">Tudo em dia por hoje!</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ivory/75">{ov.goalMet ? "Meta do dia cumprida." : "Quer ir além? Os modos abaixo revisam as cartas mais perto de serem esquecidas."}</p></div>
            <div className="mt-6 flex h-14 items-center justify-center gap-2 rounded-full bg-ivory/15 text-lg font-extrabold text-ivory/70">Nada pendente</div>
          </div>
        )}
      </motion.section>

      <motion.h2 variants={item} className="mb-3 mt-8 text-xl font-semibold">Quanto tempo você tem?</motion.h2>
      <AnimatePresence mode="wait">
        <motion.ul key={lang} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.22 }} className="flex flex-col gap-3">
          {MODE_ORDER.map((id) => {
            const q = ov?.queues[id];
            const ok = !!q?.available;
            const Icon = id === "ideal" ? StarIcon : TimerIcon;
            const sub = ok ? `${q!.ids.length} cartas · ~${q!.estMinutes} min` : id === "ideal" ? (q?.reason === "empty" && ov!.total > 0 ? "Nada para hoje" : "Sem cartas") : `Precisa de ${q?.needed ?? "…"} cartas`;
            const body = (
              <>
                <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white ${TILE[id]} ${ok ? "" : "opacity-40"}`}><Icon size={26} /></span>
                <div className="min-w-0 flex-1">
                  <p className={`text-lg font-extrabold leading-tight ${ok ? "text-ink" : "text-ink/70"}`}>{MODE_META[id].name}</p>
                  <p className="text-[15px] font-semibold leading-snug text-ink-soft/80">{MODE_META[id].desc}</p>
                  <p className={`mt-0.5 text-[13px] font-extrabold ${ok ? "text-cobalt" : "text-ink-soft/70"}`}>{sub}</p>
                </div>
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${ok ? "bg-cobalt text-white" : "bg-ink/[0.06] text-ink-soft"}`}>{ok ? <ChevronIcon size={20} /> : <LockIcon size={18} />}</span>
              </>
            );
            const base = "flex items-center gap-4 rounded-3xl bg-paper p-3.5 shadow-soft ring-1 ring-line";
            return (
              <li key={id}>
                {ok ? <Link href={`/estudar?modo=${id}&idioma=${lang}`}><motion.div whileTap={{ scale: 0.98 }} className={base}>{body}</motion.div></Link> : <div className={`${base} opacity-90`}>{body}</div>}
              </li>
            );
          })}
        </motion.ul>
      </AnimatePresence>
      <motion.p variants={item} className="mt-4 px-2 text-center text-sm font-semibold leading-relaxed text-ink-soft/80">Cada modo só abre quando há cartas suficientes para preencher o tempo. O Ideal prepara a sessão completa do dia.</motion.p>

      <motion.div variants={item} className="mt-6">
        <Link href="/cartas/nova"><motion.div whileTap={{ scale: 0.98 }} className="flex items-center gap-4 rounded-3xl bg-paper/70 p-3.5 ring-1 ring-dashed ring-ink/20">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-ink/[0.06] text-ink"><PlusIcon size={26} /></span>
          <div><p className="text-lg font-extrabold leading-tight">Criar minha carta</p><p className="text-[15px] font-semibold text-ink-soft/80">Adicione frases do seu jeito</p></div>
        </motion.div></Link>
      </motion.div>
    </motion.div>
  );
}
