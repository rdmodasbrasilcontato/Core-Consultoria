"use client";

import { Flame, TrendingUp, Loader2 } from "lucide-react";
import { useRealtime } from "@/contexts/RealtimeContext";

function getTempColor(t: number) {
  if (t >= 101) return "#E88AB5";
  if (t >= 76) return "#FF6B35";
  if (t >= 51) return "#FFB800";
  if (t >= 26) return "#A855F7";
  return "#4D9EFF";
}

function getTempLabel(t: number) {
  if (t >= 101) return "Ext. Quente";
  if (t >= 76) return "Quente";
  if (t >= 51) return "Morno";
  if (t >= 26) return "Interessado";
  return "Frio";
}

export function TopClients() {
  const { analytics, loadingAnalytics: loading } = useRealtime();
  const clients = analytics?.topClientes ?? [];

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-lg font-bold text-[#000000]">Clientes em Destaque</h3>
          <p className="text-sm text-[#333333] mt-0.5">Por temperatura de lead</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[#D4729E] font-medium">
          <Flame className="w-3.5 h-3.5" />Top {clients.length}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="w-5 h-5 animate-spin text-[#D4729E]" />
        </div>
      ) : clients.length === 0 ? (
        <p className="text-sm text-[#1A1A1A] text-center py-8">Nenhum cliente encontrado</p>
      ) : (
        <div className="space-y-3">
          {clients.slice(0, 5).map((client, i) => {
            const color = getTempColor(client.temperatura_lead);
            const initials = (client.nome_preferido || client.nome)
              .split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();
            return (
              <div key={client.id} className="flex items-center gap-4 p-3 rounded-xl bg-[#F8F8F7] border border-[#ECECEC] hover:border-[#D9D9D9] transition-all">
                <div className="text-sm font-extrabold text-[#000000] w-5 text-center flex-shrink-0">{i + 1}</div>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0"
                  style={{ background: `${color}20`, border: `1px solid ${color}40`, color }}>
                  {initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-base font-bold text-[#000000] truncate">{client.nome_preferido || client.nome}</p>
                  <p className="text-xs text-[#333333]">{client.total_pedidos ?? 0} pedidos</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-lg font-extrabold" style={{ color }}>{client.temperatura_lead}</p>
                  <p className="text-xs font-semibold text-[#222222]">{getTempLabel(client.temperatura_lead)}</p>
                </div>
                <div className="w-1.5 h-8 rounded-full flex-shrink-0" style={{ background: color }} />
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-[#ECECEC] flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-[#D4729E]" />
        <span className="text-sm text-[#333333]">Dados reais do Supabase</span>
        <a href="/clients" className="ml-auto text-xs text-[#D4729E] font-medium hover:text-[#E88AB5]">Ver todos →</a>
      </div>
    </div>
  );
}
