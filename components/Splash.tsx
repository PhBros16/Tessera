"use client";

import { motion } from "framer-motion";
import { TesseraMark } from "./TesseraMark";

/** Tela de carregamento enquanto o app confere a sessão salva. */
export function Splash() {
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ivory" initial={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <TesseraMark size={96} animated />
    </motion.div>
  );
}
