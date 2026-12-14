"use client";

import { useAuthBootstrap } from "@/hooks/auth/useAuthBootstrap";

export function AuthBootstrap({ hasSession }: { hasSession: boolean }) {
  useAuthBootstrap(hasSession);
  return null;
}
