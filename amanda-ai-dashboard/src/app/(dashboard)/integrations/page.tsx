"use client";

import { Header } from "@/components/layout/Header";
import { WhatsAppCard } from "@/components/integrations/WhatsAppCard";
import { SupabaseCard } from "@/components/integrations/SupabaseCard";
import { PostgreSQLCard } from "@/components/integrations/PostgreSQLCard";
import { RedisCard } from "@/components/integrations/RedisCard";
import { Plug, CheckCircle2, XCircle } from "lucide-react";

export default function IntegrationsPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Integrações"
        subtitle="Conecte e gerencie todas as suas integrações em um só lugar"
      />
      <div className="flex-1 p-6 space-y-8">
        {/* Status bar */}
        <div className="card p-4 flex items-center gap-6 border-[#ECECEC]">
          <div className="flex items-center gap-2">
            <Plug className="w-4 h-4 text-[#D4729E]" />
            <span className="text-sm font-semibold text-[#111111]">Status das Integrações</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
            <span className="text-xs text-[#111111]">3 conectadas</span>
          </div>
          <div className="flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5 text-[#1A1A1A]" />
            <span className="text-xs text-[#1A1A1A]">3 desconectadas</span>
          </div>
          <div className="ml-auto flex items-center gap-2 text-xs text-[#1A1A1A]">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse shadow-[0_0_6px_rgba(74,222,128,0.6)]" />
            Sistema operacional
          </div>
        </div>

        {/* WhatsApp */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs font-semibold text-[#1A1A1A] uppercase tracking-widest">WhatsApp & Mensageria</span>
            <div className="h-px flex-1 bg-[#ECECEC]" />
          </div>
          <WhatsAppCard />
        </section>

        {/* Infrastructure */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs font-semibold text-[#1A1A1A] uppercase tracking-widest">Infraestrutura & Banco de Dados</span>
            <div className="h-px flex-1 bg-[#ECECEC]" />
          </div>
          <div className="grid grid-cols-3 gap-6">
            <SupabaseCard />
            <PostgreSQLCard />
            <RedisCard />
          </div>
        </section>

      </div>
    </div>
  );
}
