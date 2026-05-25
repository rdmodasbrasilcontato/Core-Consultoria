"use client";

import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { useLicense } from "@/contexts/LicenseContext";
import {
  ShieldCheck, Key, Unlock, Lock, Check, X, Loader2,
  Eye, EyeOff, Crown, Zap, RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";

const FEATURES = [
  { label: "Disparos em massa",    plan: "basic" },
  { label: "Multi-atendentes",     plan: "basic" },
  { label: "Relatórios avançados", plan: "basic" },
  { label: "API externa",          plan: "pro"   },
  { label: "Marca personalizada",  plan: "pro"   },
];

export default function AdminPage() {
  const { license, activate, deactivate } = useLicense();

  const [newKey,  setNewKey]  = useState("");
  const [showKey, setShowKey] = useState(false);
  const [status,  setStatus]  = useState<"idle" | "loading" | "error">("idle");
  const [changing, setChanging] = useState(false);

  const handleActivate = async () => {
    if (!newKey.trim() || status === "loading") return;
    setStatus("loading");
    const ok = await activate(newKey.trim());
    if (ok) {
      setNewKey("");
      setChanging(false);
      setStatus("idle");
    } else {
      setStatus("error");
    }
  };

  const maskedKey = license
    ? license.key.slice(0, 8) + "••••••••" + license.key.slice(-4)
    : "";

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Admin" subtitle="Gerenciamento de licença white-label" />

      <div className="flex-1 p-6 max-w-2xl">

        {/* Status card */}
        <div className="card p-6 mb-6">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#000000]">Licença</h3>
                <p className="text-xs text-[#1A1A1A]">Pro Plan</p>
              </div>
            </div>
            <span className={cn(
              "flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border",
              license
                ? "bg-green-500/10 text-green-500 border-green-500/20"
                : "bg-zinc-100 text-zinc-500 border-zinc-200"
            )}>
              <span className={cn("w-1.5 h-1.5 rounded-full", license ? "bg-green-500 animate-pulse" : "bg-zinc-400")} />
              {license ? (license.plan === "pro" ? "Pro Ativo" : "Basic Ativo") : "Não ativado"}
            </span>
          </div>

          {license && !changing ? (
            <>
              {/* Active license info */}
              <div className="space-y-3 mb-6">
                <div className="flex items-center justify-between px-4 py-3 bg-[#F8F8F7] border border-[#ECECEC] rounded-xl">
                  <div className="flex items-center gap-2">
                    <Key className="w-4 h-4 text-[#1A1A1A]" />
                    <span className="text-xs text-[#1A1A1A] font-mono">LICENSE_KEY</span>
                  </div>
                  <span className="text-xs font-mono text-[#111111] font-semibold">{maskedKey}</span>
                </div>

                <div className="flex items-center justify-between px-4 py-3 bg-[#F8F8F7] border border-[#ECECEC] rounded-xl">
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-yellow-500" />
                    <span className="text-xs text-[#1A1A1A]">Plano</span>
                  </div>
                  <span className={cn(
                    "text-xs font-bold uppercase px-2 py-0.5 rounded",
                    license.plan === "pro"
                      ? "bg-yellow-400/15 text-yellow-600"
                      : "bg-blue-400/15 text-blue-600"
                  )}>
                    {license.plan}
                  </span>
                </div>

                <div className="flex items-center justify-between px-4 py-3 bg-[#F8F8F7] border border-[#ECECEC] rounded-xl">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[#1A1A1A]" />
                    <span className="text-xs text-[#1A1A1A]">Validade</span>
                  </div>
                  <span className="text-xs font-semibold text-[#111111]">até {license.expiresAt}</span>
                </div>
              </div>

              <button
                onClick={() => setChanging(true)}
                className="btn-secondary text-xs flex items-center gap-1.5"
              >
                <RefreshCw className="w-3 h-3" /> Trocar licença
              </button>
            </>
          ) : (
            <>
              {/* License key input */}
              <div className="mb-4">
                <label className="text-sm font-semibold text-[#111111] mb-2 block font-mono">
                  LICENSE_KEY
                </label>
                <div className="relative">
                  <input
                    className={cn(
                      "input-dark w-full text-sm font-mono pr-12 transition-colors",
                      status === "error" && "border-red-400/50"
                    )}
                    type={showKey ? "text" : "password"}
                    placeholder="AMND-XXXX-XXXX-XXXX"
                    value={newKey}
                    onChange={(e) => { setNewKey(e.target.value); if (status === "error") setStatus("idle"); }}
                    onKeyDown={(e) => e.key === "Enter" && handleActivate()}
                    autoFocus
                  />
                  <button
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 hover:bg-[#D9D9D9] rounded-lg transition-colors"
                  >
                    {showKey
                      ? <EyeOff className="w-4 h-4 text-[#1A1A1A]" />
                      : <Eye    className="w-4 h-4 text-[#1A1A1A]" />}
                  </button>
                </div>
                {status === "error" && (
                  <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                    <X className="w-3 h-3" /> Chave inválida. Verifique e tente novamente.
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleActivate}
                  disabled={!newKey.trim() || status === "loading"}
                  className="btn-primary text-xs flex items-center gap-1.5 flex-1 justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {status === "loading"
                    ? <><Loader2 className="w-3 h-3 animate-spin" /> Verificando...</>
                    : <><Unlock  className="w-3 h-3" /> Ativar Licença</>}
                </button>
                {changing && (
                  <button
                    onClick={() => { setChanging(false); setStatus("idle"); setNewKey(""); }}
                    className="btn-secondary text-xs px-3"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* Features */}
        <div className="card p-6">
          <h4 className="text-sm font-bold text-[#111111] mb-4">Funcionalidades do Plano</h4>
          <div className="space-y-2">
            {FEATURES.map((f) => {
              const unlocked = !!license && (license.plan === "pro" || f.plan === "basic");
              return (
                <div
                  key={f.label}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-4 py-2.5 border transition-colors",
                    unlocked ? "bg-green-500/5 border-green-500/15" : "bg-[#F8F8F7] border-[#ECECEC]"
                  )}
                >
                  <div className="flex items-center gap-2">
                    {unlocked
                      ? <Check className="w-3.5 h-3.5 text-green-500" />
                      : <Lock  className="w-3.5 h-3.5 text-zinc-400" />}
                    <span className={cn("text-sm", unlocked ? "text-[#111111]" : "text-zinc-400")}>
                      {f.label}
                    </span>
                  </div>
                  {f.plan === "pro" && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-yellow-400/15 text-yellow-600">
                      Pro
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
