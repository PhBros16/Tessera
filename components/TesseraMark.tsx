"use client";

import { motion } from "framer-motion";

const INK = "#101A33", IVORY = "#FBF6EA", COB = "#3D5AFE", SAF = "#F4B400", TOM = "#EE5A3C";

const TILES = [
  { d: "M132,96 H218 A32,32 0 0 1 250,128 V214 A32,32 0 0 1 218,246 H132 A32,32 0 0 1 100,214 V128 A32,32 0 0 1 132,96 Z", fill: COB, from: { x: -60, y: -60, rotate: -18 } },
  { d: "M294,96 H380 A32,32 0 0 1 412,128 V214 A32,32 0 0 1 380,246 H294 A32,32 0 0 1 262,214 V128 A32,32 0 0 1 294,96 Z", fill: SAF, from: { x: 60, y: -60, rotate: 18 } },
  { d: "M132,258 H218 A32,32 0 0 1 250,290 V376 A32,32 0 0 1 218,408 H170 L100,460 V290 A32,32 0 0 1 132,258 Z", fill: TOM, from: { x: -60, y: 60, rotate: 14 } },
  { d: "M294,258 H380 A32,32 0 0 1 412,290 V376 A32,32 0 0 1 380,408 H294 A32,32 0 0 1 262,376 V290 A32,32 0 0 1 294,258 Z", fill: IVORY, from: { x: 70, y: 70, rotate: -22 } },
];
const BARS = [
  { x: 310.6, y1: 320.9, y2: 345.1, dur: 1.1 },
  { x: 323.8, y1: 306.6, y2: 359.4, dur: 1.5 },
  { x: 337, y1: 294.5, y2: 371.5, dur: 1.3 },
  { x: 350.2, y1: 311, y2: 355, dur: 1.7 },
  { x: 363.4, y1: 322, y2: 344, dur: 1.2 },
];
const center = { transformBox: "fill-box", transformOrigin: "center" } as const;

type Props = { size?: number; animated?: boolean; background?: boolean; className?: string };

/** A marca do Tessera. `animated`: as peças entram em sequência e a onda respira. */
export function TesseraMark({ size = 160, animated = true, background = true, className }: Props) {
  const viewBox = background ? "0 0 512 512" : "84 60 344 400";
  return (
    <svg viewBox={viewBox} width={size} height={background ? size : size * (400 / 344)} className={className} role="img" aria-label="Tessera">
      {background && (
        <motion.rect
          width="512" height="512" rx="112" fill={INK}
          initial={animated ? { scale: 0.85, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 180, damping: 18 }}
          style={center}
        />
      )}
      <g transform="translate(0 -20)">
        {TILES.map((t, i) => (
          <motion.path
            key={i} d={t.d} fill={t.fill}
            stroke={!background && i === 3 ? INK : undefined} strokeWidth={!background && i === 3 ? 6 : undefined}
            initial={animated ? { opacity: 0, scale: 0.4, ...t.from } : false}
            animate={{ opacity: 1, scale: 1, x: 0, y: 0, rotate: 0 }}
            transition={{ type: "spring", stiffness: 210, damping: 14, delay: animated ? 0.18 + i * 0.11 : 0 }}
            style={center}
          />
        ))}
        <g stroke={COB} strokeWidth="12.1" strokeLinecap="round">
          {BARS.map((b, i) => (
            <motion.line
              key={i} x1={b.x} x2={b.x} y1={b.y1} y2={b.y2}
              initial={animated ? { scaleY: 0, opacity: 0 } : false}
              animate={animated ? { scaleY: [1, 0.45, 1], opacity: 1 } : { scaleY: 1, opacity: 1 }}
              transition={animated
                ? { scaleY: { duration: b.dur, repeat: Infinity, ease: "easeInOut", delay: 0.9 + i * 0.07 }, opacity: { delay: 0.8 + i * 0.06 } }
                : undefined}
              style={center}
            />
          ))}
        </g>
      </g>
    </svg>
  );
}
