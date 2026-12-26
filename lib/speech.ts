import type { Language } from "./types";

const LANG: Record<Language, string> = { en: "en-US", it: "it-IT" };

function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
  const exact = voices.filter((v) => v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase());
  const pool = exact.length ? exact : voices;
  return pool.find((v) => /premium|enhanced|natural|neural/i.test(v.name)) ?? pool.find((v) => !v.localService === false) ?? pool[0];
}

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Fala o texto com a voz do aparelho (funciona offline). */
export function speak(text: string, language: Language) {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANG[language];
  u.rate = 0.92;
  const voice = pickVoice(u.lang);
  if (voice) u.voice = voice;
  synth.cancel();
  synth.speak(u);
}
