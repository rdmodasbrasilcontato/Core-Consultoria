"use client";

import { Header } from "@/components/layout/Header";
import { DashboardMetrics } from "@/components/dashboard/DashboardMetrics";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { TopClients } from "@/components/dashboard/TopClients";
import { TemperaturePanel } from "@/components/dashboard/TemperaturePanel";
import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { RefreshCw, Loader2, Radio } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useRealtime } from "@/contexts/RealtimeContext";

const PEDIDO_COLORS: Record<string, string> = {
  pago: "#00E5A0", pendente: "#FFB800", cancelado: "#EF4444",
  enviado: "#4D9EFF", entregue: "#A855F7",
};

export default function AnalyticsPage() {
  const { analytics, loadingAnalytics: loadingPedidos, lastUpdated, refetch } = useRealtime();
  const pedidos = analytics?.pedidosPorStatus ?? [];

  const pedidosTotal = pedidos.reduce((s, p) => s + p.count, 0);
  const receitaTotal = pedidos.reduce((s, p) => s + (p.total ?? 0), 0);

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Analytics" subtitle="Visão completa de performance e comportamento em tempo real" />
      <div className="flex-1 p-6 space-y-6">

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 text-green-500 animate-pulse" />
            <span className="text-xs font-medium text-[#333333]">Tempo real</span>
            {lastUpdated && (
              <span className="text-xs text-[#888]">
                · atualizado às {lastUpdated.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </span>
            )}
          </div>
          <button
            onClick={refetch}
            className="btn-secondary text-sm flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Atualizar
          </button>
        </div>

        <DashboardMetrics />

        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-8">
            <DashboardCharts />
          </div>
          <div className="col-span-4">
            <TemperaturePanel />
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-8">
            <TopClients />
          </div>
          <div className="col-span-4">
            <RecentActivity />
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-[#000000]">Pedidos por Status</h3>
              <p className="text-sm text-[#333333] mt-0.5">
                {pedidosTotal} pedidos · Receita total: {formatCurrency(receitaTotal)}
              </p>
            </div>
          </div>

          {loadingPedidos ? (
            <div className="h-48 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#D4729E]" />
            </div>
          ) : pedidos.length === 0 ? (
            <p className="text-sm text-[#888] text-center py-8">Sem pedidos registrados</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={pedidos} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECECEC" vertical={false} />
                  <XAxis dataKey="status" tick={{ fill: "#555", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#555", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: "#fff", border: "1px solid #ECECEC", borderRadius: 12 }}
                    itemStyle={{ color: "#111" }}
                    formatter={(v: number, name: string) => [v, name === "count" ? "Pedidos" : name]}
                  />
                  <Bar dataKey="count" name="Pedidos" radius={[4, 4, 0, 0]} maxBarSize={48}>
                    {pedidos.map((p, i) => (
                      <Cell key={i} fill={PEDIDO_COLORS[p.status] ?? "#888"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-5 gap-3 mt-4">
                {pedidos.map((p) => (
                  <div key={p.status} className="text-center p-3 rounded-xl bg-[#F8F8F7] border border-[#ECECEC]">
                    <div
                      className="w-3 h-3 rounded-full mx-auto mb-2"
                      style={{ background: PEDIDO_COLORS[p.status] ?? "#888" }}
                    />
                    <p className="text-base font-extrabold text-[#111]">{p.count}</p>
                    <p className="text-xs text-[#555] capitalize mt-0.5">{p.status}</p>
                    <p className="text-xs text-[#888] mt-1">{formatCurrency(p.total)}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  );
}
