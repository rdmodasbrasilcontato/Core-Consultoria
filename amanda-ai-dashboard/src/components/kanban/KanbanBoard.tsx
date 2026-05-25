"use client";

import { useState } from "react";
import { mockClients } from "@/lib/mock-data";
import { Client, KanbanColumn } from "@/lib/types";
import { getTemperatureColor, getEmotionEmoji, timeAgo, formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Plus, MoreHorizontal, Star, Flame, Snowflake, TrendingUp, Users, Trophy, CheckCircle, XCircle, Zap } from "lucide-react";

const COLUMNS: { id: KanbanColumn; label: string; icon: React.ReactNode; color: string; description: string }[] = [
  { id: "new_leads", label: "Novos Leads", icon: <Plus className="w-3.5 h-3.5" />, color: "#4D9EFF", description: "Leads recém chegados" },
  { id: "waiting", label: "Aguardando", icon: <Zap className="w-3.5 h-3.5" />, color: "#A855F7", description: "Aguardando atendimento" },
  { id: "cold", label: "Frios", icon: <Snowflake className="w-3.5 h-3.5" />, color: "#4D9EFF", description: "Score 0–80" },
  { id: "warm", label: "Mornos", icon: <TrendingUp className="w-3.5 h-3.5" />, color: "#FFB800", description: "Score 200–349" },
  { id: "hot", label: "Quentes", icon: <Flame className="w-3.5 h-3.5" />, color: "#FF6B35", description: "Score 350–499" },
  { id: "fire", label: "Ext. Quentes", icon: <Flame className="w-3.5 h-3.5" />, color: "#E88AB5", description: "Score 500+" },
  { id: "active", label: "Clientes Ativos", icon: <Users className="w-3.5 h-3.5" />, color: "#00E5A0", description: "Compraram recentemente" },
  { id: "vip", label: "VIP", icon: <Star className="w-3.5 h-3.5" />, color: "#FFB800", description: "Clientes premium" },
  { id: "post_sale", label: "Pós-venda", icon: <Trophy className="w-3.5 h-3.5" />, color: "#A855F7", description: "Acompanhamento" },
  { id: "closed", label: "Encerrados", icon: <XCircle className="w-3.5 h-3.5" />, color: "#666666", description: "Inativos" },
];

function ClientKanbanCard({
  client,
  onDragStart,
}: {
  client: Client;
  onDragStart: (e: React.DragEvent, client: Client) => void;
}) {
  const tempColor = getTemperatureColor(client.temperature);

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, client)}
      className="kanban-card group mb-3 last:mb-0"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-[#111111] flex-shrink-0"
            style={{ background: `linear-gradient(135deg, ${tempColor}40, ${tempColor}20)`, border: `1px solid ${tempColor}30` }}
          >
            {client.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#111111] truncate">{client.name}</p>
            <p className="text-xs text-[#1A1A1A] truncate">{client.phone}</p>
          </div>
        </div>
        <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-[#D9D9D9] rounded-md">
          <MoreHorizontal className="w-3.5 h-3.5 text-[#1A1A1A]" />
        </button>
      </div>

      <div className="flex items-center gap-2 flex-wrap mb-3">
        <span
          className="text-xs font-bold px-1.5 py-0.5 rounded-md"
          style={{ color: tempColor, background: `${tempColor}15`, border: `1px solid ${tempColor}25` }}
        >
          {client.leadScore}pts
        </span>
        <span className="text-xs">{getEmotionEmoji(client.emotion)}</span>
        {client.tags.slice(0, 2).map((tag) => (
          <span key={tag} className="text-xs bg-[#ECECEC] text-[#1A1A1A] px-1.5 py-0.5 rounded-md">{tag}</span>
        ))}
      </div>

      {client.avgTicket > 0 && (
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-[#1A1A1A]">Ticket médio</span>
          <span className="text-xs font-semibold text-green-400">{formatCurrency(client.avgTicket)}</span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <span className="text-xs text-[#111111]">{timeAgo(client.lastInteraction)}</span>
        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: tempColor }} />
      </div>
    </div>
  );
}

function KanbanColumnComponent({
  col,
  clients,
  onDrop,
  onDragOver,
  onDragLeave,
  isDragOver,
  onDragStart,
}: {
  col: typeof COLUMNS[0];
  clients: Client[];
  onDrop: (e: React.DragEvent, colId: KanbanColumn) => void;
  onDragOver: (e: React.DragEvent, colId: KanbanColumn) => void;
  onDragLeave: () => void;
  isDragOver: boolean;
  onDragStart: (e: React.DragEvent, client: Client) => void;
}) {
  return (
    <div
      className={cn(
        "kanban-column transition-all duration-200 flex flex-col",
        isDragOver && "drag-over border-pink-500/40 bg-[#FFF5F8]"
      )}
      onDrop={(e) => onDrop(e, col.id)}
      onDragOver={(e) => onDragOver(e, col.id)}
      onDragLeave={onDragLeave}
    >
      {/* Column header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: `${col.color}20`, color: col.color }}>
            {col.icon}
          </div>
          <div>
            <p className="text-sm font-bold text-[#000000]">{col.label}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="text-xs font-bold px-1.5 py-0.5 rounded-full"
            style={{ background: `${col.color}15`, color: col.color }}
          >
            {clients.length}
          </span>
        </div>
      </div>

      {/* Cards */}
      <div className="flex-1 overflow-y-auto no-scrollbar min-h-[200px]">
        {clients.length === 0 ? (
          <div className="h-20 flex items-center justify-center border border-dashed border-[#D9D9D9] rounded-xl">
            <p className="text-xs text-[#111111] text-center">{col.description}</p>
          </div>
        ) : (
          clients.map((client) => (
            <ClientKanbanCard key={client.id} client={client} onDragStart={onDragStart} />
          ))
        )}
      </div>

      {/* Add button */}
      <button className="mt-3 w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#1A1A1A] hover:text-[#111111] hover:bg-[#F3F3F2] transition-all border border-dashed border-[#ECECEC] hover:border-[#D9D9D9] flex-shrink-0">
        <Plus className="w-3 h-3" />
        Adicionar cliente
      </button>
    </div>
  );
}

export function KanbanBoard() {
  const [clients, setClients] = useState<Client[]>(mockClients);
  const [draggedClient, setDraggedClient] = useState<Client | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<KanbanColumn | null>(null);

  const getColumnClients = (colId: KanbanColumn) =>
    clients.filter((c) => c.kanbanColumn === colId);

  const handleDragStart = (e: React.DragEvent, client: Client) => {
    setDraggedClient(client);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, colId: KanbanColumn) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverColumn(colId);
  };

  const handleDrop = (e: React.DragEvent, colId: KanbanColumn) => {
    e.preventDefault();
    if (!draggedClient) return;
    setClients((prev) =>
      prev.map((c) => c.id === draggedClient.id ? { ...c, kanbanColumn: colId } : c)
    );
    setDraggedClient(null);
    setDragOverColumn(null);
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  return (
    <div className="h-full overflow-x-auto overflow-y-hidden p-6">
      <div className="flex gap-4 h-full" style={{ minWidth: `${COLUMNS.length * 296}px` }}>
        {COLUMNS.map((col) => (
          <div key={col.id} className="flex-shrink-0 w-[280px] flex flex-col h-full">
            <KanbanColumnComponent
              col={col}
              clients={getColumnClients(col.id)}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              isDragOver={dragOverColumn === col.id}
              onDragStart={handleDragStart}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
