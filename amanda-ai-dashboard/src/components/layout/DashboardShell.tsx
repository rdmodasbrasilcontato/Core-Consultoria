"use client";

import { LicenseProvider } from "@/contexts/LicenseContext";
import { LicenseGate } from "@/components/license/LicenseGate";
import { Sidebar } from "./Sidebar";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <LicenseProvider>
      <LicenseGate>
        <div className="flex h-screen bg-[#F8F8F7] overflow-hidden">
          <Sidebar />
          <main className="flex-1 overflow-y-auto min-w-0">
            {children}
          </main>
        </div>
      </LicenseGate>
    </LicenseProvider>
  );
}
