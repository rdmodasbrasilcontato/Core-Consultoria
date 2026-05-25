"use client";

import {
  Users, MessageSquare, Clock, TrendingUp,
  Star, Flame, Snowflake, Zap, BarChart2, Target, ArrowUpRight, AlertCircle, Loader2,
} from "lucide-react";
import { formatNumber } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useRealtime } from "@/contexts/RealtimeContext";

export function DashboardMetrics() {
  const { stats, loadingStats: loading, error } = useRealtime();

  if (loading) return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="card p-6 h-28 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#D4729E]" />
          </div>
        ))}
      </div>
    </div>
  );

  if (error) return (
    <div className="card p-6 flex items-center gap-3 text-red-400">
      <AlertCircle className="w-5 h-5" />
      <span className="text-sm">{error}</span>
    </div>
  );

  const s = stats!;

  const metrics = [
    { title: "Total Clientes", value: formatNumber(s.totalClientes), icon: <Users className="w-5 h-5 text-white" />, gradient: "bg-gradient-to-br from-pink-500 to-pink-700" },
    { title: "Conversas Ativas", value: formatNumber(s.conversasAtivas), icon: <MessageSquare className="w-5 h-5 text-white" />, gradient: "bg-gradient-to-br from-blue-500 to-blue-700" },
    { title: "Follow-ups Pendentes", value: formatNumber(s.followupsPendentes), icon: <Clock className="w-5 h-5 text-white" />, gradient: "bg-gradient-to-br from-cyan-500 to-cyan-700" },
    { title: "Leads Quentes", value: formatNumber(s.leadsQuentes), icon: <Target className="w-5 h-5 text-white" />, gradient: "bg-gradient-to-br from-orange-500 to-orange-700" },
    { title: "Handoffs Ativos", value: formatNumber(s.handoffsAtivos), icon: <Star className="w-5 h-5 text-white" />, gradient: "bg-gradient-to-br from-yellow-500 to-yellow-700" },
    { title: "Mensagens (24h)", value: formatNumber(s.mensagens24h), icon: <BarChart2 className="w-5 h-5 text-white" />, gradient: "bg-gradient-to-br from-emerald-500 to-emerald-700" },
    { title: "Taxa de Resposta", value: `${s.taxaResposta}%`, icon: <TrendingUp className="w-5 h-5 text-white" />, gradient: "bg-gradient-to-br from-purple-500 to-purple-700" },
    { title: "Follow-ups Hoje", value: formatNumber(s.followupsEnviadosHoje), icon: <Flame className="w-5 h-5 text-white" />, gradient: "bg-gradient-to-br from-pink-500 to-rose-700" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-4">
        {metrics.map((m) => (
          <div key={m.title} className="card metric-card group overflow-hidden relative p-6">
            <div className="relative">
              <div className="flex items-start justify-between mb-4">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", m.gradient)}>
                  {m.icon}
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#D4729E] opacity-50" />
              </div>
              <p className="text-3xl font-extrabold text-[#000000] tracking-tight">{m.value}</p>
              <p className="text-sm font-semibold text-[#222222] mt-2">{m.title}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Temperature row */}
      <div className="grid grid-cols-5 gap-4">
        {[
          { label: "Opt-outs", value: s.optOuts, color: "from-blue-500/20 to-blue-700/20", border: "border-blue-500/20", text: "text-blue-400", icon: <Snowflake className="w-4 h-4 text-blue-400" /> },
          { label: "Follow-ups Pendentes", value: s.followupsPendentes, color: "from-violet-500/20 to-violet-700/20", border: "border-violet-500/20", text: "text-violet-400", icon: <Zap className="w-4 h-4 text-violet-400" /> },
          { label: "Handoffs Ativos", value: s.handoffsAtivos, color: "from-yellow-500/20 to-yellow-700/20", border: "border-yellow-500/20", text: "text-yellow-400", icon: <TrendingUp className="w-4 h-4 text-yellow-400" /> },
          { label: "Leads Quentes", value: s.leadsQuentes, color: "from-orange-500/20 to-orange-700/20", border: "border-orange-500/20", text: "text-orange-400", icon: <Flame className="w-4 h-4 text-orange-400" /> },
          { label: "Follow-ups Hoje", value: s.followupsEnviadosHoje, color: "from-pink-500/20 to-pink-700/20", border: "border-[#F7B6D2]", text: "text-[#D4729E]", icon: <Flame className="w-4 h-4 text-[#D4729E]" /> },
        ].map((t) => (
          <div key={t.label} className={cn("card p-4 bg-gradient-to-br border", t.color, t.border)}>
            <div className="flex items-center justify-between mb-2">
              {t.icon}
              <span className={cn("text-3xl font-extrabold", t.text)}>{formatNumber(t.value)}</span>
            </div>
            <p className="text-sm font-semibold text-[#222222]">{t.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
