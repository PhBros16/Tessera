"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { friendlyAuthError, useAuth } from "@/lib/auth";
import { TesseraMark } from "@/components/TesseraMark";
import { Splash } from "@/components/Splash";
import { AlertIcon, EyeIcon, EyeOffIcon, MailIcon } from "@/components/Icons";

type Mode = "entrar" | "criar";
const ease = [0.22, 1, 0.36, 1] as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Spinner() {
  return <motion.span aria-hidden className="block h-5 w-5 rounded-full border-[3px] border-white/40 border-t-white" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }} />;
}

function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { session, loading } = useAuth();
  const [mode, setMode] = useState<Mode>(params.get("modo") === "criar" ? "criar" : "entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && session) router.replace("/inicio");
  }, [loading, session, router]);

  if (loading || session) return <Splash />;

  const switchMode = (m: Mode) => { setMode(m); setError(null); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const mail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(mail)) return setError("Digite um e-mail válido.");
    if (mode === "criar" && password.length < 8) return setError("A senha precisa ter pelo menos 8 caracteres.");
    if (!password) return setError("Digite sua senha.");
    setBusy(true); setError(null);
    try {
      if (mode === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email: mail, password });
        if (error) throw error;
        router.replace("/inicio");
      } else {
        const { data, error } = await supabase.auth.signUp({ email: mail, password });
        if (error) throw error;
        if (data.session) router.replace("/inicio");
        else setSentTo(mail);
      }
    } catch (err) {
      setError(friendlyAuthError(err instanceof Error ? err.message : String(err)));
      setBusy(false);
    }
  }

  const field = "h-14 w-full rounded-2xl bg-paper px-4 text-base font-semibold text-ink ring-1 ring-line outline-none transition placeholder:font-medium placeholder:text-ink-soft/50 focus:ring-2 focus:ring-cobalt";

  return (
    <main className="grain relative isolate flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden className="absolute -right-24 -top-20 -z-10 h-72 w-72 rounded-full bg-cobalt/20 blur-3xl" />
      <div aria-hidden className="absolute -bottom-24 -left-24 -z-10 h-72 w-72 rounded-full bg-saffron/25 blur-3xl" />

      <div className="safe-top mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-6">
        <Link href="/" aria-label="Voltar" className="mt-1 w-fit rounded-2xl p-1 transition-transform active:scale-90"><TesseraMark size={44} animated={false} /></Link>

        <AnimatePresence mode="wait">
          {sentTo ? (
            <motion.div key="sent" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }} className="my-auto text-center">
              <motion.div initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12 }}
                className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-3xl bg-saffron text-ink shadow-soft"><MailIcon size={36} /></motion.div>
              <h1 className="text-3xl font-semibold">Confirme seu e-mail</h1>
              <p className="mx-auto mt-3 max-w-xs leading-relaxed text-ink-soft">Enviamos um link para <b className="text-ink">{sentTo}</b>. Abra, confirme e volte aqui para entrar.</p>
              <button type="button" onClick={() => { setSentTo(null); setMode("entrar"); setPassword(""); setBusy(false); }}
                className="mt-8 h-14 w-full rounded-full bg-cobalt text-lg font-extrabold text-white shadow-pop transition-transform active:scale-[0.97]">Ir para o login</button>
            </motion.div>
          ) : (
            <motion.div key="form" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease }} className="mt-10">
              <div className="relative mb-7 grid grid-cols-2 rounded-full bg-ink/[0.06] p-1.5">
                {(["entrar", "criar"] as Mode[]).map((m) => (
                  <button key={m} type="button" onClick={() => switchMode(m)} className="relative z-10 h-11 rounded-full text-[15px] font-extrabold">
                    {mode === m && <motion.span layoutId="seg" className="absolute inset-0 -z-10 rounded-full bg-paper shadow-soft" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                    <span className={mode === m ? "text-ink" : "text-ink-soft"}>{m === "entrar" ? "Entrar" : "Criar conta"}</span>
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={mode} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.25 }}>
                  <h1 className="text-[2rem] font-semibold leading-tight">{mode === "entrar" ? "Bem-vindo de volta" : "Crie sua conta"}</h1>
                  <p className="mt-2 text-ink-soft">{mode === "entrar" ? "Entre uma vez e o Tessera abre direto nas próximas." : "Leva 10 segundos. Seu progresso fica salvo e sincronizado."}</p>
                </motion.div>
              </AnimatePresence>

              <form onSubmit={submit} noValidate className="mt-7 flex flex-col gap-3.5">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-extrabold text-ink-soft">E-mail</span>
                  <input className={field} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-extrabold text-ink-soft">Senha</span>
                  <span className="relative block">
                    <input className={`${field} pr-14`} type={show ? "text" : "password"} autoComplete={mode === "entrar" ? "current-password" : "new-password"} placeholder={mode === "criar" ? "Pelo menos 8 caracteres" : "Sua senha"} value={password} onChange={(e) => setPassword(e.target.value)} />
                    <button type="button" aria-label={show ? "Esconder senha" : "Mostrar senha"} onClick={() => setShow((s) => !s)}
                      className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-xl text-ink-soft transition-colors hover:text-ink">
                      {show ? <EyeOffIcon size={22} /> : <EyeIcon size={22} />}
                    </button>
                  </span>
                </label>

                <AnimatePresence>
                  {error && (
                    <motion.div role="alert" initial={{ opacity: 0, height: 0, y: -6 }} animate={{ opacity: 1, height: "auto", y: 0 }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                      <div className="flex items-start gap-2.5 rounded-2xl bg-tomato/10 px-4 py-3 text-[15px] font-bold text-tomato">
                        <AlertIcon size={20} className="mt-0.5 shrink-0" /><span>{error}</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button type="submit" disabled={busy} whileTap={{ scale: 0.97 }} whileHover={{ y: -2 }}
                  className="mt-2 flex h-14 items-center justify-center rounded-full bg-cobalt text-lg font-extrabold text-white shadow-pop disabled:opacity-80">
                  {busy ? <Spinner /> : mode === "entrar" ? "Entrar" : "Criar conta"}
                </motion.button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}

export default function EntrarPage() {
  return <Suspense fallback={<Splash />}><AuthForm /></Suspense>;
}
