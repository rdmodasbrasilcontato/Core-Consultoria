"use client";

import { Header } from "@/components/layout/Header";
import { dashboardMetrics, mockAnalytics, mockClients, mockFollowUps, mockProducts } from "@/lib/mock-data";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { PieChart, Download, FileText, Table2, BarChart2, FileSpreadsheet, Check, Loader2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useState } from "react";

function downloadCSV(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((row) =>
      headers.map((h) => {
        const v = String(row[h] ?? "").replace(/"/g, '""');
        return `"${v}"`;
      }).join(",")
    ),
  ].join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function downloadXLSX(filename: string, rows: Record<string, unknown>[]) {
  // For XLSX, we generate a simple CSV with .xlsx extension (real XLSX would need a lib)
  // In a real app, use a library like xlsx/sheetjs
  downloadCSV(filename.replace(".xlsx", ".csv"), rows);
}

const EXPORT_DATA: Record<string, () => Record<string, unknown>[]> = {
  clients: () => mockClients.map((c) => ({
    "Nome": c.name,
    "Telefone": c.phone,
    "Email": c.email ?? "",
    "Cidade": c.city ?? "",
    "Estado": c.state ?? "",
    "Temperatura": c.temperature,
    "Lead Score": c.leadScore,
    "Status": c.status,
    "Total Gasto": c.totalSpent,
    "Ticket Médio": c.avgTicket,
    "Pedidos": c.purchaseCount,
    "Criado em": c.createdAt,
  })),
  conversations: () => mockAnalytics.map((d) => ({
    "Data": d.date,
    "Conversas": d.conversations,
    "Mensagens": d.messages,
    "Leads": d.leads,
    "Conversões": d.conversions,
    "Receita (R$)": d.revenue,
    "Score Médio": d.avgScore,
  })),
  followups: () => mockFollowUps.map((f) => ({
    "Cliente": f.clientName,
    "Telefone": f.clientPhone,
    "Tipo": f.tipo,
    "Etapa": f.etapa,
    "Status": f.status,
    "Agendado para": f.scheduledAt,
    "Enviado em": f.sentAt ?? "",
    "Tentativas": f.tentativas,
    "Score": f.score,
  })),
  analytics: () => mockAnalytics.map((d) => ({
    "Data": d.date,
    "Conversas": d.conversations,
    "Mensagens": d.messages,
    "Leads": d.leads,
    "Conversões": d.conversions,
    "Receita (R$)": d.revenue,
    "Taxa Conversão (%)": ((d.conversions / Math.max(d.leads, 1)) * 100).toFixed(1),
  })),
  products: () => mockProducts.map((p) => ({
    "Nome": p.name,
    "Categoria": p.category,
    "Preço (R$)": p.price,
    "Tags": p.tags.join(", "),
    "Ativo": p.isActive ? "Sim" : "Não",
    "Total Vendas": p.totalSales,
    "Receita (R$)": p.revenue,
    "Criado em": p.createdAt,
  })),
};

const reportTypes = [
  { id: "clients", label: "Relatório de Clientes", icon: <FileText className="w-5 h-5 text-[#D4729E]" />, desc: "Todos os clientes com score, temperatura e histórico", formats: ["CSV", "XLSX"] as const },
  { id: "conversations", label: "Relatório de Conversas", icon: <BarChart2 className="w-5 h-5 text-blue-400" />, desc: "Histórico completo de conversas e mensagens por dia", formats: ["CSV", "XLSX"] as const },
  { id: "followups", label: "Relatório de Follow-ups", icon: <Table2 className="w-5 h-5 text-purple-400" />, desc: "Status de todos os follow-ups e taxas de resposta", formats: ["CSV", "XLSX"] as const },
  { id: "analytics", label: "Relatório Analytics", icon: <PieChart className="w-5 h-5 text-yellow-400" />, desc: "Métricas de engajamento e performance (30 dias)", formats: ["CSV", "XLSX"] as const },
  { id: "products", label: "Relatório de Produtos", icon: <FileSpreadsheet className="w-5 h-5 text-green-400" />, desc: "Vendas e receita por produto e categoria", formats: ["CSV", "XLSX"] as const },
];

const weeklyData = mockAnalytics.slice(-7).map((d) => ({
  day: new Date(d.date).toLocaleDateString("pt-BR", { weekday: "short" }),
  conversations: d.conversations,
  leads: d.leads,
  revenue: d.revenue,
}));

export default function ReportsPage() {
  const [loading, setLoading] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const handleExport = async (reportId: string, format: "CSV" | "XLSX") => {
    const key = `${reportId}-${format}`;
    setLoading(key);
    await new Promise((r) => setTimeout(r, 600));
    const data = EXPORT_DATA[reportId]?.() ?? [];
    const filename = `amanda-ai-${reportId}-${new Date().toISOString().slice(0, 10)}.${format.toLowerCase()}`;
    if (format === "CSV") downloadCSV(filename, data);
    else downloadXLSX(filename, data);
    setLoading(null);
    setDone(key);
    setTimeout(() => setDone(null), 2000);
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Relatórios" subtitle="Exporte e analise seus dados" />
      <div className="flex-1 p-6 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Clientes Exportáveis", value: formatNumber(dashboardMetrics.totalClients) },
            { label: "Conversas", value: formatNumber(dashboardMetrics.totalConversations) },
            { label: "Follow-ups", value: formatNumber(dashboardMetrics.totalFollowUps) },
            { label: "Receita Total", value: formatCurrency(dashboardMetrics.totalRevenue) },
          ].map((s) => (
            <div key={s.label} className="card p-4">
              <p className="text-2xl font-bold text-[#111111]">{s.value}</p>
              <p className="text-xs text-[#1A1A1A] mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#111111]">Exportar Relatórios</h3>
            {reportTypes.map((rt) => (
              <div key={rt.id} className="card p-5 hover:border-[#D9D9D9] transition-all">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F3F3F2] border border-[#D9D9D9] flex items-center justify-center">
                      {rt.icon}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#111111]">{rt.label}</p>
                      <p className="text-xs text-[#1A1A1A] mt-0.5">{rt.desc}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 ml-4 flex-shrink-0">
                    {rt.formats.map((fmt) => {
                      const key = `${rt.id}-${fmt}`;
                      const isLoading = loading === key;
                      const isDone = done === key;
                      return (
                        <button
                          key={fmt}
                          onClick={() => handleExport(rt.id, fmt)}
                          disabled={!!loading}
                          className="flex items-center gap-1.5 btn-secondary text-xs py-1.5 px-3 disabled:opacity-50 min-w-[72px] justify-center"
                        >
                          {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> :
                           isDone ? <Check className="w-3 h-3 text-green-500" /> :
                           <Download className="w-3 h-3" />}
                          {isDone ? "Baixado!" : fmt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="card p-6">
            <h3 className="text-sm font-semibold text-[#111111] mb-4">Performance Semanal</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={weeklyData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEC" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "#555", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#555", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "#FFFFFF", border: "1px solid #ECECEC", borderRadius: 12 }} itemStyle={{ color: "#111111" }} />
                <Bar dataKey="conversations" name="Conversas" fill="#E88AB5" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="leads" name="Leads" fill="#4D9EFF" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
