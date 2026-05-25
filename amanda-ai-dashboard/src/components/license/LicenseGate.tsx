"use client";

import { useLicense } from "@/contexts/LicenseContext";
import { LockScreen } from "./LockScreen";

export function LicenseGate({ children }: { children: React.ReactNode }) {
  const { license, loaded } = useLicense();

  if (!loaded) return null;
  if (!license) return <LockScreen />;

  return <>{children}</>;
}
