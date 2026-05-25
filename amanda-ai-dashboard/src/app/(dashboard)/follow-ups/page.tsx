"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { Header } from "@/components/layout/Header";
import { cn } from "@/lib/utils";
import {
  Clock, Plus, Send, CheckCircle2, XCircle, AlertCircle, RefreshCw,
  AlertTriangle, Shield, Brain, Play, Ban, Pause,
  Info, Coffee,
  UserX, BarChart3, Loader2, Calendar, Settings, Users, X,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────
type EtapaFollowup = string; // agora dinâmico, não mais enum fixo
type TipoFollowup  = "reativacao"|"abandono"|"pos_venda"|"engajamento"|"carrinho"|"loop_mensal";
type StatusFU      = "pendente"|"enviado"|"cancelado"|"falhou"|"pausado";

interface ClienteRow {
  id: string; nome: string|null; nome_preferido: string|null;
  telefone: string; nivel_engajamento: string; temperatura_lead: number;
  etapa_funil: string; emocao_recorrente: string|null; opt_out: boolean;
  followup_pausado: boolean; status: string;
}

interface FollowUpRow {
  id: string; tipo: TipoFollowup; etapa: EtapaFollowup;
  mensagem_gerada: string|null; contexto_utilizado: Record<string,unknown>;
  status: StatusFU; motivo_cancelamento: string|null; opt_out: boolean;
  agendado_para: string; enviado_em: string|null; tentativas: number;
  criado_em: string; atualizado_em: string;
  clientes: ClienteRow | null;
}

// ── Configs ─────────────────────────────────────────────────
const ETAPAS: Record<EtapaFollowup, { label:string; color:string; responseRate:number }> = {
  "20_min":  { label:"20 min",  color:"#E88AB5", responseRate:23 },
  "3_horas": { label:"3 horas", color:"#F7B6D2", responseRate:18 },
  "8_horas": { label:"8 horas", color:"#FF6B35", responseRate:12 },
  "1_dia":   { label:"1 dia",   color:"#FFB800", responseRate:9  },
  "3_dias":  { label:"3 dias",  color:"#A855F7", responseRate:7  },
  "7_dias":  { label:"7 dias",  color:"#4D9EFF", responseRate:5  },
  "15_dias": { label:"15 dias", color:"#00E5A0", responseRate:4  },
  "30_dias": { label:"30 dias", color:"#888888", responseRate:3  },
};
const ETAPA_SEQ: EtapaFollowup[] = ["20_min","3_horas","8_horas","1_dia","3_dias","7_dias","15_dias","30_dias"];

const TIPOS: Record<TipoFollowup, { label:string; color:string; bg:string }> = {
  reativacao:  { label:"Reativação",  color:"#E88AB5", bg:"bg-[#E88AB5]/10 border-[#E88AB5]/25" },
  abandono:    { label:"Abandono",    color:"#FF6B35", bg:"bg-[#FF6B35]/10 border-[#FF6B35]/25" },
  pos_venda:   { label:"Pós-Venda",   color:"#00E5A0", bg:"bg-[#00E5A0]/10 border-[#00E5A0]/25" },
  engajamento: { label:"Engajamento", color:"#4D9EFF", bg:"bg-[#4D9EFF]/10 border-[#4D9EFF]/25" },
  carrinho:    { label:"Carrinho",    color:"#FFB800", bg:"bg-[#FFB800]/10 border-[#FFB800]/25" },
  loop_mensal: { label:"Loop Mensal", color:"#A855F7", bg:"bg-[#A855F7]/10 border-[#A855F7]/25" },
};

const STATUS_CFG: Record<StatusFU, { icon:React.ReactNode; color:string; bg:string; label:string }> = {
  pendente:  { icon:<Clock className="w-3.5 h-3.5"/>,       color:"text-yellow-600", bg:"bg-yellow-50 border-yellow-200",  label:"Pendente"  },
  enviado:   { icon:<Send className="w-3.5 h-3.5"/>,         color:"text-blue-600",   bg:"bg-blue-50 border-blue-200",      label:"Enviado"   },
  falhou:    { icon:<XCircle className="w-3.5 h-3.5"/>,      color:"text-red-500",    bg:"bg-red-50 border-red-200",        label:"Falhou"    },
  cancelado: { icon:<Ban className="w-3.5 h-3.5"/>,          color:"text-[#888]",     bg:"bg-zinc-50 border-zinc-200",      label:"Cancelado" },
  pausado:   { icon:<Pause className="w-3.5 h-3.5"/>,        color:"text-orange-500", bg:"bg-orange-50 border-orange-200",  label:"Pausado"   },
};

const FUNIL_LABEL: Record<string,string> = { topo:"Topo", meio:"Meio", fundo:"Fundo", cliente:"Cliente", recompra:"Recompra" };

function tempColor(score: number) {
  if (score >= 80) return "#E88AB5";
  if (score >= 60) return "#FF6B35";
  if (score >= 40) return "#FFB800";
  if (score >= 20) return "#4D9EFF";
  return "#888888";
}

function relTime(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  const abs = Math.abs(diff), past = diff < 0;
  const m = Math.floor(abs/60000), h = Math.floor(abs/3600000), d = Math.floor(abs/86400000);
  if (m < 60) return past ? `há ${m}min` : `em ${m}min`;
  if (h < 24) return past ? `há ${h}h` : `em ${h}h`;
  return past ? `há ${d}d` : `em ${d}d`;
}

function isUrgent(fu: FollowUpRow) {
  if (fu.status !== "pendente") return false;
  const diff = new Date(fu.agendado_para).getTime() - Date.now();
  return diff > 0 && diff < 30 * 60 * 1000;
}


function clientName(c: ClienteRow | null) {
  if (!c) return "—";
  return c.nome_preferido ?? c.nome ?? c.telefone;
}

// ── New Follow-up Modal ───────────────────────────────────
function NewFollowUpModal({ onClose, onCreated }: { onClose: ()=>void; onCreated: ()=>void }) {
  const [tipo, setTipo] = useState<TipoFollowup>("reativacao");
  const [agendadoPara, setAgendadoPara] = useState(
    new Date(Date.now() + 20*60*1000).toISOString().slice(0,16)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate() {
    if (!agendadoPara) { setError("Informe a data de envio"); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/followups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipo, agendado_para: new Date(agendadoPara).toISOString() }),
      });
      if (!res.ok) { const e = await res.json(); setError(e.error ?? "Erro"); return; }
      onCreated();
      onClose();
    } catch { setError("Erro de conexão"); }
    finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111]">Novo Follow-up</h2>
          <button onClick={onClose} className="text-[#888] hover:text-[#111] text-lg">✕</button>
        </div>
        {error && <p className="text-xs text-red-500 bg-red-50 p-2 rounded-lg">{error}</p>}
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-[#555] mb-1 block">Tipo</label>
            <select value={tipo} onChange={e=>setTipo(e.target.value as TipoFollowup)}
              className="w-full px-3 py-2.5 border border-[#ECECEC] rounded-xl text-sm focus:outline-none focus:border-[#E88AB5]">
              {(Object.keys(TIPOS) as TipoFollowup[]).map(t => (
                <option key={t} value={t}>{TIPOS[t].label}</option>
              ))}
            </select>
            <p className="text-[10px] text-[#AAA] mt-1">O follow-up será enviado a todos os clientes desse tipo na data abaixo.</p>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#555] mb-1 block">Data de envio *</label>
            <input type="datetime-local" value={agendadoPara} onChange={e=>setAgendadoPara(e.target.value)}
              className="w-full px-3 py-2.5 border border-[#ECECEC] rounded-xl text-sm focus:outline-none focus:border-[#E88AB5]" />
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="flex-1 py-2.5 border border-[#ECECEC] rounded-xl text-sm font-semibold text-[#555] hover:bg-[#F3F3F2]">Cancelar</button>
          <button onClick={handleCreate} disabled={saving}
            className="flex-1 py-2.5 bg-gradient-to-r from-[#E88AB5] to-[#D4729E] text-white text-sm font-bold rounded-xl hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <CheckCircle2 className="w-4 h-4"/>}
            Agendar
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Reschedule Modal ──────────────────────────────────────
function RescheduleModal({ fu, onClose, onDone }: { fu: FollowUpRow; onClose: ()=>void; onDone: ()=>void }) {
  const [agendadoPara, setAgendadoPara] = useState(
    new Date(Date.now() + 3600000).toISOString().slice(0,16)
  );
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    await fetch(`/api/followups/${fu.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reagendar", agendado_para: new Date(agendadoPara).toISOString() }),
    });
    setSaving(false);
    onDone();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111]">Reagendar Follow-up</h2>
          <button onClick={onClose} className="text-[#888] hover:text-[#111]">✕</button>
        </div>
        <p className="text-xs text-[#888]">Cliente: <strong className="text-[#111]">{clientName(fu.clientes)}</strong></p>
        <div>
          <label className="text-xs font-semibold text-[#555] mb-1 block">Nova data e hora</label>
          <input type="datetime-local" value={agendadoPara} onChange={e=>setAgendadoPara(e.target.value)}
            className="w-full px-3 py-2.5 border border-[#ECECEC] rounded-xl text-sm focus:outline-none focus:border-[#E88AB5]" />
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-[#ECECEC] rounded-xl text-sm font-semibold text-[#555] hover:bg-[#F3F3F2]">Cancelar</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-2.5 bg-[#E88AB5] text-white text-sm font-bold rounded-xl hover:bg-[#D4729E] flex items-center justify-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Calendar className="w-4 h-4"/>}
            Reagendar
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Tipos de sequência ────────────────────────────────────
interface FollowupSchedule {
  steps: number[];          // intervalos em dias entre cada passo
  loop_days: number | null; // null=sem loop | 7 | 14 | 28 | 30
}

const LOOP_OPTIONS: { value: number | null; label: string; sub: string }[] = [
  { value: null, label: "Sem loop",          sub: "Para após o último passo"         },
  { value: 7,    label: "Semanal",           sub: "Repete a cada 7 dias"             },
  { value: 15,   label: "Quinzenal",         sub: "Repete a cada 15 dias"            },
  { value: 30,   label: "Mensal",            sub: "Repete a cada 30 dias"            },
];

// ── Tipo para datas de campanha (legado) ──────────────────
interface CampaignDate {
  id?: string;
  scheduled_at: string; // ISO string
  label: string;
  ativo: boolean;
}

// ── Modal de sequência por intervalos ─────────────────────
function GerenciarSequenciaModal({
  schedule, loading, saving, saveMsg, onClose, onSave, onRefresh,
}: {
  schedule: FollowupSchedule;
  loading: boolean;
  saving: boolean;
  saveMsg: string | null;
  onClose: () => void;
  onSave: (s: FollowupSchedule) => void;
  onRefresh: () => void;
}) {
  const [steps, setSteps]       = useState<number[]>([]);
  const [loopDays, setLoopDays] = useState<number | null>(null);
  const [newDay, setNewDay]     = useState<string>("1");

  useEffect(() => {
    setSteps(schedule.steps ?? []);
    setLoopDays(schedule.loop_days ?? null);
  }, [schedule]);

  function updateStep(idx: number, val: string) {
    const n = Math.min(30, Math.max(1, parseInt(val) || 1));
    setSteps(prev => prev.map((s, i) => i === idx ? n : s));
  }

  function removeStep(idx: number) {
    setSteps(prev => prev.filter((_, i) => i !== idx));
  }

  function addStep() {
    const n = Math.min(30, Math.max(1, parseInt(newDay) || 1));
    setSteps(prev => [...prev, n]);
    setNewDay("1");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col" style={{ maxHeight: "92vh" }}>

        {/* Header */}
        <div className="flex items-center gap-3 p-5 border-b border-[#ECECEC]">
          <Calendar className="w-5 h-5 text-[#E88AB5] flex-shrink-0"/>
          <div className="flex-1">
            <h2 className="text-base font-bold text-[#111]">Sequência de Envio</h2>
            <p className="text-xs text-[#888]">Defina os intervalos em dias e o loop após a sequência.</p>
          </div>
          <button onClick={onRefresh} disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-[#ECECEC] rounded-xl text-xs font-semibold text-[#555] hover:bg-[#F3F3F2] disabled:opacity-50">
            <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")}/>Atualizar
          </button>
          <button onClick={onClose} className="text-[#888] hover:text-[#111] text-xl leading-none ml-1">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading && <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 text-[#E88AB5] animate-spin"/></div>}

          {!loading && (<>
            {/* Passos da sequência */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-5 h-5 rounded-full bg-[#E88AB5] flex items-center justify-center flex-shrink-0">
                  <span className="text-[9px] font-bold text-white">1</span>
                </div>
                <p className="text-xs font-bold text-[#111] uppercase tracking-wide">Sequência de passos</p>
                <span className="text-[10px] text-[#AAA] ml-auto">{steps.length} passo{steps.length !== 1 ? "s" : ""}</span>
              </div>

              {/* Linha do tempo visual */}
              {steps.length > 0 && (
                <div className="flex items-center gap-1 mb-3 overflow-x-auto pb-1">
                  <span className="text-[10px] text-[#888] whitespace-nowrap flex-shrink-0">Início</span>
                  {steps.map((d, i) => (
                    <div key={i} className="flex items-center gap-1 flex-shrink-0">
                      <div className="h-px w-6 bg-[#E88AB5]"/>
                      <span className="text-[10px] font-bold text-[#E88AB5] bg-[#FFF0F7] border border-[#E88AB5]/30 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                        +{d}d
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                {steps.map((d, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 border border-[#ECECEC] rounded-xl bg-[#FAFAF9]">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#E88AB5] to-[#D4729E] flex items-center justify-center text-[9px] font-bold text-white flex-shrink-0">
                      {i + 1}
                    </div>
                    <span className="text-xs text-[#888]">Após</span>
                    <input
                      type="number" min={1} max={30}
                      value={d}
                      onChange={e => updateStep(i, e.target.value)}
                      className="w-16 px-2 py-1.5 border border-[#ECECEC] rounded-lg text-sm font-bold text-center focus:outline-none focus:border-[#E88AB5]"
                    />
                    <span className="text-xs text-[#888] flex-1">dia{d !== 1 ? "s" : ""}</span>
                    <button onClick={() => removeStep(i)}
                      className="p-1 rounded-lg hover:bg-red-50 text-[#CCC] hover:text-red-400 transition-colors">
                      <XCircle className="w-4 h-4"/>
                    </button>
                  </div>
                ))}
              </div>

              {/* Adicionar passo */}
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-[#888]">Adicionar passo após</span>
                <input
                  type="number" min={1} max={30}
                  value={newDay}
                  onChange={e => setNewDay(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") addStep(); }}
                  className="w-16 px-2 py-1.5 border border-[#ECECEC] rounded-lg text-sm font-bold text-center focus:outline-none focus:border-[#E88AB5]"
                />
                <span className="text-xs text-[#888]">dia{parseInt(newDay) !== 1 ? "s" : ""}</span>
                <button onClick={addStep}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#E88AB5] text-white text-xs font-bold rounded-lg hover:bg-[#D4729E] transition-colors">
                  <Plus className="w-3.5 h-3.5"/>Adicionar
                </button>
              </div>
            </div>

            {/* Loop infinito */}
            <div className="border-t border-[#ECECEC] pt-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-5 h-5 rounded-full bg-[#A855F7] flex items-center justify-center flex-shrink-0">
                  <span className="text-[9px] font-bold text-white">∞</span>
                </div>
                <p className="text-xs font-bold text-[#111] uppercase tracking-wide">Loop infinito</p>
                <span className="text-[10px] text-[#AAA] ml-auto">após completar a sequência</span>
              </div>
              <div className="space-y-2">
                {LOOP_OPTIONS.map(opt => (
                  <button key={String(opt.value)} onClick={() => setLoopDays(opt.value)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left",
                      loopDays === opt.value
                        ? "border-[#A855F7] bg-purple-50"
                        : "border-[#ECECEC] hover:border-[#DDD] bg-white"
                    )}>
                    <div className={cn(
                      "w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center",
                      loopDays === opt.value ? "border-[#A855F7]" : "border-[#CCC]"
                    )}>
                      {loopDays === opt.value && <div className="w-2 h-2 rounded-full bg-[#A855F7]"/>}
                    </div>
                    <div>
                      <p className={cn("text-xs font-bold", loopDays === opt.value ? "text-[#A855F7]" : "text-[#111]")}>
                        {opt.label}
                        {opt.value && <span className="font-normal text-[#888] ml-1">({opt.value} dias)</span>}
                      </p>
                      <p className="text-[10px] text-[#AAA]">{opt.sub}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>)}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-[#ECECEC] space-y-3">
          {saveMsg && (
            <p className={cn("text-xs font-semibold text-center", saveMsg.startsWith("✓") ? "text-[#00E5A0]" : "text-red-500")}>
              {saveMsg}
            </p>
          )}
          <div className="flex gap-3">
            <button onClick={onClose}
              className="flex-1 py-2.5 border border-[#ECECEC] rounded-xl text-sm font-semibold text-[#555] hover:bg-[#F3F3F2]">
              Cancelar
            </button>
            <button onClick={() => onSave({ steps, loop_days: loopDays })} disabled={saving || loading}
              className="flex-1 py-2.5 bg-gradient-to-r from-[#E88AB5] to-[#D4729E] text-white text-sm font-bold rounded-xl hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <CheckCircle2 className="w-4 h-4"/>}
              {saving ? "Salvando..." : "Salvar Sequência"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────
export default function FollowUpsPage() {
  const [followUps, setFollowUps]       = useState<FollowUpRow[]>([]);
  const [loading, setLoading]           = useState(true);
  const [expandedId, setExpandedId]     = useState<string|null>(null);
  const [showNew, setShowNew]           = useState(false);
  const [reschedule, setReschedule]     = useState<FollowUpRow|null>(null);
  const [actionLoading, setActionLoading] = useState<string|null>(null);
  const [schedule, setSchedule]         = useState<FollowupSchedule>({ steps: [], loop_days: null });
  const [seqLoading, setSeqLoading]     = useState(true);
  const [seqSaving, setSeqSaving]       = useState(false);
  const [showSeqEdit, setShowSeqEdit]   = useState(false);
  const [seqSaveMsg, setSeqSaveMsg]     = useState<string|null>(null);
  const [globalPausado, setGlobalPausado] = useState(false);
  const [globalPauseLoading, setGlobalPauseLoading] = useState(false);
  const [pauseClientLoading, setPauseClientLoading] = useState<string|null>(null);
  const [handoffAtivo, setHandoffAtivo] = useState(false);
  const [handoffLoading, setHandoffLoading] = useState(false);
  const [optoutKeywords, setOptoutKeywords] = useState<string[]>([]);
  const [optoutInput, setOptoutInput] = useState("");
  const [optoutSaving, setOptoutSaving] = useState(false);
  const [optoutSaved, setOptoutSaved] = useState(false);

  const loadSchedule = useCallback(async () => {
    setSeqLoading(true);
    try {
      const res  = await fetch("/api/followup-schedule");
      const json = await res.json();
      setSchedule(json.schedule ?? { steps: [], loop_days: null });
    } catch { /* silent */ }
    finally { setSeqLoading(false); }
  }, []);

  useEffect(() => { loadSchedule(); }, [loadSchedule]);

  async function saveSchedule(s: FollowupSchedule) {
    setSeqSaving(true);
    setSeqSaveMsg(null);
    try {
      const res = await fetch("/api/followup-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schedule: s }),
      });
      const json = await res.json();
      if (!res.ok) { setSeqSaveMsg(json.error ?? "Erro ao salvar"); return; }
      setSchedule(json.schedule ?? s);
      setSeqSaveMsg("✓ Sequência salva! Amanda usará os novos intervalos.");
      setTimeout(() => { setShowSeqEdit(false); setSeqSaveMsg(null); }, 2000);
    } catch { setSeqSaveMsg("Erro de conexão"); }
    finally { setSeqSaving(false); }
  }

  // Load global pause + handoff + optout keywords on mount
  useEffect(() => {
    fetch("/api/followup-pause/global")
      .then(r => r.json())
      .then(d => setGlobalPausado(d.pausado ?? false))
      .catch(() => {});
    fetch("/api/handoff-mode")
      .then(r => r.json())
      .then(d => setHandoffAtivo(d.ativo ?? false))
      .catch(() => {});
    fetch("/api/optout-keywords")
      .then(r => r.json())
      .then(d => setOptoutKeywords(d.keywords ?? []))
      .catch(() => {});
  }, []);

  async function saveOptoutKeywords(keywords: string[]) {
    setOptoutSaving(true);
    try {
      const res = await fetch("/api/optout-keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keywords }),
      });
      if (res.ok) {
        setOptoutKeywords(keywords);
        setOptoutSaved(true);
        setTimeout(() => setOptoutSaved(false), 2000);
      }
    } catch { /* silent */ }
    finally { setOptoutSaving(false); }
  }

  function addOptoutKeyword() {
    const word = optoutInput.trim().toUpperCase();
    if (!word || optoutKeywords.includes(word)) { setOptoutInput(""); return; }
    const next = [...optoutKeywords, word];
    setOptoutKeywords(next);
    setOptoutInput("");
    saveOptoutKeywords(next);
  }

  function removeOptoutKeyword(word: string) {
    const next = optoutKeywords.filter(k => k !== word);
    saveOptoutKeywords(next);
  }

  async function toggleHandoff() {
    setHandoffLoading(true);
    try {
      const next = !handoffAtivo;
      const res = await fetch("/api/handoff-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ativo: next }),
      });
      if (res.ok) setHandoffAtivo(next);
    } catch { /* silent */ }
    finally { setHandoffLoading(false); }
  }

  async function toggleGlobalPause() {
    setGlobalPauseLoading(true);
    try {
      const next = !globalPausado;
      const res = await fetch("/api/followup-pause/global", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pausado: next }),
      });
      if (res.ok) setGlobalPausado(next);
    } catch { /* silent */ }
    finally { setGlobalPauseLoading(false); }
  }

  async function toggleClientePause(clienteId: string, currentPausado: boolean) {
    setPauseClientLoading(clienteId);
    try {
      const next = !currentPausado;
      await fetch(`/api/followup-pause/cliente/${clienteId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pausado: next }),
      });
      await loadFollowUps();
    } catch { /* silent */ }
    finally { setPauseClientLoading(null); }
  }

  const loadFollowUps = useCallback(async () => {
    try {
      const res = await fetch("/api/followups?limit=100");
      const json = await res.json();
      setFollowUps(json.data ?? []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    loadFollowUps();
    const interval = setInterval(loadFollowUps, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, [loadFollowUps]);

  async function handleAction(fu: FollowUpRow, action: string) {
    setActionLoading(fu.id + action);
    try {
      await fetch(`/api/followups/${fu.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      await loadFollowUps();
    } finally {
      setActionLoading(null);
    }
  }

  const counts = useMemo(() => {
    const c: Record<string,number> = { todos: followUps.length };
    followUps.forEach(fu => { c[fu.status] = (c[fu.status]??0)+1; });
    return c;
  }, [followUps]);

  const urgentCount  = followUps.filter(isUrgent).length;
  const handoffCount = followUps.filter(fu => fu.status === "pausado").length;

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header title="Follow-ups" subtitle="Motor de reativação inteligente — Amanda AI" />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 text-[#E88AB5] animate-spin" />
            <p className="text-sm text-[#888]">Conectando ao Supabase...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      {showNew && <NewFollowUpModal onClose={()=>setShowNew(false)} onCreated={loadFollowUps} />}
      {reschedule && <RescheduleModal fu={reschedule} onClose={()=>setReschedule(null)} onDone={loadFollowUps} />}
      {showSeqEdit && (
        <GerenciarSequenciaModal
          schedule={schedule}
          loading={seqLoading}
          saving={seqSaving}
          saveMsg={seqSaveMsg}
          onClose={()=>{ setShowSeqEdit(false); setSeqSaveMsg(null); }}
          onSave={saveSchedule}
          onRefresh={loadSchedule}
        />
      )}

      <Header title="Follow-ups" subtitle={`Motor de reativação — ${followUps.length} registros no banco`} />

      <div className="flex-1 p-6 space-y-5">
        {/* Stats */}
        <div className="grid grid-cols-6 gap-3">
          {[
            { label:"Total",          value:String(followUps.length),            color:"text-[#111]",      dot:null },
            { label:"Pendentes",      value:String(counts["pendente"]??0),        color:"text-yellow-600",  dot:"#FFB800" },
            { label:"Enviados",       value:String(counts["enviado"]??0),          color:"text-blue-600",    dot:"#4D9EFF" },
            { label:"Falharam",       value:String(counts["falhou"]??0),           color:"text-red-500",     dot:"#FF4444" },
            { label:"Cancelados",     value:String(counts["cancelado"]??0),        color:"text-[#888]",      dot:"#AAAAAA" },
            { label:"Pausados",       value:String(counts["pausado"]??0),          color:"text-orange-500",  dot:"#FF6B35" },
          ].map(s => (
            <div key={s.label} className="card p-4">
              <div className="flex items-center gap-2 mb-1">
                {s.dot && <span className="w-2 h-2 rounded-full" style={{ background: s.dot }} />}
                <p className={cn("text-xl font-bold", s.color)}>{s.value}</p>
              </div>
              <p className="text-xs text-[#888] font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Global pause banner */}
        {globalPausado && (
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-2xl">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse flex-shrink-0"/>
            <div className="flex-1">
              <p className="text-sm font-bold text-red-700">Follow-ups globalmente pausados</p>
              <p className="text-xs text-red-500">Amanda não enviará nenhum follow-up enquanto estiver pausado.</p>
            </div>
            <button onClick={toggleGlobalPause} disabled={globalPauseLoading}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-xl hover:bg-red-700 disabled:opacity-50">
              {globalPauseLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : <Play className="w-3.5 h-3.5"/>}
              Retomar
            </button>
          </div>
        )}

        {/* Controls bar */}
        <div className="flex items-center gap-3">
          <button onClick={()=>loadFollowUps()} title="Atualizar"
            className="p-2.5 border border-[#ECECEC] rounded-xl hover:bg-[#F3F3F2] transition-colors">
            <RefreshCw className="w-4 h-4 text-[#888]" />
          </button>
          <button onClick={()=>setShowNew(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#E88AB5] to-[#D4729E] text-white text-sm font-semibold rounded-xl hover:opacity-90 shadow-sm">
            <Plus className="w-4 h-4" />Novo Follow-up
          </button>
          {urgentCount > 0 && (
            <div className="flex items-center gap-3 px-3 py-2 bg-yellow-50 border border-yellow-200 rounded-xl ml-2">
              <AlertTriangle className="w-4 h-4 text-yellow-600 flex-shrink-0"/>
              <span className="text-xs font-semibold text-yellow-700">
                {urgentCount} follow-up{urgentCount>1?"s":""} com disparo em menos de 30 minutos
              </span>
            </div>
          )}
          {handoffCount > 0 && (
            <div className="flex items-center gap-3 px-3 py-2 bg-orange-50 border border-orange-200 rounded-xl">
              <Pause className="w-4 h-4 text-orange-500 flex-shrink-0"/>
              <span className="text-xs font-semibold text-orange-700">
                {handoffCount} handoff{handoffCount>1?"s":""} ativo{handoffCount>1?"s":""}
              </span>
            </div>
          )}
        </div>

        {/* Cards grid — full width, 3 colunas uniformes */}
        <div className="grid grid-cols-3 gap-5">
            {/* Sequência de envio */}
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="w-4 h-4 text-[#E88AB5]"/>
                <h3 className="text-sm font-bold text-[#111]">Sequência de Envio</h3>
                {seqLoading && <Loader2 className="w-3.5 h-3.5 text-[#AAA] animate-spin ml-1"/>}
                <button onClick={()=>setShowSeqEdit(true)}
                  className="ml-auto flex items-center gap-1.5 px-2.5 py-1 bg-[#F3F3F2] rounded-lg text-[10px] font-semibold text-[#555] hover:bg-[#ECECEC] transition-colors">
                  <Settings className="w-3 h-3"/>Gerenciar
                </button>
              </div>
              {seqSaveMsg && <p className="text-[10px] text-[#00E5A0] font-semibold mb-2">{seqSaveMsg}</p>}

              {seqLoading && (
                <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 text-[#E88AB5] animate-spin"/></div>
              )}

              {!seqLoading && schedule.steps.length === 0 && (
                <div className="text-center py-4">
                  <Calendar className="w-8 h-8 text-[#DDD] mx-auto mb-2"/>
                  <p className="text-xs text-[#AAA]">Nenhuma sequência configurada</p>
                  <p className="text-[10px] text-[#CCC] mt-0.5">Clique em Gerenciar para configurar</p>
                </div>
              )}

              {!seqLoading && schedule.steps.length > 0 && (
                <>
                  {/* Passos */}
                  <div className="space-y-1.5 mb-3">
                    {schedule.steps.map((d, i) => (
                      <div key={i} className="flex items-center gap-2.5 px-3 py-2 bg-[#FFF5F9] border border-[#E88AB5]/20 rounded-xl">
                        <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[#E88AB5] to-[#D4729E] flex items-center justify-center text-[9px] font-bold text-white flex-shrink-0">
                          {i + 1}
                        </div>
                        <span className="text-xs text-[#888]">Após</span>
                        <span className="text-xs font-bold text-[#E88AB5]">{d} dia{d !== 1 ? "s" : ""}</span>
                      </div>
                    ))}
                  </div>
                  {/* Loop */}
                  <div className="pt-3 border-t border-[#ECECEC]">
                    {schedule.loop_days ? (
                      <div className="flex items-center gap-2 px-3 py-2 bg-purple-50 border border-purple-200 rounded-xl">
                        <span className="text-sm font-bold text-purple-500">∞</span>
                        <div>
                          <p className="text-xs font-bold text-purple-700">
                            {LOOP_OPTIONS.find(o => o.value === schedule.loop_days)?.label ?? "Loop ativo"}
                          </p>
                          <p className="text-[10px] text-purple-400">a cada {schedule.loop_days} dias</p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[10px] text-[#AAA] text-center">Sem loop — para após o último passo</p>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Controle de pausa */}
            <div className="card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Pause className="w-4 h-4 text-[#FF6B35]"/>
                <h3 className="text-sm font-bold text-[#111]">Controle de Pausa</h3>
              </div>

              {/* Follow-ups globais */}
              <div className={cn(
                "flex items-center justify-between p-3 rounded-xl border",
                globalPausado ? "bg-red-50 border-red-200" : "bg-[#F0FFF8] border-[#00E5A0]/30"
              )}>
                <div>
                  <p className={cn("text-xs font-bold", globalPausado ? "text-red-700" : "text-[#00AA77]")}>
                    {globalPausado ? "Follow-ups PAUSADOS" : "Follow-ups ativos"}
                  </p>
                  <p className="text-[10px] text-[#888] mt-0.5">
                    {globalPausado ? "Nenhum envio acontecerá" : "Amanda está enviando normalmente"}
                  </p>
                </div>
                <button onClick={toggleGlobalPause} disabled={globalPauseLoading}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold transition-all disabled:opacity-50",
                    globalPausado
                      ? "bg-[#00E5A0] text-white hover:bg-[#00CC8E]"
                      : "bg-red-500 text-white hover:bg-red-600"
                  )}>
                  {globalPauseLoading
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin"/>
                    : globalPausado ? <Play className="w-3.5 h-3.5"/> : <Pause className="w-3.5 h-3.5"/>
                  }
                  {globalPausado ? "Retomar" : "Pausar Tudo"}
                </button>
              </div>

              {/* Modo Handoff */}
              <div className={cn(
                "flex items-center justify-between p-3 rounded-xl border",
                handoffAtivo
                  ? "bg-purple-50 border-purple-200"
                  : "bg-[#F8F8F7] border-[#ECECEC]"
              )}>
                <div>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <Users className="w-3.5 h-3.5 text-purple-500"/>
                    <p className={cn("text-xs font-bold", handoffAtivo ? "text-purple-700" : "text-[#555]")}>
                      Handoff {handoffAtivo ? "ATIVO" : "desativado"}
                    </p>
                  </div>
                  <p className="text-[10px] text-[#888] leading-relaxed">
                    {handoffAtivo
                      ? "Agente aguarda 2h após o cliente parar de falar"
                      : "Agente responde normalmente, sem espera"}
                  </p>
                </div>
                <button onClick={toggleHandoff} disabled={handoffLoading}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold transition-all disabled:opacity-50 flex-shrink-0 ml-3",
                    handoffAtivo
                      ? "bg-purple-500 text-white hover:bg-purple-600"
                      : "bg-[#E88AB5] text-white hover:bg-[#D4729E]"
                  )}>
                  {handoffLoading
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin"/>
                    : <Users className="w-3.5 h-3.5"/>
                  }
                  {handoffAtivo ? "Desativar" : "Ativar"}
                </button>
              </div>

              {/* Palavras de Opt-out */}
              <div className="pt-3 border-t border-[#ECECEC]">
                <div className="flex items-center gap-1.5 mb-2">
                  <X className="w-3.5 h-3.5 text-red-400"/>
                  <p className="text-xs font-bold text-[#111]">Palavras de Opt-out</p>
                  {optoutSaved && <span className="ml-auto text-[10px] font-semibold text-[#00AA77]">✓ Salvo</span>}
                  {optoutSaving && <Loader2 className="ml-auto w-3 h-3 text-[#AAA] animate-spin"/>}
                </div>
                <p className="text-[10px] text-[#888] mb-2 leading-relaxed">
                  Quando o cliente digitar uma dessas palavras no WhatsApp, o agente para de enviar mensagens para ele automaticamente.
                </p>

                {/* Tags existentes */}
                <div className="flex flex-wrap gap-1.5 mb-2 min-h-[28px]">
                  {optoutKeywords.map(word => (
                    <span key={word}
                      className="flex items-center gap-1 px-2 py-0.5 bg-red-50 border border-red-200 rounded-full text-[11px] font-semibold text-red-600">
                      {word}
                      <button onClick={() => removeOptoutKeyword(word)} disabled={optoutSaving}
                        className="hover:text-red-800 disabled:opacity-50 leading-none">
                        <X className="w-2.5 h-2.5"/>
                      </button>
                    </span>
                  ))}
                  {optoutKeywords.length === 0 && (
                    <span className="text-[10px] text-[#CCC] italic">Nenhuma palavra configurada</span>
                  )}
                </div>

                {/* Input para nova palavra */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={optoutInput}
                    onChange={e => setOptoutInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addOptoutKeyword(); } }}
                    placeholder="Digite a palavra e pressione Enter"
                    className="flex-1 px-3 py-1.5 text-xs border border-[#ECECEC] rounded-lg focus:outline-none focus:border-[#E88AB5] bg-white text-[#111] placeholder:text-[#CCC]"
                  />
                  <button onClick={addOptoutKeyword} disabled={!optoutInput.trim() || optoutSaving}
                    className="px-3 py-1.5 bg-[#E88AB5] text-white text-xs font-bold rounded-lg hover:bg-[#D4729E] disabled:opacity-40 transition-colors">
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Regras */}
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-4 h-4 text-[#4D9EFF]"/>
                <h3 className="text-sm font-bold text-[#111]">Regras do Sistema</h3>
              </div>
              <div className="space-y-2.5">
                {[
                  { icon:<Shield className="w-3.5 h-3.5"/>, color:"#4D9EFF", text:"Máx. 1 mensagem/cliente por dia", ok:true },
                  { icon:<Coffee className="w-3.5 h-3.5"/>, color:"#00E5A0", text:"Envios apenas dentro do horário comercial (8h–20h)", ok:true },
                  { icon:<Pause className="w-3.5 h-3.5"/>, color:handoffCount>0?"#FF6B35":"#00E5A0", text:handoffCount>0?`${handoffCount} handoff(s) ativo — pausado`:"Nenhum handoff ativo", ok:handoffCount===0 },
                  { icon:<UserX className="w-3.5 h-3.5"/>, color:"#00E5A0", text:"Opt-out encerra loop imediatamente", ok:true },
                  { icon:<AlertCircle className="w-3.5 h-3.5"/>, color:"#E88AB5", text:"Máx. 2 pendentes simultâneos/cliente", ok:true },
                  { icon:<Brain className="w-3.5 h-3.5"/>, color:"#A855F7", text:"Mensagens geradas por GPT-4o", ok:true },
                ].map((r,i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <span style={{ color: r.color }}>{r.icon}</span>
                    <span className="text-xs text-[#555] flex-1">{r.text}</span>
                    <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", r.ok?"bg-green-400":"bg-red-400")}/>
                  </div>
                ))}
              </div>
            </div>

            {/* Por tipo */}
            <div className="card p-5 col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-4 h-4 text-[#E88AB5]"/>
                <h3 className="text-sm font-bold text-[#111]">Por Tipo</h3>
              </div>
              <div className="space-y-2">
                {(Object.keys(TIPOS) as TipoFollowup[]).map(tipo => {
                  const cfg = TIPOS[tipo];
                  const count = followUps.filter(fu=>fu.tipo===tipo).length;
                  const pct = followUps.length > 0 ? Math.round((count/followUps.length)*100) : 0;
                  return (
                    <div key={tipo}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold" style={{ color: cfg.color }}>{cfg.label}</span>
                        <span className="text-xs text-[#888] font-medium">{count}</span>
                      </div>
                      <div className="h-1.5 bg-[#F3F3F2] rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width:`${pct}%`, background: cfg.color }}/>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Info */}
            <div className="card p-4 bg-[#FAFAF9]">
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-[#E88AB5] flex-shrink-0 mt-0.5"/>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#111]">Job automático: a cada 5 min</p>
                  <p className="text-[10px] text-[#888] leading-relaxed">
                    O sistema processa follow-ups vencidos automaticamente. "Enviar Agora" agenda para envio imediato e aciona o backend.
                  </p>
                  <p className="text-[10px] text-[#AAA] mt-1">Dados reais do Supabase · Atualiza a cada 30s</p>
                </div>
              </div>
            </div>
        </div>
      </div>
    </div>
  );
}
