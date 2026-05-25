"use client";

import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { useRealtime } from "@/contexts/RealtimeContext";

function CustomTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#FAFAFA] border border-[#D9D9D9] rounded-xl p-3 shadow">
      <p className="text-xs text-[#111111] mb-2">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-xs">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-[#111111]">{p.name}:</span>
          <span className="text-[#111111] font-semibold">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

export function DashboardCharts() {
  const { analytics, loadingAnalytics: loading } = useRealtime();
  const data = analytics?.mensagensDia ?? [];

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-bold text-[#000000]">Mensagens (7 dias)</h3>
            <p className="text-sm text-[#333333] mt-0.5">Enviadas e recebidas por dia</p>
          </div>
        </div>

        {loading ? (
          <div className="h-[220px] flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#D4729E]" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#E88AB5" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#E88AB5" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="grad2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4D9EFF" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4D9EFF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ECECEC" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#555", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#555", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="enviadas" name="Enviadas" stroke="#E88AB5" strokeWidth={2} fill="url(#grad1)" dot={false} />
              <Area type="monotone" dataKey="recebidas" name="Recebidas" stroke="#4D9EFF" strokeWidth={2} fill="url(#grad2)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {!loading && data.length > 0 && (
        <div className="card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-bold text-[#000000]">Volume por Dia</h3>
            <p className="text-sm text-[#333333] mt-0.5">Total de mensagens diárias</p>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ECECEC" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#555", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#555", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="recebidas" name="Recebidas" fill="#E88AB5" radius={[4, 4, 0, 0]} maxBarSize={24} stackId="a" />
              <Bar dataKey="enviadas" name="Enviadas" fill="#4D9EFF" radius={[4, 4, 0, 0]} maxBarSize={24} stackId="a" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
