"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { formatNumber } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useRealtime } from "@/contexts/RealtimeContext";

interface PieEntry { name: string; value: number; color: string }

const STATUS_COLORS: Record<string, string> = {
  pendente: "#FFB800",
  enviado: "#4D9EFF",
  cancelado: "#888888",
  falhou: "#EF4444",
  pausado: "#A855F7",
};

const EMOTION_COLORS: Record<string, string> = {
  feliz: "#00E5A0",
  animado: "#E88AB5",
  neutro: "#4D9EFF",
  curioso: "#A855F7",
  ansioso: "#FFB800",
  frustrado: "#EF4444",
  triste: "#888",
  satisfeito: "#00CDB8",
};

export function TemperaturePanel() {
  const [view, setView] = useState<"followups" | "emocoes">("followups");
  const { analytics, loadingAnalytics: loading } = useRealtime();

  const followupsData: PieEntry[] = (analytics?.followupsPorStatus ?? []).map((f) => ({
    name: f.status,
    value: f.count,
    color: STATUS_COLORS[f.status] ?? "#888",
  }));

  const emocoesData: PieEntry[] = (analytics?.emocoes ?? []).slice(0, 6).map((e) => ({
    name: e.emocao,
    value: e.count,
    color: EMOTION_COLORS[e.emocao.toLowerCase()] ?? "#888",
  }));

  const data = view === "followups" ? followupsData : emocoesData;

  return (
    <div className="card p-6 h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-[#111111]">Distribuição</h3>
        <div className="flex bg-[#F8F8F7] border border-[#ECECEC] rounded-lg p-0.5">
          {(["followups", "emocoes"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-medium transition-all",
                view === v ? "bg-[#F3F3F2] text-[#111111]" : "text-[#1A1A1A] hover:text-[#111111]"
              )}
            >
              {v === "followups" ? "Follow-ups" : "Emoções"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-[180px]">
          <Loader2 className="w-5 h-5 animate-spin text-[#D4729E]" />
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                {data.map((entry, i) => (
                  <Cell key={i} fill={entry.color} stroke="transparent" />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: "#FFFFFF", border: "1px solid #ECECEC", borderRadius: 12 }}
                itemStyle={{ color: "#111111" }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {data.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: item.color }} />
                  <span className="text-xs text-[#111111] truncate capitalize">{item.name}</span>
                </div>
                <span className="text-xs font-semibold text-[#111111]">{formatNumber(item.value)}</span>
              </div>
            ))}
            {data.length === 0 && <p className="text-xs text-center text-[#1A1A1A] py-4">Sem dados</p>}
          </div>
        </>
      )}
    </div>
  );
}
