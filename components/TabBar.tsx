"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BookIcon, ChartIcon, ChatIcon, HomeIcon } from "./Icons";

const TABS = [
  { href: "/inicio", label: "Início", Icon: HomeIcon },
  { href: "/repertorio", label: "Repertório", Icon: ChatIcon },
  { href: "/palavras", label: "Palavras", Icon: BookIcon },
  { href: "/progresso", label: "Progresso", Icon: ChartIcon },
];

export function TabBar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navegação principal" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(env(safe-area-inset-bottom),14px)]">
      <ul className="pointer-events-auto flex items-center gap-1 rounded-full bg-paper/85 p-1.5 shadow-soft ring-1 ring-line backdrop-blur-xl">
        {TABS.map(({ href, label, Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} aria-label={label}
                className={`relative flex h-12 items-center gap-2 rounded-full px-4 text-[15px] font-extrabold transition-colors ${active ? "text-ivory" : "text-ink-soft hover:text-ink"}`}>
                {active && <motion.span layoutId="tab-pill" className="absolute inset-0 -z-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <Icon size={22} className="relative z-10" />
                <AnimatePresence initial={false}>
                  {active && (
                    <motion.span key="l" className="relative z-10 overflow-hidden whitespace-nowrap"
                      initial={{ width: 0, opacity: 0 }} animate={{ width: "auto", opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
