"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { useAuth } from "@/lib/auth";
import { TesseraMark } from "@/components/TesseraMark";
import { Splash } from "@/components/Splash";
import { ArrowIcon } from "@/components/Icons";

const ease = [0.22, 1, 0.36, 1] as const;
const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.9 } } };
const rise: Variants = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } } };

const PHRASES = [
  { text: "How come?", bar: "bg-cobalt", cls: "left-[4%] top-[6%] -rotate-[9deg]", delay: 0 },
  { text: "Che bello!", bar: "bg-tomato", cls: "right-[3%] top-[2%] rotate-[8deg]", delay: 0.6 },
  { text: "It’s up to you", bar: "bg-saffron", cls: "-left-[2%] top-[66%] rotate-[6deg]", delay: 1.1 },
  { text: "Per favore", bar: "bg-cobalt", cls: "-right-[2%] top-[72%] -rotate-[7deg]", delay: 0.3 },
];

function PhraseCard({ text, bar, cls, delay }: (typeof PHRASES)[number]) {
  return (
    <motion.div
      aria-hidden
      className={`absolute ${cls} pointer-events-none`}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.5 + delay * 0.5, type: "spring", stiffness: 160, damping: 14 }}
    >
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 4.5 + delay, repeat: Infinity, ease: "easeInOut", delay }}
        className="overflow-hidden rounded-2xl bg-paper shadow-soft ring-1 ring-line"
      >
        <div className={`h-1.5 ${bar}`} />
        <p className="font-display px-4 py-3 text-[15px] font-semibold text-ink">{text}</p>
      </motion.div>
    </motion.div>
  );
}

export default function Welcome() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [replay, setReplay] = useState(0);

  useEffect(() => {
    if (!loading && session) router.replace("/inicio");
  }, [loading, session, router]);

  if (loading || session) return <Splash />;

  return (
    <main className="grain relative isolate flex min-h-dvh flex-col overflow-hidden">
      {/* manchas de cor ao fundo */}
      <motion.div aria-hidden className="absolute -left-24 -top-24 -z-10 h-80 w-80 rounded-full bg-cobalt/25 blur-3xl"
        animate={{ x: [0, 30, 0], y: [0, 20, 0] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div aria-hidden className="absolute -right-28 top-1/4 -z-10 h-72 w-72 rounded-full bg-saffron/30 blur-3xl"
        animate={{ x: [0, -24, 0], y: [0, 28, 0] }} transition={{ duration: 17, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div aria-hidden className="absolute -bottom-24 left-1/4 -z-10 h-72 w-72 rounded-full bg-tomato/20 blur-3xl"
        animate={{ x: [0, 20, 0], y: [0, -22, 0] }} transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }} />

      <div className="safe-top mx-auto flex w-full max-w-md flex-1 flex-col px-6">
        {/* marca + cartas flutuando */}
        <div className="relative mt-4 flex min-h-[42dvh] flex-1 items-center justify-center">
          {PHRASES.map((p) => <PhraseCard key={p.text} {...p} />)}
          <button type="button" aria-label="Repetir animação da marca" onClick={() => setReplay((n) => n + 1)}
            className="relative rounded-[2rem] transition-transform active:scale-95">
            <TesseraMark key={replay} size={168} animated className="drop-shadow-[0_24px_30px_rgba(16,26,51,0.28)]" />
          </button>
        </div>

        {/* texto + ações */}
        <motion.div variants={container} initial="hidden" animate="show" className="pb-2 text-center">
          <motion.p variants={rise} className="mb-3 text-sm font-extrabold uppercase tracking-[0.18em] text-cobalt">Tessera</motion.p>
          <motion.h1 variants={rise} className="text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-balance">
            Cada frase, no{" "}
            <span className="relative inline-block">
              <motion.span aria-hidden className="absolute inset-x-[-4px] bottom-[2px] -z-10 h-[0.42em] origin-left rounded-full bg-saffron/70"
                initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.7, duration: 0.7, ease }} />
              momento
            </span>{" "}
            certo.
          </motion.h1>
          <motion.p variants={rise} className="mx-auto mt-4 max-w-[22rem] text-[1.05rem] leading-relaxed text-ink-soft">
            Inglês e italiano, uma peça de cada vez. Repetição espaçada, áudio e repertório para você falar com naturalidade.
          </motion.p>

          <motion.div variants={rise} className="mt-8 flex flex-col gap-3">
            <Link href="/entrar?modo=criar" className="group">
              <motion.span whileTap={{ scale: 0.97 }} whileHover={{ y: -2 }}
                className="flex h-14 items-center justify-center gap-2 rounded-full bg-cobalt text-lg font-extrabold text-white shadow-pop">
                Começar
                <ArrowIcon size={20} className="transition-transform group-hover:translate-x-1" />
              </motion.span>
            </Link>
            <Link href="/entrar">
              <motion.span whileTap={{ scale: 0.97 }}
                className="flex h-14 items-center justify-center rounded-full bg-paper/80 text-lg font-extrabold text-ink ring-1 ring-line backdrop-blur">
                Já tenho conta
              </motion.span>
            </Link>
          </motion.div>
          <motion.p variants={rise} className="safe-bottom pt-5 text-sm font-semibold text-ink-soft/80">
            Inglês · Italiano · Funciona offline
          </motion.p>
        </motion.div>
      </div>
    </main>
  );
}
