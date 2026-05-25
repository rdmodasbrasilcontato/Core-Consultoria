"use client";

import { useState } from "react";
import { Zap, CheckCircle2, RefreshCw, Activity, List, HardDrive, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function RedisCard() {
  const [status, setStatus] = useState<"connected" | "disconnected" | "testing">("connected");
  const [form, setForm] = useState({ redisUrl: "redis://••••••@host:6379" });
  const [showRedisUrl, setShowRedisUrl] = useState(false);

  const stats = { jobs: 47, queues: 8, memory: "124 MB" };

  const handleTest = () => {
    setStatus("testing");
    setTimeout(() => setStatus("connected"), 2000);
  };

  return (
    <div className="integration-card">
      <div className="absolute inset-0 bg-gradient-to-br from-red-500/3 to-transparent pointer-events-none" />
      <div className="relative">
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
              <Zap className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#000000]">Redis</h3>
              <p className="text-xs text-[#1A1A1A]">Cache, filas & sessões</p>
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
          <div className="grid grid-cols-3 gap-2 mb-5">
            {[
              { label: "Jobs ativos", value: stats.jobs, icon: <Activity className="w-3 h-3 text-red-400" /> },
              { label: "Filas", value: stats.queues, icon: <List className="w-3 h-3 text-orange-400" /> },
              { label: "Memória", value: stats.memory, icon: <HardDrive className="w-3 h-3 text-yellow-400" /> },
            ].map((s) => (
              <div key={s.label} className="bg-[#F8F8F7] rounded-lg p-2.5 border border-[#ECECEC] text-center">
                <div className="flex items-center gap-1 justify-center mb-1">{s.icon}<span className="text-xs font-bold text-[#111111]">{s.value}</span></div>
                <p className="text-xs text-[#1A1A1A]">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-3 mb-5">
          <div>
            <label className="text-sm font-semibold text-[#111111] mb-1 block font-mono">REDIS_URL</label>
            <div className="relative">
              <input
                className="input-dark w-full text-xs font-mono pr-9"
                type={showRedisUrl ? "text" : "password"}
                value={form.redisUrl}
                onChange={(e) => setForm({ ...form, redisUrl: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowRedisUrl(v => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#AAA] hover:text-[#555] transition-colors"
              >
                {showRedisUrl ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={handleTest} className="btn-primary text-xs flex items-center gap-1.5 flex-1 justify-center">
            {status === "testing" ? <><RefreshCw className="w-3 h-3 animate-spin" />Testando...</> : <><CheckCircle2 className="w-3 h-3" />Testar Conexão</>}
          </button>
          <button className="btn-secondary text-xs p-2">
            <RefreshCw className="w-3.5 h-3.5 text-[#111111]" />
          </button>
        </div>
      </div>
    </div>
  );
}
