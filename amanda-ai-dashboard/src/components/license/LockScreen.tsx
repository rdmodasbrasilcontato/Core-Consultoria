"use client";

import { useState } from "react";
import { Sparkles, Eye, EyeOff, Unlock, Loader2, X } from "lucide-react";
import { useLicense } from "@/contexts/LicenseContext";

export function LockScreen() {
  const { activate } = useLicense();
  const [key, setKey] = useState("");
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  const handleActivate = async () => {
    if (!key.trim() || status === "loading") return;
    setStatus("loading");
    const ok = await activate(key.trim());
    if (!ok) setStatus("error");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F8F8F7]">
      <div className="w-full max-w-md px-6">

        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#E88AB5] to-[#D4729E] flex items-center justify-center shadow-lg mb-4">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-[#111111] tracking-tight">Amanda AI</h1>
          <span className="text-sm text-[#E88AB5] font-semibold tracking-widest uppercase mt-0.5">White Label</span>
        </div>

        {/* Card */}
        <div className="bg-white border border-[#ECECEC] rounded-2xl p-8 shadow-sm">
          <div className="mb-6 text-center">
            <h2 className="text-lg font-bold text-[#111111] mb-1">Licença</h2>
            <p className="text-sm text-[#1A1A1A]">
              Insira a chave recebida no ato da compra para liberar o acesso ao painel.
            </p>
          </div>

          <div className="mb-5">
            <label className="text-sm font-semibold text-[#111111] mb-2 block font-mono">
              LICENSE_KEY
            </label>
            <div className="relative">
              <input
                className={`w-full px-4 py-3 rounded-xl border text-sm font-mono bg-[#F8F8F7] text-[#111111] outline-none transition-colors pr-12 ${
                  status === "error"
                    ? "border-red-400 focus:border-red-400"
                    : "border-[#ECECEC] focus:border-[#D4729E]"
                }`}
                type={show ? "text" : "password"}
                placeholder="AMND-XXXX-XXXX-XXXX"
                value={key}
                onChange={(e) => {
                  setKey(e.target.value);
                  if (status === "error") setStatus("idle");
                }}
                onKeyDown={(e) => e.key === "Enter" && handleActivate()}
                autoFocus
              />
              <button
                onClick={() => setShow(!show)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 hover:bg-[#ECECEC] rounded-lg transition-colors"
              >
                {show
                  ? <EyeOff className="w-4 h-4 text-[#1A1A1A]" />
                  : <Eye    className="w-4 h-4 text-[#1A1A1A]" />}
              </button>
            </div>
            {status === "error" && (
              <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
                <X className="w-3 h-3" /> Chave inválida. Verifique e tente novamente.
              </p>
            )}
          </div>

          <button
            onClick={handleActivate}
            disabled={!key.trim() || status === "loading"}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#E88AB5] to-[#D4729E] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status === "loading"
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Verificando...</>
              : <><Unlock  className="w-4 h-4" /> Ativar Dashboard</>}
          </button>
        </div>

        <p className="text-center text-xs text-[#1A1A1A] mt-6">
          Não tem uma chave?{" "}
          <span className="text-[#D4729E] font-semibold cursor-pointer hover:underline">
            Adquira sua licença
          </span>
        </p>
      </div>
    </div>
  );
}
