"use client";

import { Header } from "@/components/layout/Header";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Plus, Flame, Snowflake, TrendingUp, Users, Star, XCircle, Zap, Loader2 } from "lucide-react";

interface Cliente {
  id: string;
  nome: string;
  nome_preferido?: string;
  telefone: string;
  temperatura_lead: number;
  etapa_funil?: string;
  nivel_engajamento?: string;
  ticket_medio?: number;
  ultima_interacao?: string;
}

const COLUNAS = [
  { id: "topo", label: "Topo do Funil", icon: <Plus className="w-3.5 h-3.5" />, color: "#4D9EFF", desc: "Novos leads" },
  { id: "meio", label: "Meio do Funil", icon: <Zap className="w-3.5 h-3.5" />, color: "#A855F7", desc: "Em consideração" },
  { id: "fundo", label: "Fundo do Funil", icon: <TrendingUp className="w-3.5 h-3.5" />, color: "#FFB800", desc: "Pronto para comprar" },
  { id: "cliente", label: "Clientes", icon: <Users className="w-3.5 h-3.5" />, color: "#00E5A0", desc: "Já compraram" },
  { id: "recompra", label: "Recompra", icon: <Star className="w-3.5 h-3.5" />, color: "#E88AB5", desc: "Fidelizados" },
  { id: "inativo", label: "Inativos", icon: <XCircle className="w-3.5 h-3.5" />, color: "#888", desc: "Sem interação" },
];

function getTempColor(t: number) {
  if (t >= 101) return "#E88AB5";
  if (t >= 76) return "#FF6B35";
  if (t >= 51) return "#FFB800";
  if (t >= 26) return "#A855F7";
  return "#4D9EFF";
}

function timeAgo(dt?: string) {
  if (!dt) return "—";
  const d = Math.floor((Date.now() - new Date(dt).getTime()) / 1000);
  if (d < 60) return "agora";
  if (d < 3600) return `${Math.floor(d / 60)}min`;
  if (d < 86400) return `${Math.floor(d / 3600)}h`;
  return `${Math.floor(d / 86400)}d`;
}

function ClientCard({ client, onDragStart }: {
  client: Cliente;
  onDragStart: (e: React.DragEvent, id: string) => void;
}) {
  const color = getTempColor(client.temperatura_lead);
  const initials = (client.nome_preferido || client.nome).split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div draggable onDragStart={(e) => onDragStart(e, client.id)}
      className="bg-white border border-[#ECECEC] rounded-xl p-3 mb-2 cursor-grab hover:border-[#D9D9D9] hover:shadow-sm transition-all">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
          style={{ background: `${color}20`, border: `1px solid ${color}30`, color }}>
          {initials}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#111111] truncate">{client.nome_preferido || client.nome}</p>
          <p className="text-xs text-[#1A1A1A] truncate">{client.telefone}</p>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold px-1.5 py-0.5 rounded-md" style={{ color, background: `${color}15`, border: `1px solid ${color}25` }}>
          {client.temperatura_lead}pts
        </span>
        <span className="text-xs text-[#1A1A1A]">{timeAgo(client.ultima_interacao)}</span>
      </div>
    </div>
  );
}

export default function KanbanPage() {
  const [clients, setClients] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [moving, setMoving] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/clientes?limit=200")
      .then((r) => r.json())
      .then((d) => setClients(d.data ?? []))
      .finally(() => setLoading(false));
  }, []);

  const getColClients = (colId: string) =>
    clients.filter((c) => (c.etapa_funil ?? "topo") === colId);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = async (e: React.DragEvent, colId: string) => {
    e.preventDefault();
    if (!draggedId) return;
    setDragOverCol(null);
    setMoving(draggedId);

    // Optimistic update
    setClients((prev) => prev.map((c) => c.id === draggedId ? { ...c, etapa_funil: colId } : c));

    // Persist to DB
    await fetch(`/api/clientes/${draggedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ etapa_funil: colId }),
    }).catch(() => {
      // Rollback not implemented — reload to get real state
    });

    setDraggedId(null);
    setMoving(null);
  };

  return (
    <div className="flex flex-col min-h-screen h-screen">
      <Header title="Kanban CRM" subtitle="Arraste e solte clientes entre etapas do funil" />
      <div className="flex-1 overflow-hidden p-6">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 animate-spin text-[#D4729E]" />
          </div>
        ) : (
          <div className="flex gap-4 h-full overflow-x-auto">
            {COLUNAS.map((col) => {
              const colClients = getColClients(col.id);
              return (
                <div key={col.id} className="flex-shrink-0 w-[240px] flex flex-col h-full">
                  <div className={cn(
                    "flex flex-col h-full bg-[#F8F8F7] border border-[#ECECEC] rounded-2xl p-3 transition-all",
                    dragOverCol === col.id && "border-[#F0A0C8] bg-[#FFF5F8]"
                  )}
                    onDrop={(e) => handleDrop(e, col.id)}
                    onDragOver={(e) => { e.preventDefault(); setDragOverCol(col.id); }}
                    onDragLeave={() => setDragOverCol(null)}>
                    {/* Column header */}
                    <div className="flex items-center justify-between mb-3 flex-shrink-0">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: `${col.color}20`, color: col.color }}>
                          {col.icon}
                        </div>
                        <p className="text-sm font-bold text-[#111111]">{col.label}</p>
                      </div>
                      <span className="text-xs font-bold px-1.5 py-0.5 rounded-full" style={{ background: `${col.color}15`, color: col.color }}>
                        {colClients.length}
                      </span>
                    </div>

                    {/* Cards */}
                    <div className="flex-1 overflow-y-auto min-h-[80px]">
                      {colClients.length === 0 ? (
                        <div className="h-16 flex items-center justify-center border border-dashed border-[#D9D9D9] rounded-xl">
                          <p className="text-xs text-[#1A1A1A]">{col.desc}</p>
                        </div>
                      ) : colClients.map((c) => (
                        <div key={c.id} className={cn(moving === c.id && "opacity-50")}>
                          <ClientCard client={c} onDragStart={handleDragStart} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
