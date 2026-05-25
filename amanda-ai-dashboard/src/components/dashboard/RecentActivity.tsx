"use client";

import { timeAgo } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { CheckCircle2, AlertTriangle, XCircle, Info, Bug, Activity, Loader2 } from "lucide-react";
import { useRealtime } from "@/contexts/RealtimeContext";

const levelConfig: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  info: { icon: Info, color: "text-blue-400", bg: "bg-blue-500/10" },
  warn: { icon: AlertTriangle, color: "text-yellow-400", bg: "bg-yellow-500/10" },
  error: { icon: XCircle, color: "text-red-400", bg: "bg-red-500/10" },
  debug: { icon: Bug, color: "text-[#555]", bg: "bg-zinc-500/10" },
  success: { icon: CheckCircle2, color: "text-green-400", bg: "bg-green-500/10" },
};

export function RecentActivity() {
  const { logs, loadingLogs: loading } = useRealtime();

  return (
    <div className="card p-6 h-full">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-base font-semibold text-[#111111]">Atividade Recente</h3>
          <p className="text-xs text-[#1A1A1A] mt-0.5">Últimos eventos do sistema</p>
        </div>
        <Activity className="w-4 h-4 text-[#D4729E] animate-pulse" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="w-5 h-5 animate-spin text-[#D4729E]" />
        </div>
      ) : logs.length === 0 ? (
        <p className="text-sm text-[#1A1A1A] text-center py-8">Nenhuma atividade registrada</p>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => {
            const cfg = levelConfig[log.tipo] ?? levelConfig.info;
            const Icon = cfg.icon;
            return (
              <div key={log.id} className="flex gap-3 items-start">
                <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5", cfg.bg)}>
                  <Icon className={cn("w-3.5 h-3.5", cfg.color)} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-[#333333] leading-relaxed line-clamp-2">{log.mensagem}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-[#1A1A1A]">{log.origem}</span>
                    <span className="text-xs text-[#111111]">·</span>
                    <span className="text-xs text-[#1A1A1A]">{timeAgo(log.created_at)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-[#ECECEC]">
        <a href="/logs" className="text-xs text-[#D4729E] hover:text-[#E88AB5] font-medium transition-colors">
          Ver todos os logs →
        </a>
      </div>
    </div>
  );
}
