"use client";

import { Header } from "@/components/layout/Header";
import { mockLogs } from "@/lib/mock-data";
import { Log } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { CheckCircle2, AlertTriangle, XCircle, Info, Bug, Search, Download, Filter, RefreshCw, Check, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";

const levelConfig = {
  success: { icon: CheckCircle2, color: "text-green-400", bg: "bg-green-500/10 border-green-500/20", dot: "bg-green-400" },
  warn: { icon: AlertTriangle, color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/20", dot: "bg-yellow-400" },
  error: { icon: XCircle, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20", dot: "bg-red-400" },
  info: { icon: Info, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20", dot: "bg-blue-400" },
  debug: { icon: Bug, color: "text-[#888]", bg: "bg-zinc-100 border-zinc-200", dot: "bg-zinc-400" },
};

// Generate extended mock logs
function generateLogs(): Log[] {
  const base = [...mockLogs];
  const extra: Log[] = [
    { id: "log-9", level: "info", message: "Lead score atualizado — Ana Carolina Silva: 620→640", source: "CRM", timestamp: new Date(Date.now() - 7 * 3600000).toISOString(), companyId: "company-1" },
    { id: "log-10", level: "success", message: "Follow-up respondido — Eduarda Santos", source: "FollowUp", timestamp: new Date(Date.now() - 8 * 3600000).toISOString(), companyId: "company-1" },
    { id: "log-11", level: "warn", message: "Antispam: limite diário atingido para cliente 11", source: "FollowUp", timestamp: new Date(Date.now() - 9 * 3600000).toISOString(), companyId: "company-1" },
    { id: "log-12", level: "error", message: "Falha na geração de embedding — timeout OpenAI", source: "Memory", timestamp: new Date(Date.now() - 10 * 3600000).toISOString(), companyId: "company-1" },
    { id: "log-13", level: "debug", message: "Query SQL: SELECT * FROM clientes WHERE temperatura_lead > 70 (142ms)", source: "Supabase", timestamp: new Date(Date.now() - 11 * 3600000).toISOString(), companyId: "company-1" },
    { id: "log-14", level: "info", message: "Sessão WhatsApp renovada automaticamente", source: "WhatsApp", timestamp: new Date(Date.now() - 12 * 3600000).toISOString(), companyId: "company-1" },
    { id: "log-15", level: "success", message: "Backup do banco de dados concluído", source: "Supabase", timestamp: new Date(Date.now() - 13 * 3600000).toISOString(), companyId: "company-1" },
    { id: "log-16", level: "info", message: "Novo lead cadastrado: Isabela Martins (+55 91 91111-0009)", source: "WhatsApp", timestamp: new Date(Date.now() - 14 * 3600000).toISOString(), companyId: "company-1" },
  ];
  return [...base, ...extra];
}

function downloadCSV(logs: Log[]) {
  const headers = ["Nível", "Mensagem", "Fonte", "Data/Hora"];
  const rows = logs.map((l) => [l.level, l.message.replace(/"/g, '""'), l.source, formatDateTime(l.timestamp)]);
  const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `amanda-ai-logs-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function LogsPage() {
  const [allLogs, setAllLogs] = useState<Log[]>(generateLogs());
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const sources = Array.from(new Set(allLogs.map((l) => l.source)));

  const filtered = allLogs.filter((log) => {
    if (levelFilter !== "all" && log.level !== levelFilter) return false;
    if (sourceFilter !== "all" && log.source !== sourceFilter) return false;
    if (search && !log.message.toLowerCase().includes(search.toLowerCase()) &&
        !log.source.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleExport = async () => {
    setExporting(true);
    await new Promise((r) => setTimeout(r, 600));
    downloadCSV(filtered);
    setExporting(false);
    setExported(true);
    setTimeout(() => setExported(false), 2000);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await new Promise((r) => setTimeout(r, 800));
    // Simulate a new log entry
    const newLog: Log = {
      id: `log-live-${Date.now()}`,
      level: ["info", "success", "warn"][Math.floor(Math.random() * 3)] as Log["level"],
      message: `Evento ao vivo — ${new Date().toLocaleTimeString("pt-BR")}`,
      source: ["WhatsApp", "CRM", "AI", "FollowUp"][Math.floor(Math.random() * 4)],
      timestamp: new Date().toISOString(),
      companyId: "company-1",
    };
    setAllLogs((prev) => [newLog, ...prev]);
    setRefreshing(false);
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Logs do Sistema" subtitle="Monitoramento em tempo real de todos os eventos" />
      <div className="flex-1 p-6 space-y-6">
        {/* Level stats */}
        <div className="grid grid-cols-5 gap-3">
          {(Object.entries(levelConfig) as [string, typeof levelConfig[keyof typeof levelConfig]][]).map(([level, cfg]) => {
            const count = allLogs.filter((l) => l.level === level).length;
            const Icon = cfg.icon;
            return (
              <button
                key={level}
                onClick={() => setLevelFilter(levelFilter === level ? "all" : level)}
                className={cn("card p-4 flex items-center gap-3 transition-all hover:border-[#D9D9D9] text-left",
                  levelFilter === level && "border-[#E88AB5] bg-[#FFF5F8]"
                )}
              >
                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center border", cfg.bg)}>
                  <Icon className={cn("w-4 h-4", cfg.color)} />
                </div>
                <div>
                  <p className="text-lg font-bold text-[#111111]">{count}</p>
                  <p className="text-xs text-[#1A1A1A] capitalize">{level}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1A1A1A]" />
            <input className="input-dark w-full pl-9" placeholder="Buscar logs..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#1A1A1A]" />
            <select className="input-dark text-sm" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
              <option value="all">Todas as fontes</option>
              {sources.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <button onClick={handleRefresh} disabled={refreshing} className="btn-secondary flex items-center gap-2 text-sm">
            <RefreshCw className={cn("w-4 h-4", refreshing && "animate-spin")} />
            Atualizar
          </button>
          <button onClick={handleExport} disabled={exporting} className="btn-secondary flex items-center gap-2 text-sm min-w-[110px] justify-center">
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : exported ? <Check className="w-4 h-4 text-green-500" /> : <Download className="w-4 h-4" />}
            {exported ? "Baixado!" : "Exportar CSV"}
          </button>
          <span className="text-xs text-[#1A1A1A] font-medium">{filtered.length} eventos</span>
        </div>

        {/* Log table */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#ECECEC]">
                  {["Nível", "Mensagem", "Fonte", "Data/Hora"].map((h) => (
                    <th key={h} className="text-left py-3 px-4 text-[11px] font-semibold text-[#1A1A1A] uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((log) => {
                  const cfg = levelConfig[log.level as keyof typeof levelConfig];
                  const Icon = cfg.icon;
                  return (
                    <tr key={log.id} className="border-b border-[#ECECEC] hover:bg-[#F8F8F7] transition-colors">
                      <td className="py-3 px-4">
                        <div className={cn("flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold border w-fit", cfg.bg, cfg.color)}>
                          <Icon className="w-3 h-3" />
                          <span className="capitalize">{log.level}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-md">
                        <p className="text-sm text-[#333333] truncate">{log.message}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs bg-[#F3F3F2] text-[#111111] px-2 py-1 rounded-md border border-[#D9D9D9]">{log.source}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs text-[#1A1A1A] font-mono">{formatDateTime(log.timestamp)}</span>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-sm text-[#888]">Nenhum evento encontrado</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
