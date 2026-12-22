"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Splash } from "@/components/Splash";
import { TabBar } from "@/components/TabBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !session) router.replace("/");
  }, [loading, session, router]);

  if (loading || !session) return <Splash />;

  return (
    <div className="relative min-h-dvh">
      <div className="mx-auto w-full max-w-2xl px-5 pb-32">{children}</div>
      <TabBar />
    </div>
  );
}
