"use client";

import { useState } from "react";
import { Database, CheckCircle2, RefreshCw, Table2, GitBranch, Cpu, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function SupabaseCard() {
  const [status, setStatus] = useState<"connected" | "disconnected" | "testing">("connected");
  const [form, setForm] = useState({ url: "https://xyz.supabase.co", anonKey: "eyJ••••••", serviceKey: "eyJ••••••", projectRef: "xyzabc123" });
  const [showFields, setShowFields] = useState<Record<string, boolean>>({});

  const toggleShow = (key: string) => setShowFields(prev => ({ ...prev, [key]: !prev[key] }));

  const stats = { tables: 24, embeddings: 48291, vectors: 48291, project: "amanda-ai-prod" };

  const handleTest = () => {
    setStatus("testing");
    setTimeout(() => setStatus("connected"), 2000);
  };

  return (
    <div className="integration-card">
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/3 to-transparent pointer-events-none" />
      <div className="relative">
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Database className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#000000]">Supabase</h3>
              <p className="text-xs text-[#1A1A1A]">PostgreSQL + pgvector</p>
            </div>
          </div>
          <span className={cn("flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-full border",
            status === "connected" ? "bg-green-500/10 text-green-400 border-green-500/20" :
            status === "testing" ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20" :
            "bg-zinc-700/20 text-[#1A1A1A] border-zinc-700/20"
          )}>
            <span className={cn("w-1.5 h-1.5 rounded-full",
              status === "connected" ? "bg-green-400 animate-pulse" : status === "testing" ? "bg-yellow-400 animate-pulse" : "bg-zinc-600"
            )} />
            {status === "connected" ? "Online" : status === "testing" ? "Testando..." : "Offline"}
          </span>
        </div>

        {status === "connected" && (
          <div className="grid grid-cols-2 gap-2 mb-5">
            {[
              { label: "Tabelas", value: stats.tables, icon: <Table2 className="w-3 h-3 text-emerald-400" /> },
              { label: "Embeddings", value: stats.embeddings.toLocaleString(), icon: <Cpu className="w-3 h-3 text-purple-400" /> },
              { label: "Vetores", value: stats.vectors.toLocaleString(), icon: <GitBranch className="w-3 h-3 text-blue-400" /> },
              { label: "Projeto", value: stats.project, icon: <Database className="w-3 h-3 text-emerald-400" /> },
            ].map((s) => (
              <div key={s.label} className="bg-[#F8F8F7] rounded-lg p-2.5 border border-[#ECECEC]">
                <div className="flex items-center gap-1.5 mb-1">{s.icon}<span className="text-sm font-bold text-[#000000] truncate">{s.value}</span></div>
                <p className="text-xs text-[#1A1A1A]">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-3 mb-5">
          {[
            { label: "SUPABASE_URL", value: form.url, key: "url" },
            { label: "SUPABASE_ANON_KEY", value: form.anonKey, key: "anonKey" },
            { label: "SERVICE_ROLE_KEY", value: form.serviceKey, key: "serviceKey" },
            { label: "PROJECT_REF", value: form.projectRef, key: "projectRef" },
          ].map((f) => {
            const isSecret = f.key.includes("Key");
            const visible = showFields[f.key];
            return (
              <div key={f.key}>
                <label className="text-sm font-semibold text-[#111111] mb-1 block font-mono">{f.label}</label>
                <div className="relative">
                  <input
                    className="input-dark w-full text-xs pr-9"
                    type={isSecret && !visible ? "password" : "text"}
                    value={f.value}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  />
                  {isSecret && (
                    <button
                      type="button"
                      onClick={() => toggleShow(f.key)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#AAA] hover:text-[#555] transition-colors"
                    >
                      {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2">
          <button onClick={handleTest} className="btn-primary text-xs flex items-center gap-1.5 flex-1 justify-center">
            {status === "testing" ? <><RefreshCw className="w-3 h-3 animate-spin" />Testando...</> : <><CheckCircle2 className="w-3 h-3" />Validar Conexão</>}
          </button>
          <button className="btn-secondary text-xs p-2">
            <RefreshCw className="w-3.5 h-3.5 text-[#111111]" />
          </button>
        </div>
      </div>
    </div>
  );
}
