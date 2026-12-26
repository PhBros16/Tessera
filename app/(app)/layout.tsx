"use client";

import { AuthedShell } from "@/components/AuthedShell";
import { TabBar } from "@/components/TabBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthedShell>
      <div className="relative min-h-dvh">
        <div className="mx-auto w-full max-w-2xl px-5 pb-32">{children}</div>
        <TabBar />
      </div>
    </AuthedShell>
  );
}
