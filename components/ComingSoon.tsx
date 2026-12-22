"use client";

import { motion } from "framer-motion";
import { AccountMenu } from "./AccountMenu";
import { BookIcon, ChartIcon, ChatIcon } from "./Icons";

const ICONS = { chat: ChatIcon, book: BookIcon, chart: ChartIcon } as const;

type Props = { title: string; blurb: string; icon: keyof typeof ICONS; accent: string };

export function ComingSoon({ title, blurb, icon, accent }: Props) {
  const Icon = ICONS[icon];
  return (
    <>
      <header className="safe-top flex items-center justify-between pb-2">
        <h1 className="text-[2rem] font-semibold">{title}</h1>
        <AccountMenu />
      </header>
      <div className="mt-16 flex flex-col items-center text-center">
        <motion.div animate={{ y: [0, -10, 0], rotate: [-3, 3, -3] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className={`grid h-28 w-28 place-items-center rounded-[2rem] text-white shadow-soft ${accent}`}>
          <Icon size={52} />
        </motion.div>
        <h2 className="mt-8 text-2xl font-semibold">Chega nas próximas etapas</h2>
        <p className="mt-3 max-w-xs leading-relaxed text-ink-soft">{blurb}</p>
      </div>
    </>
  );
}
