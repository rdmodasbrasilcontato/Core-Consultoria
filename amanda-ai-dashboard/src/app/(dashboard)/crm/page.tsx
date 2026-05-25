"use client";

import { Header } from "@/components/layout/Header";
import { cn } from "@/lib/utils";
import { MessageSquare, Phone, Star, TrendingUp, DollarSign, Clock, Search, Loader2, Bot, BotOff, AlertCircle, Lock, Unlock, PhoneCall } from "lucide-react";
import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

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
  bloqueado?: boolean;
  opt_out?: boolean;
  ultima_interacao?: string;
  ultima_compra?: string;
  total_pedidos?: number;
  valor_total_gasto?: number;
  ticket_medio?: number;
  emocao_recorrente?: string;
  categoria_favorita?: string;
  produtos_citados?: string[];
  objecoes?: string[];
  estilo_detectado?: string;
  tamanho_habitual?: string;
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

function CRMContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id");

  const [clients, setClients] = useState<Cliente[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [selected, setSelected] = useState<Cliente | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [calling, setCalling] = useState(false);

  useEffect(() => {
    fetch("/api/clientes?limit=100")
      .then((r) => r.json())
      .then((d) => {
        const list = d.data ?? [];
        setClients(list);
        if (initialId) {
          const found = list.find((c: Cliente) => c.id === initialId);
          if (found) setSelected(found);
        } else if (list.length > 0) {
          setSelected(list[0]);
        }
      })
      .finally(() => setListLoading(false));
  }, [initialId]);

  const loadDetail = useCallback((id: string) => {
    setDetailLoading(true);
    fetch(`/api/clientes/${id}`)
      .then((r) => r.json())
      .then((d) => setSelected(d))
      .finally(() => setDetailLoading(false));
  }, []);

  const handleSelect = (c: Cliente) => {
    router.push(`/crm?id=${c.id}`, { scroll: false });
    loadDetail(c.id);
  };

  const toggleField = async (field: "ia_ativa" | "bloqueado") => {
    if (!selected) return;
    setSaving(true);
    const newVal = !selected[field];
    const res = await fetch(`/api/clientes/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: newVal }),
    });
    if (res.ok) {
      setSelected((prev) => prev ? { ...prev, [field]: newVal } : prev);
      setClients((prev) => prev.map((c) => c.id === selected.id ? { ...c, [field]: newVal } : c));
    }
    setSaving(false);
  };

  const filtered = clients.filter((c) => {
    if (!search) return true;
    return (c.nome_preferido || c.nome).toLowerCase().includes(search.toLowerCase()) ||
      c.telefone.includes(search);
  });

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="CRM" subtitle="Perfil completo de clientes e histórico" />
      <div className="flex-1 p-6 overflow-hidden">
        <div className="grid grid-cols-3 gap-6 h-full">
          {/* Client list */}
          <div className="flex flex-col space-y-3 overflow-hidden">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-semibold text-[#111111]">Clientes</h3>
              <span className="text-xs text-[#1A1A1A]">{clients.length} total</span>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1A1A1A]" />
              <input className="input-dark w-full pl-9 text-sm" placeholder="Buscar..."
                value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="flex-1 overflow-y-auto space-y-2">
              {listLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-[#D4729E]" /></div>
              ) : filtered.map((client) => {
                const color = getTempColor(client.temperatura_lead);
                return (
                  <button key={client.id} onClick={() => handleSelect(client)}
                    className={cn("w-full card p-3 text-left transition-all hover:border-[#D9D9D9]",
                      selected?.id === client.id && "border-[#F0A0C8] bg-[#FFF5F8]"
                    )}>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0"
                        style={{ background: `${color}20`, border: `1px solid ${color}30`, color }}>
                        {(client.nome_preferido || client.nome).split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#111111] truncate">{client.nome_preferido || client.nome}</p>
                        <p className="text-xs text-[#1A1A1A] truncate">{client.telefone}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold" style={{ color }}>{client.temperatura_lead}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail panel */}
          <div className="col-span-2 space-y-5 overflow-y-auto">
            {detailLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-[#D4729E]" /></div>
            ) : !selected ? (
              <div className="card p-12 text-center">
                <AlertCircle className="w-8 h-8 text-[#1A1A1A] mx-auto mb-3" />
                <p className="text-sm text-[#111111]">Selecione um cliente</p>
              </div>
            ) : (
              <>
                {/* Header card */}
                <div className="card p-6">
                  <div className="flex items-start gap-5 mb-5">
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold flex-shrink-0"
                      style={{
                        background: `${getTempColor(selected.temperatura_lead)}20`,
                        border: `1px solid ${getTempColor(selected.temperatura_lead)}40`,
                        color: getTempColor(selected.temperatura_lead)
                      }}>
                      {(selected.nome_preferido || selected.nome).split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <h2 className="text-xl font-bold text-[#111111]">{selected.nome_preferido || selected.nome}</h2>
                          <p className="text-sm text-[#1A1A1A]">{selected.telefone}{selected.cidade ? ` · ${selected.cidade}, ${selected.estado}` : ""}</p>
                          {selected.email && <p className="text-xs text-[#1A1A1A]">{selected.email}</p>}
                        </div>
                        <span className="text-xs font-semibold px-3 py-1.5 rounded-full border"
                          style={{ color: getTempColor(selected.temperatura_lead), background: `${getTempColor(selected.temperatura_lead)}15`, borderColor: `${getTempColor(selected.temperatura_lead)}30` }}>
                          {getTempLabel(selected.temperatura_lead)} · {selected.temperatura_lead}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => toggleField("ia_ativa")} disabled={saving}
                      className={cn("flex items-center gap-2 text-sm flex-1 justify-center py-2 rounded-xl border transition-all",
                        (selected.ia_ativa ?? true) ? "bg-green-500/10 border-green-500/20 text-green-700" : "bg-red-500/10 border-red-500/20 text-red-600"
                      )}>
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> :
                        (selected.ia_ativa ?? true) ? <Bot className="w-4 h-4" /> : <BotOff className="w-4 h-4" />}
                      IA {(selected.ia_ativa ?? true) ? "Ativa" : "Pausada"}
                    </button>
                    <button onClick={() => toggleField("bloqueado")} disabled={saving}
                      className={cn("flex items-center gap-2 text-sm px-4 py-2 rounded-xl border transition-all",
                        selected.bloqueado ? "bg-red-500/10 border-red-500/20 text-red-600" : "btn-secondary"
                      )}>
                      {selected.bloqueado ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                      {selected.bloqueado ? "Bloqueado" : "Bloquear"}
                    </button>
                    <button
                      onClick={() => { setCalling(true); setTimeout(() => setCalling(false), 2500); }}
                      disabled={calling}
                      className={cn("flex items-center gap-2 text-sm px-4 py-2 rounded-xl border transition-all",
                        calling ? "bg-green-500/10 border-green-500/20 text-green-700" : "btn-secondary"
                      )}>
                      {calling ? <PhoneCall className="w-4 h-4 animate-pulse" /> : <Phone className="w-4 h-4" />}
                      {calling ? "Ligando..." : "Ligar"}
                    </button>
                    <button onClick={() => router.push(`/conversations?id=${selected.id}`)} className="btn-primary flex items-center gap-2 text-sm px-4">
                      <MessageSquare className="w-4 h-4" />Conversa
                    </button>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-4 gap-4">
                  {[
                    { label: "Lead Score", value: selected.temperatura_lead, icon: <Star className="w-4 h-4 text-yellow-400" />, color: getTempColor(selected.temperatura_lead) },
                    { label: "Total Pedidos", value: selected.total_pedidos ?? 0, icon: <TrendingUp className="w-4 h-4 text-green-400" />, color: "#00E5A0" },
                    { label: "Ticket Médio", value: formatCurrency(selected.ticket_medio), icon: <DollarSign className="w-4 h-4 text-[#D4729E]" />, color: "#E88AB5" },
                    { label: "Total Gasto", value: formatCurrency(selected.valor_total_gasto), icon: <DollarSign className="w-4 h-4 text-blue-400" />, color: "#4D9EFF" },
                  ].map((s) => (
                    <div key={s.label} className="card p-4">
                      <div className="flex items-center gap-2 mb-2">{s.icon}</div>
                      <p className="text-xl font-bold" style={{ color: s.color }}>{s.value}</p>
                      <p className="text-xs text-[#1A1A1A] mt-0.5">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* Profile details */}
                <div className="grid grid-cols-2 gap-5">
                  <div className="card p-5">
                    <h3 className="text-sm font-semibold text-[#111111] mb-4">Perfil</h3>
                    <div className="space-y-3">
                      {[
                        { label: "Etapa do Funil", value: selected.etapa_funil },
                        { label: "Nível de Engajamento", value: selected.nivel_engajamento },
                        { label: "Emoção Recorrente", value: selected.emocao_recorrente },
                        { label: "Categoria Favorita", value: selected.categoria_favorita },
                        { label: "Estilo Detectado", value: selected.estilo_detectado },
                        { label: "Tamanho Habitual", value: selected.tamanho_habitual },
                      ].map((item) => item.value && (
                        <div key={item.label} className="flex items-center justify-between">
                          <span className="text-xs text-[#1A1A1A]">{item.label}</span>
                          <span className="text-sm font-semibold text-[#111111] capitalize">{item.value}</span>
                        </div>
                      ))}
                      <div className="pt-2 border-t border-[#ECECEC] flex items-center justify-between">
                        <span className="text-xs text-[#1A1A1A]">Última interação</span>
                        <div className="flex items-center gap-1"><Clock className="w-3 h-3 text-[#1A1A1A]" /><span className="text-xs">{timeAgo(selected.ultima_interacao)}</span></div>
                      </div>
                    </div>
                  </div>

                  <div className="card p-5">
                    <h3 className="text-sm font-semibold text-[#111111] mb-4">Sinais de Interesse</h3>
                    <div className="space-y-3">
                      {(selected.produtos_citados ?? []).length > 0 && (
                        <div>
                          <p className="text-xs text-[#1A1A1A] mb-2">Produtos Citados</p>
                          <div className="flex flex-wrap gap-1">
                            {selected.produtos_citados!.map((p) => (
                              <span key={p} className="text-xs bg-[#FFE8F1] text-[#D4729E] border border-[#F7B6D2] px-2 py-0.5 rounded-full">{p}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {(selected.objecoes ?? []).length > 0 && (
                        <div>
                          <p className="text-xs text-[#1A1A1A] mb-2">Objeções</p>
                          <div className="flex flex-wrap gap-1">
                            {selected.objecoes!.map((o) => (
                              <span key={o} className="text-xs bg-yellow-500/10 text-yellow-600 border border-yellow-500/20 px-2 py-0.5 rounded-full">{o}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {(selected.produtos_citados ?? []).length === 0 && (selected.objecoes ?? []).length === 0 && (
                        <p className="text-xs text-[#1A1A1A] text-center py-4">Sem dados de interesse registrados</p>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CRMPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><div className="w-6 h-6 border-2 border-[#E88AB5] border-t-transparent rounded-full animate-spin" /></div>}>
      <CRMContent />
    </Suspense>
  );
}
