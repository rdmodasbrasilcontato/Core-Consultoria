"use client";

import { Header } from "@/components/layout/Header";
import { cn } from "@/lib/utils";
import { useState, useEffect, useCallback } from "react";
import { Search, Filter, Eye, ChevronUp, ChevronDown, Loader2, Bot, BotOff, Users, TrendingUp, Flame, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";

interface Cliente {
  id: string;
  nome: string;
  nome_preferido?: string;
  telefone: string;
  email?: string;
  cidade?: string;
  estado?: string;
  nivel_engajamento?: string;
  temperatura_lead: number;
  etapa_funil?: string;
  status?: string;
  ia_ativa?: boolean;
  opt_out?: boolean;
  ultima_interacao?: string;
  ticket_medio?: number;
  valor_total_gasto?: number;
  total_pedidos?: number;
}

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

function formatCurrency(v?: number) {
  if (!v) return "R$ 0,00";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
}

function timeAgo(dt?: string) {
  if (!dt) return "—";
  const d = Math.floor((Date.now() - new Date(dt).getTime()) / 1000);
  if (d < 60) return "agora";
  if (d < 3600) return `${Math.floor(d / 60)}min`;
  if (d < 86400) return `${Math.floor(d / 3600)}h`;
  return `${Math.floor(d / 86400)}d`;
}

function ClientRow({ client, onToggleIA }: { client: Cliente; onToggleIA: (id: string, val: boolean) => void }) {
  const router = useRouter();
  const [toggling, setToggling] = useState(false);
  const tempColor = getTempColor(client.temperatura_lead);

  const handleToggle = async () => {
    setToggling(true);
    await onToggleIA(client.id, !(client.ia_ativa ?? true));
    setToggling(false);
  };

  return (
    <tr className="border-b border-[#ECECEC] hover:bg-[#F8F8F7] transition-colors group">
      <td className="py-3 px-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0"
            style={{ background: `${tempColor}20`, border: `1px solid ${tempColor}30`, color: tempColor }}>
            {(client.nome_preferido || client.nome).split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111111]">{client.nome_preferido || client.nome}</p>
            <p className="text-xs text-[#1A1A1A]">{client.telefone}</p>
          </div>
        </div>
      </td>
      <td className="py-3 px-4">
        <span className="text-xs text-[#111111]">{client.cidade ?? "—"}{client.estado ? `, ${client.estado}` : ""}</span>
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: tempColor }} />
          <span className="text-sm font-bold" style={{ color: tempColor }}>{client.temperatura_lead}</span>
        </div>
      </td>
      <td className="py-3 px-4">
        <span className="text-xs font-semibold px-2 py-1 rounded-full border"
          style={{ color: tempColor, background: `${tempColor}15`, borderColor: `${tempColor}30` }}>
          {getTempLabel(client.temperatura_lead)}
        </span>
      </td>
      <td className="py-3 px-4">
        <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium",
          client.nivel_engajamento === "alto" ? "bg-green-500/10 text-green-600" :
          client.nivel_engajamento === "medio" ? "bg-yellow-500/10 text-yellow-600" :
          "bg-[#F3F3F2] text-[#555]"
        )}>
          {client.nivel_engajamento ?? "—"}
        </span>
      </td>
      <td className="py-3 px-4">
        <span className="text-sm text-[#333333]">{formatCurrency(client.ticket_medio)}</span>
      </td>
      <td className="py-3 px-4">
        <span className="text-xs text-[#1A1A1A]">{timeAgo(client.ultima_interacao)}</span>
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => router.push(`/crm?id=${client.id}`)}
            className="w-7 h-7 rounded-lg bg-[#F3F3F2] border border-[#D9D9D9] flex items-center justify-center hover:border-[#F0A0C8] transition-colors"
            title="Ver Perfil">
            <Eye className="w-3.5 h-3.5 text-[#111111]" />
          </button>
          <button onClick={handleToggle} disabled={toggling}
            className={cn("w-7 h-7 rounded-lg flex items-center justify-center border transition-colors",
              (client.ia_ativa ?? true)
                ? "bg-green-500/10 border-green-500/20 hover:bg-red-500/10 hover:border-red-500/20"
                : "bg-red-500/10 border-red-500/20 hover:bg-green-500/10 hover:border-green-500/20"
            )}
            title={(client.ia_ativa ?? true) ? "Desativar IA" : "Ativar IA"}>
            {toggling ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D4729E]" /> :
              (client.ia_ativa ?? true) ? <Bot className="w-3.5 h-3.5 text-green-600" /> : <BotOff className="w-3.5 h-3.5 text-red-400" />}
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [nivelFilter, setNivelFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const limit = 20;

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: String(limit), page: String(page) });
    if (search) params.set("search", search);
    if (nivelFilter) params.set("nivel_engajamento", nivelFilter);
    fetch(`/api/clientes?${params}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) { setError(d.error); return; }
        let data = d.data ?? [];
        data = [...data].sort((a: Cliente, b: Cliente) =>
          sortDir === "desc" ? b.temperatura_lead - a.temperatura_lead : a.temperatura_lead - b.temperatura_lead
        );
        setClients(data);
        setTotal(d.total ?? 0);
      })
      .catch(() => setError("Erro ao carregar clientes"))
      .finally(() => setLoading(false));
  }, [search, nivelFilter, page, sortDir]);

  useEffect(() => { load(); }, [load]);

  const handleToggleIA = async (id: string, val: boolean) => {
    await fetch(`/api/clientes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ia_ativa: val }),
    });
    setClients((prev) => prev.map((c) => c.id === id ? { ...c, ia_ativa: val } : c));
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Clientes" subtitle={`${total} clientes encontrados`} />
      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1A1A1A]" />
            <input className="input-dark w-full pl-9" placeholder="Buscar por nome ou telefone..."
              value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="input-dark text-sm" value={nivelFilter} onChange={(e) => { setNivelFilter(e.target.value); setPage(1); }}>
            <option value="">Todos os níveis</option>
            <option value="alto">Alto</option>
            <option value="medio">Médio</option>
            <option value="baixo">Baixo</option>
          </select>
          <button className="btn-secondary text-sm flex items-center gap-2" onClick={() => setSortDir(d => d === "desc" ? "asc" : "desc")}>
            <Filter className="w-4 h-4" />
            Temp. {sortDir === "desc" ? "↓" : "↑"}
          </button>
        </div>

        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Total", value: total, icon: <Users className="w-4 h-4 text-[#D4729E]" /> },
            { label: "Carregados", value: clients.length, icon: <TrendingUp className="w-4 h-4 text-green-500" /> },
            { label: "IA Ativa", value: clients.filter(c => c.ia_ativa !== false).length, icon: <Bot className="w-4 h-4 text-blue-400" /> },
            { label: "Quentes", value: clients.filter(c => c.temperatura_lead >= 76).length, icon: <Flame className="w-4 h-4 text-orange-400" /> },
          ].map((s) => (
            <div key={s.label} className="card p-4 flex items-center gap-3">
              {s.icon}
              <div>
                <p className="text-xl font-bold text-[#111111]">{s.value}</p>
                <p className="text-xs text-[#1A1A1A]">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {error && (
          <div className="card p-4 flex items-center gap-3 text-red-400 border-red-200">
            <AlertCircle className="w-5 h-5" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        <div className="card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="w-6 h-6 animate-spin text-[#D4729E]" />
            </div>
          ) : clients.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <Users className="w-8 h-8 text-[#1A1A1A] mb-3" />
              <p className="text-sm font-medium text-[#111111]">Nenhum cliente encontrado</p>
              <p className="text-xs text-[#1A1A1A] mt-1">Tente ajustar os filtros</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#ECECEC]">
                    {["Cliente", "Cidade", "Score", "Temperatura", "Engajamento", "Ticket Médio", "Última Interação", ""].map((h, i) => (
                      <th key={i} className="text-left py-3 px-4 text-[11px] font-semibold text-[#1A1A1A] uppercase tracking-wider whitespace-nowrap">
                        {h === "Score" ? (
                          <button onClick={() => setSortDir(d => d === "desc" ? "asc" : "desc")} className="flex items-center gap-1 hover:text-[#333]">
                            Score
                            <span className="flex flex-col">
                              <ChevronUp className={cn("w-2.5 h-2.5", sortDir === "asc" ? "text-[#D4729E]" : "text-[#999]")} />
                              <ChevronDown className={cn("w-2.5 h-2.5", sortDir === "desc" ? "text-[#D4729E]" : "text-[#999]")} />
                            </span>
                          </button>
                        ) : h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client) => (
                    <ClientRow key={client.id} client={client} onToggleIA={handleToggleIA} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#1A1A1A]">Página {page} de {totalPages} ({total} total)</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm px-3 disabled:opacity-40">
                ← Anterior
              </button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary text-sm px-3 disabled:opacity-40">
                Próxima →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
