"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { DbProvider } from "./DbProvider";
import { Splash } from "./Splash";

/** Exige login e abre o banco local do usuário. */
export function AuthedShell({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && !session) router.replace("/"); }, [loading, session, router]);
  if (loading || !session) return <Splash />;
  return <DbProvider userId={session.user.id}>{children}</DbProvider>;
}
