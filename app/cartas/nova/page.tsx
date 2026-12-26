"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useDb } from "@/components/DbProvider";
import { CheckIcon, CloseIcon } from "@/components/Icons";
import { enqueue, uuid } from "@/lib/db";
import type { Card, Deck, Language, Register } from "@/lib/types";

const REGISTERS: { id: Register; label: string }[] = [
  { id: "formal", label: "Formal" }, { id: "neutro", label: "Neutro" }, { id: "informal", label: "Informal" }, { id: "giria", label: "Gíria" },
];
const field = "w-full rounded-2xl bg-paper px-4 text-base font-semibold text-ink ring-1 ring-line outline-none transition placeholder:font-medium placeholder:text-ink-soft/50 focus:ring-2 focus:ring-cobalt";

export default function NovaCarta() {
  const router = useRouter();
  const { db, userId, sync } = useDb();
  const [language, setLanguage] = useState<Language>("en");
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [fn, setFn] = useState("");
  const [register, setRegister] = useState<Register | null>(null);
  const [tone, setTone] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(0);
  const [busy, setBusy] = useState(false);

  async function save(another: boolean) {
    if (busy) return;
    if (!front.trim() || !back.trim()) return setError("Preencha a frase e o significado.");
    setBusy(true); setError(null);
    const now = Date.now();
    await db.transaction("rw", [db.decks, db.cards, db.outbox], async () => {
      let deck: Deck | undefined = (await db.decks.where("language").equals(language).toArray()).find((d) => d.ownerId === userId);
      if (!deck) {
        deck = { id: uuid(), ownerId: userId, language, title: "Minhas cartas", description: "Cartas criadas por você.", track: "Meu", level: null, position: 999, archived: false, updatedAt: now };
        await db.decks.put(deck);
        await enqueue(db, "deck", deck.id);
      }
      const position = (await db.cards.where("deckId").equals(deck.id).count()) + 1;
      const card: Card = {
        id: uuid(), ownerId: userId, deckId: deck.id, language, front: front.trim(), back: back.trim(),
        function: fn.trim() || null, register, tone: tone.trim() || null, caution: null, notes: notes.trim() || null,
        tags: [], position, archived: false, updatedAt: now,
      };
      await db.cards.put(card);
      await enqueue(db, "card", card.id);
    });
    sync();
    setSaved((n) => n + 1);
    if (another) { setFront(""); setBack(""); setFn(""); setRegister(null); setTone(""); setNotes(""); setBusy(false); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else router.replace("/inicio");
  }

  return (
    <main className="relative mx-auto min-h-dvh w-full max-w-md px-5 pb-10">
      <header className="safe-top flex items-center justify-between">
        <h1 className="text-[1.9rem] font-semibold">Nova carta</h1>
        <motion.button whileTap={{ scale: 0.88 }} onClick={() => router.back()} aria-label="Fechar" className="grid h-11 w-11 place-items-center rounded-full bg-paper shadow-soft ring-1 ring-line"><CloseIcon size={20} /></motion.button>
      </header>

      <div className="mt-5 grid grid-cols-2 rounded-full bg-ink/[0.06] p-1.5">
        {(["en", "it"] as Language[]).map((l) => (
          <button key={l} type="button" onClick={() => setLanguage(l)} className="relative z-10 h-11 rounded-full text-[15px] font-extrabold">
            {language === l && <motion.span layoutId="nl" className="absolute inset-0 -z-10 rounded-full bg-paper shadow-soft" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
            <span className={language === l ? "text-ink" : "text-ink-soft"}>{l === "en" ? "Inglês" : "Italiano"}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-4">
        <label className="block"><span className="mb-1.5 block text-sm font-extrabold text-ink-soft">Frase em {language === "en" ? "inglês" : "italiano"}</span>
          <input className={`${field} h-14`} value={front} onChange={(e) => setFront(e.target.value)} placeholder={language === "en" ? "I'll keep that in mind" : "Ci vediamo dopo"} autoCapitalize="sentences" /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-extrabold text-ink-soft">Significado em português</span>
          <input className={`${field} h-14`} value={back} onChange={(e) => setBack(e.target.value)} placeholder="Vou ter isso em mente." /></label>

        <div>
          <span className="mb-2 block text-sm font-extrabold text-ink-soft">Registro</span>
          <div className="flex flex-wrap gap-2">
            {REGISTERS.map((r) => (
              <motion.button key={r.id} type="button" whileTap={{ scale: 0.93 }} onClick={() => setRegister(register === r.id ? null : r.id)}
                className={`flex h-11 items-center gap-1.5 rounded-full px-4 text-[15px] font-extrabold ring-1 transition-colors ${register === r.id ? "bg-ink text-ivory ring-ink" : "bg-paper text-ink-soft ring-line"}`}>
                {register === r.id && <CheckIcon size={16} />}{r.label}
              </motion.button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="mb-1.5 block text-sm font-extrabold text-ink-soft">Função</span><input className={`${field} h-14`} value={fn} onChange={(e) => setFn(e.target.value)} placeholder="recusar, pedir…" /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-extrabold text-ink-soft">Tom</span><input className={`${field} h-14`} value={tone} onChange={(e) => setTone(e.target.value)} placeholder="educado, seco…" /></label>
        </div>
        <label className="block"><span className="mb-1.5 block text-sm font-extrabold text-ink-soft">Observação (opcional)</span>
          <textarea className={`${field} min-h-24 py-3`} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Quando usar, exemplo, cuidado…" /></label>

        <AnimatePresence>
          {error && <motion.p role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden rounded-2xl bg-tomato/10 px-4 py-3 text-[15px] font-bold text-tomato">{error}</motion.p>}
          {saved > 0 && !error && <motion.p key={saved} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2 rounded-2xl bg-cobalt/10 px-4 py-3 text-[15px] font-extrabold text-cobalt"><CheckIcon size={18} /> Carta salva no aparelho</motion.p>}
        </AnimatePresence>

        <div className="mt-1 flex flex-col gap-3">
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => save(false)} disabled={busy} className="h-14 rounded-full bg-cobalt text-lg font-extrabold text-white shadow-pop disabled:opacity-70">Salvar</motion.button>
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => save(true)} disabled={busy} className="h-14 rounded-full bg-paper text-lg font-extrabold text-ink ring-1 ring-line disabled:opacity-70">Salvar e adicionar outra</motion.button>
        </div>
      </div>
    </main>
  );
}
