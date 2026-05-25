"use client";

import { useState } from "react";
import { MessageCircle, Wifi, WifiOff, RefreshCw, Plus, Edit3, Trash2, QrCode, Send, Inbox, Clock, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

type Provider = "zapi" | "evolution" | "meta" | "ultramsg";

interface Instance {
  id: string;
  name: string;
  provider: Provider;
  phone?: string;
  status: "connected" | "disconnected" | "connecting";
  sent: number;
  received: number;
  uptime: number;
}

const providerConfig: Record<Provider, { name: string; color: string }> = {
  zapi: { name: "Z-API", color: "#25D366" },
  evolution: { name: "Evolution API", color: "#00A884" },
  meta: { name: "Meta Cloud", color: "#0866FF" },
  ultramsg: { name: "UltraMsg", color: "#128C7E" },
};

export function WhatsAppCard() {
  const [instances, setInstances] = useState<Instance[]>([
    {
      id: "inst-1",
      name: "Principal",
      provider: "zapi",
      phone: "+55 11 99999-0000",
      status: "connected",
      sent: 12847,
      received: 9234,
      uptime: 99.8,
    },
    {
      id: "inst-2",
      name: "Suporte",
      provider: "evolution",
      status: "disconnected",
      sent: 0,
      received: 0,
      uptime: 0,
    },
  ]);
  const [showForm, setShowForm] = useState(false);
  const [showQR, setShowQR] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", provider: "zapi" as Provider, instanceId: "", token: "", clientToken: "", baseUrl: "" });
  const [showToken, setShowToken] = useState(false);
  const [showClientToken, setShowClientToken] = useState(false);

  const handleConnect = async (id: string) => {
    setConnecting(id);
    setShowQR(id);
    setTimeout(() => {
      setInstances((prev) => prev.map((i) => i.id === id ? { ...i, status: "connected", phone: "+55 11 98765-4321" } : i));
      setConnecting(null);
      setShowQR(null);
    }, 4000);
  };

  const handleDisconnect = (id: string) => {
    setInstances((prev) => prev.map((i) => i.id === id ? { ...i, status: "disconnected", phone: undefined } : i));
  };

  return (
    <div className="card p-6">
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#25D366]/10 border border-[#25D366]/20 flex items-center justify-center">
            <MessageCircle className="w-6 h-6 text-[#25D366]" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-[#000000]">WhatsApp APIs</h3>
            <p className="text-sm text-[#333333] mt-0.5">Gerencie múltiplos números e sessões</p>
          </div>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 btn-primary text-sm"
        >
          <Plus className="w-4 h-4" />
          Nova Instância
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <div className="bg-[#F8F8F7] border border-[#ECECEC] rounded-2xl p-5 mb-6 space-y-4">
          <h4 className="text-base font-bold text-[#000000]">Nova Instância WhatsApp</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-semibold text-[#111111] mb-1.5 block">Nome</label>
              <input className="input-dark w-full" placeholder="Ex: Principal" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-semibold text-[#111111] mb-1.5 block">Provider</label>
              <select className="input-dark w-full" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value as Provider })}>
                {Object.entries(providerConfig).map(([k, v]) => (
                  <option key={k} value={k}>{v.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-semibold text-[#111111] mb-1.5 block">Instance ID</label>
              <input className="input-dark w-full" placeholder="ID da instância" value={form.instanceId} onChange={(e) => setForm({ ...form, instanceId: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-semibold text-[#111111] mb-1.5 block">Token</label>
              <div className="relative">
                <input
                  className="input-dark w-full pr-9"
                  type={showToken ? "text" : "password"}
                  placeholder="••••••••"
                  value={form.token}
                  onChange={(e) => setForm({ ...form, token: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowToken(v => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#AAA] hover:text-[#555] transition-colors"
                >
                  {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-sm font-semibold text-[#111111] mb-1.5 block">Client Token</label>
              <div className="relative">
                <input
                  className="input-dark w-full pr-9"
                  type={showClientToken ? "text" : "password"}
                  placeholder="••••••••"
                  value={form.clientToken}
                  onChange={(e) => setForm({ ...form, clientToken: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowClientToken(v => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#AAA] hover:text-[#555] transition-colors"
                >
                  {showClientToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-sm font-semibold text-[#111111] mb-1.5 block">Base URL</label>
              <input className="input-dark w-full" placeholder="https://api.z-api.io" value={form.baseUrl} onChange={(e) => setForm({ ...form, baseUrl: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button className="btn-primary text-sm flex-1" onClick={() => {
              setInstances([...instances, { id: `inst-${Date.now()}`, name: form.name || "Nova Instância", provider: form.provider, status: "disconnected", sent: 0, received: 0, uptime: 0 }]);
              setShowForm(false);
            }}>Salvar Instância</button>
            <button className="btn-secondary text-sm" onClick={() => setShowForm(false)}>Cancelar</button>
          </div>
        </div>
      )}

      {/* Instances */}
      <div className="grid grid-cols-2 gap-4">
        {instances.map((inst) => (
          <div key={inst.id} className={cn(
            "bg-[#F8F8F7] border rounded-2xl p-5 relative overflow-hidden transition-all duration-300",
            inst.status === "connected" ? "border-[#1A3A25]" : "border-[#ECECEC]"
          )}>
            {inst.status === "connected" && (
              <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#25D366] to-transparent" />
            )}

            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: `${providerConfig[inst.provider].color}20` }}>
                  <MessageCircle className="w-4 h-4" style={{ color: providerConfig[inst.provider].color }} />
                </div>
                <div>
                  <p className="text-base font-bold text-[#000000]">{inst.name}</p>
                  <p className="text-sm font-semibold" style={{ color: providerConfig[inst.provider].color }}>
                    {providerConfig[inst.provider].name}
                  </p>
                </div>
              </div>
              <div className={cn("flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-semibold",
                inst.status === "connected" ? "bg-green-500/10 text-green-400 border border-green-500/20" :
                inst.status === "connecting" ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20" :
                "bg-zinc-700/30 text-[#1A1A1A] border border-zinc-700/30"
              )}>
                <span className={cn("w-1.5 h-1.5 rounded-full",
                  inst.status === "connected" ? "bg-green-400 animate-pulse shadow-[0_0_4px_rgba(74,222,128,0.8)]" :
                  inst.status === "connecting" ? "bg-yellow-400 animate-pulse" : "bg-zinc-600"
                )} />
                {inst.status === "connected" ? "Online" : inst.status === "connecting" ? "Conectando..." : "Offline"}
              </div>
            </div>

            {/* QR Code Modal */}
            {showQR === inst.id && (
              <div className="bg-white border border-[#D9D9D9] rounded-xl p-4 mb-4 text-center">
                <div className="flex items-center gap-2 justify-center mb-3">
                  <QrCode className="w-4 h-4 text-[#25D366]" />
                  <span className="text-xs font-medium text-[#333333]">Escaneie o QR Code</span>
                </div>
                <div className="w-32 h-32 mx-auto bg-white rounded-xl flex items-center justify-center mb-3">
                  <div className="w-28 h-28 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0id2hpdGUiLz48cmVjdCB4PSIxMCIgeT0iMTAiIHdpZHRoPSIzMCIgaGVpZ2h0PSIzMCIgZmlsbD0iYmxhY2siLz48cmVjdCB4PSI2MCIgeT0iMTAiIHdpZHRoPSIzMCIgaGVpZ2h0PSIzMCIgZmlsbD0iYmxhY2siLz48cmVjdCB4PSIxMCIgeT0iNjAiIHdpZHRoPSIzMCIgaGVpZ2h0PSIzMCIgZmlsbD0iYmxhY2siLz48cmVjdCB4PSI0NSIgeT0iNDUiIHdpZHRoPSIxMCIgaGVpZ2h0PSIxMCIgZmlsbD0iYmxhY2siLz48L3N2Zz4=')] bg-contain bg-no-repeat bg-center" />
                </div>
                <div className="flex items-center gap-1.5 justify-center">
                  <RefreshCw className="w-3 h-3 text-[#1A1A1A] animate-spin" />
                  <span className="text-xs text-[#1A1A1A]">Aguardando leitura...</span>
                </div>
              </div>
            )}

            {/* Stats */}
            {inst.status === "connected" && (
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="text-center">
                  <div className="flex items-center gap-1 justify-center mb-1">
                    <Send className="w-3 h-3 text-[#D4729E]" />
                    <span className="text-xs font-bold text-[#111111]">{inst.sent.toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-[#1A1A1A]">Enviadas</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center gap-1 justify-center mb-1">
                    <Inbox className="w-3 h-3 text-blue-400" />
                    <span className="text-xs font-bold text-[#111111]">{inst.received.toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-[#1A1A1A]">Recebidas</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center gap-1 justify-center mb-1">
                    <Clock className="w-3 h-3 text-green-400" />
                    <span className="text-xs font-bold text-green-400">{inst.uptime}%</span>
                  </div>
                  <p className="text-xs text-[#1A1A1A]">Uptime</p>
                </div>
              </div>
            )}

            {inst.phone && (
              <p className="text-xs text-[#111111] mb-4 font-mono">{inst.phone}</p>
            )}

            {/* Actions */}
            <div className="flex gap-2">
              {inst.status === "connected" ? (
                <>
                  <button onClick={() => handleConnect(inst.id)} className="btn-secondary text-xs flex items-center gap-1.5 flex-1 justify-center">
                    <RefreshCw className="w-3 h-3" />
                    Reconectar
                  </button>
                  <button className="btn-secondary text-xs p-2">
                    <Edit3 className="w-3.5 h-3.5 text-[#111111]" />
                  </button>
                  <button onClick={() => setInstances((prev) => prev.filter((i) => i.id !== inst.id))} className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center hover:bg-red-500/20 transition-colors">
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => handleConnect(inst.id)} className="btn-primary text-xs flex items-center gap-1.5 flex-1 justify-center" disabled={connecting === inst.id}>
                    {connecting === inst.id ? (
                      <><RefreshCw className="w-3 h-3 animate-spin" />Conectando...</>
                    ) : (
                      <><Wifi className="w-3 h-3" />Conectar</>
                    )}
                  </button>
                  <button className="btn-secondary text-xs p-2">
                    <Edit3 className="w-3.5 h-3.5 text-[#111111]" />
                  </button>
                  <button onClick={() => setInstances((prev) => prev.filter((i) => i.id !== inst.id))} className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center hover:bg-red-500/20 transition-colors">
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
