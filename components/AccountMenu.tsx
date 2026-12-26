"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useDb } from "./DbProvider";
import { LogoutIcon } from "./Icons";

export function AccountMenu() {
  const { session } = useAuth();
  const router = useRouter();
  const { status, sync } = useDb();
  const [open, setOpen] = useState(false);
  const email = session?.user.email ?? "";

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  return (
    <div className="relative">
      <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={() => setOpen((o) => !o)} aria-label="Conta" aria-expanded={open}
        className="grid h-11 w-11 place-items-center rounded-full bg-ink text-lg font-extrabold uppercase text-ivory shadow-soft">
        {email.charAt(0) || "·"}
      </motion.button>
      <AnimatePresence>
        {open && (
          <>
            <motion.button aria-label="Fechar" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: -8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: -8 }} transition={{ type: "spring", stiffness: 420, damping: 28 }}
              style={{ transformOrigin: "top right" }} className="absolute right-0 top-14 z-50 w-64 rounded-3xl bg-paper p-2 shadow-soft ring-1 ring-line">
              <p className="truncate px-3 pb-2 pt-2.5 text-sm font-bold text-ink-soft">{email}</p>
              <button type="button" onClick={sync} className="flex h-12 w-full items-center justify-between rounded-2xl px-3 text-[15px] font-extrabold text-ink transition-colors hover:bg-ink/[0.05]">
                <span>Sincronizar</span>
                <span className={`text-[13px] font-bold ${status === "error" ? "text-tomato" : "text-ink-soft"}`}>{status === "syncing" ? "Sincronizando…" : status === "offline" ? "Sem conexão" : status === "error" ? "Falhou, tentando de novo" : "Em dia"}</span>
              </button>
              <button type="button" onClick={signOut} className="flex h-12 w-full items-center gap-3 rounded-2xl px-3 text-[15px] font-extrabold text-tomato transition-colors hover:bg-tomato/10">
                <LogoutIcon size={20} /> Sair
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
