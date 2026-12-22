"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { AccountMenu } from "@/components/AccountMenu";
import { FlameIcon, LockIcon, StarIcon, TimerIcon } from "@/components/Icons";

const ease = [0.22, 1, 0.36, 1] as const;
const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } } };
const item: Variants = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } };

const LANGS = [{ id: "en", label: "Inglês" }, { id: "it", label: "Italiano" }];
const MODES = [
  { id: "ideal", name: "Ideal", desc: "Todas as cartas do dia", tile: "bg-cobalt", Icon: StarIcon },
  { id: "bom", name: "Bom", desc: "Até 1 hora de estudo", tile: "bg-tomato", Icon: TimerIcon },
  { id: "medio", name: "Médio", desc: "Até 45 minutos de estudo", tile: "bg-saffron", Icon: TimerIcon },
  { id: "curtinho", name: "Curtinho", desc: "Até 30 minutos de estudo", tile: "bg-ink", Icon: TimerIcon },
];

function greeting(h: number) {
  if (h < 5) return "Boa madrugada";
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

export default function Inicio() {
  const [lang, setLang] = useState("en");
  const [hello, setHello] = useState("Olá");
  useEffect(() => setHello(greeting(new Date().getHours())), []);

  return (
    <motion.div variants={list} initial="hidden" animate="show">
      <motion.header variants={item} className="safe-top flex items-center justify-between pb-1">
        <div>
          <p className="text-sm font-extrabold text-ink-soft">{hello}</p>
          <h1 className="whitespace-nowrap text-[1.7rem] font-semibold leading-tight">Vamos estudar?</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 items-center gap-1.5 rounded-full bg-paper px-3.5 shadow-soft ring-1 ring-line" title="Sequência de dias">
            <FlameIcon size={20} className="text-ink-soft/40" />
            <span className="text-base font-extrabold text-ink-soft">0</span>
          </div>
          <AccountMenu />
        </div>
      </motion.header>

      <motion.div variants={item} className="relative mt-5 grid grid-cols-2 rounded-full bg-ink/[0.06] p-1.5">
        {LANGS.map((l) => (
          <button key={l.id} type="button" onClick={() => setLang(l.id)} className="relative z-10 h-11 rounded-full text-[15px] font-extrabold">
            {lang === l.id && <motion.span layoutId="lang" className="absolute inset-0 -z-10 rounded-full bg-paper shadow-soft" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
            <span className={lang === l.id ? "text-ink" : "text-ink-soft"}>{l.label}</span>
          </button>
        ))}
      </motion.div>

      <motion.section variants={item} className="relative mt-5 overflow-hidden rounded-4xl bg-ink p-6 text-ivory shadow-soft">
        <motion.div aria-hidden className="absolute -right-6 -top-8 h-32 w-32 rounded-[2rem] bg-saffron/90" animate={{ rotate: [12, 18, 12] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }} />
        <motion.div aria-hidden className="absolute right-9 top-9 h-16 w-16 rounded-[1.4rem] bg-tomato" animate={{ rotate: [-10, -16, -10] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} />
        <div className="relative max-w-[13.5rem]">
          <h2 className="text-2xl font-semibold leading-snug">Sua biblioteca começa aqui</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ivory/75">Assim que as primeiras cartas chegarem, os modos de estudo se abrem sozinhos.</p>
        </div>
        <motion.button type="button" disabled whileTap={{ scale: 0.98 }} className="relative mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ivory/15 text-lg font-extrabold text-ivory/60">
          <LockIcon size={20} /> Estudar agora
        </motion.button>
      </motion.section>

      <motion.h2 variants={item} className="mb-3 mt-8 text-xl font-semibold">Quanto tempo você tem?</motion.h2>
      <AnimatePresence mode="wait">
        <motion.ul key={lang} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.22 }} className="flex flex-col gap-3">
          {MODES.map(({ id, name, desc, tile, Icon }) => (
            <li key={id} className="flex items-center gap-4 rounded-3xl bg-paper p-3.5 opacity-90 shadow-soft ring-1 ring-line">
              <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white ${tile} opacity-40`}><Icon size={26} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-extrabold leading-tight text-ink/70">{name}</p>
                <p className="text-[15px] font-semibold leading-snug text-ink-soft/80">{desc}</p>
              </div>
              <span title="Sem cartas suficientes" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink/[0.06] text-ink-soft"><LockIcon size={18} /></span>
            </li>
          ))}
        </motion.ul>
      </AnimatePresence>
      <motion.p variants={item} className="mt-4 px-2 text-center text-sm font-semibold leading-relaxed text-ink-soft/80">
        Cada modo só abre quando há cartas suficientes para ele. O Ideal prepara a sessão completa.
      </motion.p>
    </motion.div>
  );
}
