"use client";

import { createContext, useContext, useState, useEffect } from "react";

const STORAGE_KEY = "amanda_license";

export interface License {
  key: string;
  plan: "basic" | "pro";
  expiresAt: string;
}

interface LicenseContextValue {
  license: License | null;
  loaded: boolean;
  activate: (key: string) => Promise<boolean>;
  deactivate: () => void;
}

const LicenseContext = createContext<LicenseContextValue | null>(null);

export function LicenseProvider({ children }: { children: React.ReactNode }) {
  const [license, setLicense] = useState<License | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setLicense(JSON.parse(stored));
    } catch {}
    setLoaded(true);
  }, []);

  const activate = async (key: string): Promise<boolean> => {
    // TODO: substituir por POST /api/license/activate
    await new Promise((r) => setTimeout(r, 1500));

    let plan: "basic" | "pro" | null = null;
    if (key.toUpperCase().startsWith("PRO-") && key.length >= 12) {
      plan = "pro";
    } else if (key.length >= 16) {
      plan = "basic";
    }

    if (!plan) return false;

    const newLicense: License = { key, plan, expiresAt: "12/2026" };
    setLicense(newLicense);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newLicense));
    return true;
  };

  const deactivate = () => {
    setLicense(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <LicenseContext.Provider value={{ license, loaded, activate, deactivate }}>
      {children}
    </LicenseContext.Provider>
  );
}

export function useLicense() {
  const ctx = useContext(LicenseContext);
  if (!ctx) throw new Error("useLicense deve ser usado dentro de LicenseProvider");
  return ctx;
}
