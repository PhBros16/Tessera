"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { TesseraDB, DEFAULT_SETTINGS, getSettings, type Settings } from "@/lib/db";
import { syncNow, type SyncStatus } from "@/lib/sync";
import { Splash } from "./Splash";

interface Ctx { db: TesseraDB; userId: string; settings: Settings; status: SyncStatus; lastSync: number | null; sync: () => Promise<void> }
const DbContext = createContext<Ctx | null>(null);

export function useDb(): Ctx {
  const c = useContext(DbContext);
  if (!c) throw new Error("useDb fora do DbProvider");
  return c;
}

export function DbProvider({ userId, children }: { userId: string; children: React.ReactNode }) {
  const [db, setDb] = useState<TesseraDB | null>(null);
  const [failed, setFailed] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<SyncStatus>("idle");
  const [lastSync, setLastSync] = useState<number | null>(null);
  const dbRef = useRef<TesseraDB | null>(null);

  const sync = useCallback(async () => {
    const d = dbRef.current;
    if (!d) return;
    setStatus("syncing");
    const result = await syncNow(d, userId);
    setStatus(result);
    if (result === "idle") { setLastSync(Date.now()); setSettings(await getSettings(d)); }
  }, [userId]);

  useEffect(() => {
    let alive = true;
    const d = new TesseraDB(userId);
    d.open()
      .then(async () => {
        if (!alive) return;
        dbRef.current = d;
        setSettings(await getSettings(d));
        setDb(d);
        sync();
      })
      .catch((e) => { console.error("não foi possível abrir o banco local", e); if (alive) setFailed(true); });
    return () => { alive = false; dbRef.current = null; d.close(); };
  }, [userId, sync]);

  // sincroniza ao voltar para o app, ao reconectar e de tempos em tempos
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") sync(); };
    window.addEventListener("online", sync);
    document.addEventListener("visibilitychange", onVisible);
    const t = setInterval(sync, 120_000);
    return () => { window.removeEventListener("online", sync); document.removeEventListener("visibilitychange", onVisible); clearInterval(t); };
  }, [sync]);

  if (failed) {
    return (
      <main className="grid min-h-dvh place-items-center px-8 text-center">
        <div>
          <h1 className="text-2xl font-semibold">Não consegui abrir o armazenamento do aparelho</h1>
          <p className="mt-3 text-ink-soft">No Safari, evite a navegação privada e confira se o armazenamento do site não está bloqueado. Depois recarregue a página.</p>
        </div>
      </main>
    );
  }
  if (!db) return <Splash />;
  return <DbContext.Provider value={{ db, userId, settings, status, lastSync, sync }}>{children}</DbContext.Provider>;
}
