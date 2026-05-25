"use client";

import { Header } from "@/components/layout/Header";
import { mockMemories } from "@/lib/mock-data";
import { getEmotionColor, getEmotionEmoji, timeAgo } from "@/lib/utils";
import { Brain, Clock, Database, Search, Cpu, GitBranch, Zap, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

export default function MemoryPage() {
  const [filter, setFilter] = useState<"all" | "short" | "long" | "embedding">("all");
  const [search, setSearch] = useState("");

  const filtered = mockMemories.filter((m) => {
    if (filter !== "all" && m.type !== filter) return false;
    if (search && !m.content.toLowerCase().includes(search.toLowerCase()) && !m.clientName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const typeConfig = {
    short: { icon: <Clock className="w-4 h-4" />, color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/20", label: "Memória Curta" },
    long: { icon: <Database className="w-4 h-4" />, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20", label: "Memória Longa" },
    embedding: { icon: <Cpu className="w-4 h-4" />, color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/20", label: "Embedding" },
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Memória IA" subtitle="Gerenciamento de memória e embeddings" />
      <div className="flex-1 p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Total Memórias", value: "48,291", icon: <Brain className="w-5 h-5 text-[#D4729E]" />, color: "border-[#F7B6D2]" },
            { label: "Memória Curta", value: "1,247", icon: <Clock className="w-5 h-5 text-yellow-400" />, color: "border-yellow-500/20" },
            { label: "Memória Longa", value: "12,834", icon: <Database className="w-5 h-5 text-blue-400" />, color: "border-blue-500/20" },
            { label: "Embeddings/Vetores", value: "34,210", icon: <Cpu className="w-5 h-5 text-purple-400" />, color: "border-purple-500/20" },
          ].map((s) => (
            <div key={s.label} className={cn("card p-5 border", s.color)}>
              <div className="flex items-center gap-3 mb-3">{s.icon}</div>
              <p className="text-2xl font-bold text-[#111111]">{s.value}</p>
              <p className="text-xs text-[#1A1A1A] mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Vector space visualization */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#111111]">Espaço Vetorial de Embeddings</h3>
              <p className="text-xs text-[#1A1A1A]">Visualização de proximidade semântica</p>
            </div>
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-purple-400" />
              <span className="text-xs text-[#111111]">pgvector ativo</span>
            </div>
          </div>
          <div className="h-48 bg-[#F8F8F7] border border-[#ECECEC] rounded-xl relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,31,109,0.08)_0%,transparent_60%)] pointer-events-none" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_40%,rgba(168,85,247,0.08)_0%,transparent_60%)] pointer-events-none" />
            {Array.from({ length: 40 }, (_, i) => {
              const colors = ["#E88AB5", "#A855F7", "#4D9EFF", "#FFB800", "#00E5A0"];
              return (
                <div
                  key={i}
                  className="absolute w-2 h-2 rounded-full opacity-60"
                  style={{
                    left: `${10 + Math.random() * 80}%`,
                    top: `${10 + Math.random() * 80}%`,
                    background: colors[Math.floor(Math.random() * colors.length)],
                    boxShadow: `0 0 8px ${colors[Math.floor(Math.random() * colors.length)]}60`,
                  }}
                />
              );
            })}
            <div className="absolute bottom-3 left-3 flex items-center gap-3 text-xs text-[#1A1A1A]">
              {["Skincare", "Suplementos", "Anti-idade", "Preferências", "Comportamento"].map((tag, i) => (
                <div key={tag} className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full" style={{ background: ["#E88AB5", "#A855F7", "#4D9EFF", "#FFB800", "#00E5A0"][i] }} />
                  {tag}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Memory list */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1A1A1A]" />
              <input className="input-dark w-full pl-9" placeholder="Buscar memórias..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="flex bg-white border border-[#ECECEC] rounded-xl p-0.5">
              {(["all", "short", "long", "embedding"] as const).map((f) => (
                <button key={f} onClick={() => setFilter(f)} className={cn("px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize", filter === f ? "bg-[#E88AB5] text-white shadow-sm" : "text-[#1A1A1A] hover:text-[#111111]")}>
                  {f === "all" ? "Todas" : f === "short" ? "Curta" : f === "long" ? "Longa" : "Vetores"}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filtered.map((mem) => {
              const cfg = typeConfig[mem.type];
              return (
                <div key={mem.id} className="card p-5 hover:border-[#D9D9D9] transition-all">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center border", cfg.bg)}>
                        <span className={cfg.color}>{cfg.icon}</span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#111111]">{mem.clientName}</p>
                        <p className={cn("text-xs font-medium", cfg.color)}>{cfg.label}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {mem.emotion && (
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium"
                          style={{ background: `${getEmotionColor(mem.emotion)}15`, color: getEmotionColor(mem.emotion) }}>
                          {getEmotionEmoji(mem.emotion)} {mem.emotion}
                        </div>
                      )}
                      <span className="text-xs text-[#1A1A1A]">{timeAgo(mem.createdAt)}</span>
                    </div>
                  </div>

                  <p className="text-sm text-[#333333] mb-3 bg-[#F8F8F7] border border-[#ECECEC] rounded-xl px-4 py-3 leading-relaxed">
                    {mem.content}
                  </p>

                  <div className="flex items-center gap-2 flex-wrap">
                    {mem.tags.map((tag) => (
                      <span key={tag} className="text-xs bg-[#F3F3F2] text-[#1A1A1A] border border-[#D9D9D9] px-2 py-0.5 rounded-md">
                        #{tag}
                      </span>
                    ))}
                    {mem.expiresAt && (
                      <span className="text-xs text-yellow-400 ml-auto flex items-center gap-1">
                        <Zap className="w-3 h-3" />Expira em {timeAgo(mem.expiresAt)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
