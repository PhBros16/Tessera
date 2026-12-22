"use client";

import { MotionConfig } from "framer-motion";
import { AuthProvider } from "@/lib/auth";

export function Providers({ children }: { children: React.ReactNode }) {
  // reducedMotion="user": respeita "Reduzir movimento" do sistema.
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>{children}</AuthProvider>
    </MotionConfig>
  );
}
