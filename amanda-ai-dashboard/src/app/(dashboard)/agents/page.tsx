"use client";

import { Header } from "@/components/layout/Header";
import { AIProvider } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  Bot, Save, Loader2, Check, Eye, EyeOff, Key, Zap,
  AlertCircle, CheckCircle2, RefreshCw, FolderOpen,
  FileText, Trash2, X, Upload, FilePlus,
} from "lucide-react";
import { useState, useEffect, useCallback, useRef } from "react";
import { useDropzone } from "react-dropzone";

// ── Conversões ────────────────────────────────────────────
function tokensToWords(tokens: number) { return Math.round(tokens / 1.33); }
function wordsToTokens(words: number)  { return Math.round(words  * 1.33); }

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ── Detecção de provedor pela chave ──────────────────────
type KeyInfo = { provider: AIProvider | null; label: string; color: string; bg: string };

function detectKeyProvider(key: string): KeyInfo {
  if (!key) return { provider: null, label: "", color: "#AAA", bg: "" };
  if (key.startsWith("sk-ant-")) return { provider: "claude",  label: "Claude (Anthropic)", color: "#E88AB5", bg: "bg-pink-50 border-pink-200"   };
  if (key.startsWith("sk-"))     return { provider: "openai",  label: "GPT (OpenAI)",        color: "#00A67E", bg: "bg-emerald-50 border-emerald-200" };
  if (key.startsWith("AIza"))    return { provider: "gemini",  label: "Gemini (Google)",     color: "#4285F4", bg: "bg-blue-50 border-blue-200"   };
  if (key.startsWith("xai-"))    return { provider: "grok",    label: "Grok (xAI)",          color: "#111",    bg: "bg-zinc-50 border-zinc-200"   };
  return { provider: null, label: "Formato não reconhecido", color: "#FF6B35", bg: "bg-orange-50 border-orange-200" };
}

const MODELS: Record<string, string[]> = {
  openai: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo"],
  claude: ["claude-sonnet-4-6", "claude-opus-4-7", "claude-haiku-4-5-20251001"],
  gemini: ["gemini-2.0-flash", "gemini-1.5-pro"],
  grok:   ["grok-2"],
  ollama: ["llama3.2", "mistral", "phi3"],
};

const PROVIDER_LABELS: Record<string, string> = {
  openai: "OpenAI", claude: "Anthropic", gemini: "Google", grok: "xAI", ollama: "Ollama",
};

// ── Tipo do arquivo de memória ───────────────────────────
interface MemoryFile {
  id: string;
  nome: string;
  tamanho: number;
  caminho: string;
  url_publica: string | null;
  criado_em: string;
}

// ── Modal Arquivo de Memória ─────────────────────────────
function MemoryModal({ onClose }: { onClose: () => void }) {
  const [files, setFiles]         = useState<MemoryFile[]>([]);
  const [loadingFiles, setLoading] = useState(true);
  const [uploading, setUploading]  = useState(false);
  const [uploadErr, setUploadErr]  = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch("/api/memoria-agente");
      const data = await res.json();
      setFiles(data.arquivos ?? []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadFiles(); }, [loadFiles]);

  // Fecha ao clicar fora
  function handleOverlayClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === overlayRef.current) onClose();
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "application/pdf": [".pdf"] },
    multiple: true,
    maxSize: 50 * 1024 * 1024,
    onDrop: async (accepted, rejected) => {
      if (rejected.length > 0) {
        setUploadErr("Apenas PDFs até 50 MB são aceitos.");
        return;
      }
      if (accepted.length === 0) return;
      setUploading(true);
      setUploadErr("");
      let hasError = false;
      for (const file of accepted) {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/memoria-agente/upload", { method: "POST", body: form });
        if (!res.ok) {
          const d = await res.json();
          setUploadErr(d.error ?? "Erro ao enviar arquivo");
          hasError = true;
          break;
        }
      }
      setUploading(false);
      if (!hasError) await loadFiles();
    },
  });

  async function handleDelete(file: MemoryFile) {
    setDeletingId(file.id);
    try {
      await fetch("/api/memoria-agente", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: file.id, caminho: file.caminho }),
      });
      setFiles(prev => prev.filter(f => f.id !== file.id));
    } catch { /* silent */ }
    finally { setDeletingId(null); }
  }

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-4 border-b border-[#ECECEC]">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#E88AB5] to-[#D4729E] flex items-center justify-center">
            <FolderOpen className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-[#111]">Arquivos de Memória</p>
            <p className="text-[10px] text-[#888]">PDFs que o agente usa como contexto nas respostas</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#F3F3F2] text-[#AAA] hover:text-[#555] transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Drag & Drop */}
          <div
            {...getRootProps()}
            className={cn(
              "border-2 border-dashed rounded-xl p-6 flex flex-col items-center gap-3 cursor-pointer transition-all",
              isDragActive
                ? "border-[#E88AB5] bg-pink-50"
                : "border-[#ECECEC] hover:border-[#E88AB5] hover:bg-[#FDF6FA]"
            )}
          >
            <input {...getInputProps()} />
            <div className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center transition-colors",
              isDragActive ? "bg-[#E88AB5]" : "bg-[#F3F3F2]"
            )}>
              {uploading
                ? <Loader2 className="w-5 h-5 text-[#E88AB5] animate-spin" />
                : <Upload className={cn("w-5 h-5", isDragActive ? "text-white" : "text-[#AAA]")} />
              }
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-[#333]">
                {uploading ? "Enviando..." : isDragActive ? "Solte os PDFs aqui" : "Arraste PDFs ou clique para selecionar"}
              </p>
              <p className="text-[10px] text-[#AAA] mt-1">Apenas PDF · Múltiplos arquivos · Máx. 50 MB cada</p>
            </div>
          </div>

          {uploadErr && (
            <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {uploadErr}
            </div>
          )}

          {/* Lista de arquivos */}
          <div>
            <p className="text-xs font-bold text-[#888] uppercase tracking-wider mb-3">
              PDFs Salvos {!loadingFiles && `(${files.length})`}
            </p>

            {loadingFiles ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-5 h-5 text-[#E88AB5] animate-spin" />
              </div>
            ) : files.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <FilePlus className="w-8 h-8 text-[#DDD]" />
                <p className="text-xs text-[#AAA]">Nenhum PDF adicionado ainda</p>
                <p className="text-[10px] text-[#CCC]">Adicione PDFs com informações do negócio, nicho ou argumentos de venda</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {files.map(f => (
                  <li key={f.id} className="flex items-center gap-3 px-3 py-2.5 border border-[#ECECEC] rounded-xl hover:bg-[#FAFAFA] group">
                    <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4 text-red-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#333] truncate">{f.nome}</p>
                      <p className="text-[10px] text-[#AAA]">
                        {formatBytes(f.tamanho)} · {new Date(f.criado_em).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(f)}
                      disabled={deletingId === f.id}
                      className="p-1.5 rounded-lg text-[#CCC] hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-50"
                      title="Remover"
                    >
                      {deletingId === f.id
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Footer info */}
        <div className="px-6 py-3 border-t border-[#ECECEC] bg-[#FAFAFA] rounded-b-2xl">
          <p className="text-[10px] text-[#AAA] leading-relaxed">
            O agente lê esses PDFs como contexto antes de cada resposta — quanto mais completos, melhor a qualidade das respostas.
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Página principal ──────────────────────────────────────
export default function AgentsPage() {
  // ── Form state ──────────────────────────────────────────
  const [name,        setName]        = useState("Amanda");
  const [description, setDescription] = useState("");
  const [personality, setPersonality] = useState("");
  const [prompt,      setPrompt]      = useState("");
  const [provider,    setProvider]    = useState<string>("openai");
  const [model,       setModel]       = useState("gpt-4o");
  const [temperature, setTemperature] = useState("0.7");
  const [maxWords,    setMaxWords]    = useState("25");

  // ── Key state ───────────────────────────────────────────
  const [apiKey,      setApiKey]      = useState("");
  const [keyMasked,   setKeyMasked]   = useState("");
  const [showKey,     setShowKey]     = useState(false);
  const [keyInfo,     setKeyInfo]     = useState<KeyInfo>({ provider: null, label: "", color: "#AAA", bg: "" });

  // ── UI state ─────────────────────────────────────────────
  const [loading,     setLoading]     = useState(true);
  const [saving,      setSaving]      = useState(false);
  const [saved,       setSaved]       = useState(false);
  const [saveError,   setSaveError]   = useState("");
  const [testing,      setTesting]     = useState(false);
  const [testResult,   setTestResult]  = useState<{ ok: boolean; label?: string; error?: string } | null>(null);
  const [deletingKey,  setDeletingKey] = useState(false);
  const [showMemory,   setShowMemory]  = useState(false);
  const [memoryCount, setMemoryCount] = useState<number | null>(null);

  // ── Carrega configuração ────────────────────────────────
  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const [cfgRes, memRes] = await Promise.all([
        fetch("/api/agent-config"),
        fetch("/api/memoria-agente"),
      ]);
      const data   = await cfgRes.json();
      const memData = await memRes.json();
      setName(data.name        ?? "Amanda");
      setDescription(data.description ?? "");
      setPersonality(data.personality ?? "");
      setPrompt(data.prompt    ?? "");
      setProvider(data.provider ?? "openai");
      setModel(data.model      ?? "gpt-4o");
      setTemperature(data.temperature ?? "0.7");
      setMaxWords(String(tokensToWords(Number(data.maxTokens ?? "25"))));
      setKeyMasked(data.keyMasked ?? "");
      setMemoryCount((memData.arquivos ?? []).length);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadConfig(); }, [loadConfig]);

  // Detecta provedor ao digitar a chave
  useEffect(() => {
    setKeyInfo(detectKeyProvider(apiKey));
    setTestResult(null);
    if (apiKey && keyInfo.provider) setProvider(keyInfo.provider as string);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  // Sincroniza modelo quando provedor muda
  useEffect(() => {
    if (MODELS[provider] && !MODELS[provider].includes(model)) {
      setModel(MODELS[provider][0]);
    }
  }, [provider, model]);

  // ── Deletar chave ───────────────────────────────────────
  async function handleDeleteKey() {
    setDeletingKey(true);
    try {
      await fetch("/api/agent-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearKey: true }),
      });
      setKeyMasked("");
      setApiKey("");
      setTestResult(null);
    } catch { /* silent */ }
    finally { setDeletingKey(false); }
  }

  // ── Testar chave ────────────────────────────────────────
  async function handleTestKey() {
    const key = apiKey.trim();
    if (!key) { setTestResult({ ok: false, error: "Digite a chave antes de testar" }); return; }
    setTesting(true);
    setTestResult(null);
    try {
      const res  = await fetch("/api/agent-config/test-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: key }),
      });
      const data = await res.json();
      setTestResult(data);
      if (data.ok && data.provider) setProvider(data.provider);
    } catch {
      setTestResult({ ok: false, error: "Erro de conexão ao testar chave" });
    } finally { setTesting(false); }
  }

  // ── Salvar ───────────────────────────────────────────────
  async function handleSave() {
    if (!name.trim()) { setSaveError("Nome do agente é obrigatório"); return; }
    setSaving(true);
    setSaveError("");
    setSaved(false);
    try {
      const res = await fetch("/api/agent-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, description, personality, prompt,
          provider, model, temperature,
          maxTokens: wordsToTokens(Number(maxWords)),
          apiKey: apiKey.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        setSaveError(err.error ?? "Erro ao salvar");
        return;
      }
      setSaved(true);
      if (apiKey.trim()) {
        setKeyMasked(apiKey.slice(0, 8) + "••••••••••••" + apiKey.slice(-4));
        setApiKey("");
      }
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setSaveError("Erro de conexão");
    } finally { setSaving(false); }
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Agente de IA" subtitle="Configure o comportamento e a chave de acesso do agente Amanda" />

      <div className="flex-1 p-6">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-8 h-8 text-[#E88AB5] animate-spin" />
          </div>
        ) : (
          <div className="max-w-3xl mx-auto">
            <div className="card p-8 space-y-7">

              {/* Cabeçalho do card */}
              <div className="flex items-center gap-4 pb-5 border-b border-[#ECECEC]">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#E88AB5] to-[#D4729E] flex items-center justify-center shadow-sm">
                  <Bot className="w-7 h-7 text-white" />
                </div>
                <div>
                  <p className="text-lg font-bold text-[#111]">{name || "Agente"}</p>
                  <p className="text-xs text-[#888]">Configuração ativa — alterações são aplicadas imediatamente</p>
                </div>
                <button onClick={loadConfig} title="Recarregar" className="ml-auto p-2 rounded-xl hover:bg-[#F3F3F2] text-[#AAA] hover:text-[#555] transition-colors">
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {/* ── Seção 1: Identidade ───────────────────────── */}
              <section className="space-y-4">
                <h3 className="text-xs font-bold text-[#888] uppercase tracking-wider">Identidade</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-[#555] mb-1.5 block">Nome do Agente *</label>
                    <input value={name} onChange={e => setName(e.target.value)}
                      className="w-full input-dark" placeholder="Ex: Amanda" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#555] mb-1.5 block">Descrição</label>
                    <input value={description} onChange={e => setDescription(e.target.value)}
                      className="w-full input-dark" placeholder="Ex: Agente principal de vendas" />
                  </div>
                </div>
              </section>

              {/* ── Seção 2: Chave do Agente ─────────────────── */}
              <section className="space-y-4">
                <h3 className="text-xs font-bold text-[#888] uppercase tracking-wider">Chave do Agente</h3>

                {keyMasked && !apiKey && (
                  <div className="flex items-center gap-2 px-3 py-2.5 bg-[#F0FFF8] border border-[#00E5A0]/30 rounded-xl overflow-hidden">
                    <Key className="w-3.5 h-3.5 text-[#00AA77] flex-shrink-0" />
                    <span className="text-xs font-mono text-[#00AA77] truncate flex-1 min-w-0">{keyMasked}</span>
                    <span className="text-[10px] text-[#00AA77] font-semibold flex-shrink-0">chave ativa</span>
                    <button
                      onClick={handleDeleteKey}
                      disabled={deletingKey}
                      title="Remover chave"
                      className="flex-shrink-0 p-1.5 rounded-lg text-[#00AA77]/50 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40"
                    >
                      {deletingKey
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-[#555] mb-1.5 block">
                    {keyMasked ? "Nova chave (deixe vazio para manter a atual)" : "Chave da API *"}
                  </label>
                  <div className="relative">
                    <input
                      type={showKey ? "text" : "password"}
                      value={apiKey}
                      onChange={e => setApiKey(e.target.value)}
                      placeholder="sk-... ou sk-ant-... ou AIza..."
                      className="w-full input-dark pr-10 font-mono text-sm"
                    />
                    <button onClick={() => setShowKey(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#AAA] hover:text-[#555]">
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Detecção automática */}
                {apiKey && keyInfo.label && (
                  <div className={cn("flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold", keyInfo.bg)}>
                    <Zap className="w-3.5 h-3.5 flex-shrink-0" style={{ color: keyInfo.color }} />
                    <span style={{ color: keyInfo.color }}>Detectado: {keyInfo.label}</span>
                  </div>
                )}

                {/* Resultado do teste */}
                {testResult && (
                  <div className={cn(
                    "flex items-start gap-2 px-3 py-2.5 rounded-xl border text-xs",
                    testResult.ok
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                      : "bg-red-50 border-red-200 text-red-600"
                  )}>
                    {testResult.ok
                      ? <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      : <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                    <span className="font-semibold">
                      {testResult.ok
                        ? `✓ Chave válida — ${testResult.label}`
                        : testResult.error}
                    </span>
                  </div>
                )}

                <button onClick={handleTestKey} disabled={testing || !apiKey.trim()}
                  className="flex items-center gap-2 px-4 py-2.5 border border-[#ECECEC] rounded-xl text-sm font-semibold text-[#555] hover:bg-[#F3F3F2] disabled:opacity-40 transition-colors">
                  {testing ? <Loader2 className="w-4 h-4 animate-spin text-[#E88AB5]" /> : <Zap className="w-4 h-4 text-[#E88AB5]" />}
                  {testing ? "Testando..." : "Testar Chave"}
                </button>

                <p className="text-[10px] text-[#AAA] leading-relaxed">
                  A chave é armazenada de forma segura. Amanda usa automaticamente o provedor correto a cada requisição.
                  Se a chave for inválida, o agente registra o erro e não responde até que uma chave válida seja salva.
                </p>
              </section>

              {/* ── Seção 3: Comportamento ───────────────────── */}
              <section className="space-y-4">
                <h3 className="text-xs font-bold text-[#888] uppercase tracking-wider">Comportamento</h3>
                <div>
                  <label className="text-xs font-semibold text-[#555] mb-1.5 block">Personalidade</label>
                  <input value={personality} onChange={e => setPersonality(e.target.value)}
                    className="w-full input-dark" placeholder="Ex: Empática, persuasiva, especialista em skincare" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#555] mb-1.5 block">Prompt do Sistema</label>
                  <textarea rows={5} value={prompt} onChange={e => setPrompt(e.target.value)}
                    placeholder="Você é Amanda, uma assistente de vendas especializada em..."
                    className="w-full input-dark resize-none font-mono text-xs leading-relaxed" />
                </div>
              </section>

              {/* ── Seção 4: Modelo ──────────────────────────── */}
              <section className="space-y-4">
                <h3 className="text-xs font-bold text-[#888] uppercase tracking-wider">Modelo de IA</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-[#555] mb-1.5 block">Provedor</label>
                    <select value={provider}
                      onChange={e => { setProvider(e.target.value); setModel(MODELS[e.target.value]?.[0] ?? ""); }}
                      className="w-full input-dark">
                      {Object.keys(MODELS).map(p => (
                        <option key={p} value={p}>{PROVIDER_LABELS[p] ?? p}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#555] mb-1.5 block">Modelo</label>
                    <select value={model} onChange={e => setModel(e.target.value)} className="w-full input-dark">
                      {(MODELS[provider] ?? []).map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-[#555] mb-1.5 block">
                      Temperatura <span className="text-[#E88AB5] font-bold">{temperature}</span>
                    </label>
                    <input type="range" min="0" max="1" step="0.1" value={temperature}
                      onChange={e => setTemperature(e.target.value)}
                      className="w-full accent-[#E88AB5]" />
                    <div className="flex justify-between text-[10px] text-[#AAA] mt-0.5">
                      <span>Preciso</span><span>Criativo</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#555] mb-1.5 block">
                      Máx. Palavras <span className="text-[#E88AB5] font-bold">{maxWords}</span>
                    </label>
                    <input type="range" min="1" max="50" step="1" value={maxWords}
                      onChange={e => setMaxWords(e.target.value)}
                      className="w-full accent-[#E88AB5]" />
                    <div className="flex justify-between text-[10px] text-[#AAA] mt-0.5">
                      <span>1 palavra</span><span>50 palavras</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* ── Seção 5: Arquivo de Memória ──────────────── */}
              <section className="space-y-4">
                <h3 className="text-xs font-bold text-[#888] uppercase tracking-wider">Arquivo de Memória</h3>
                <p className="text-xs text-[#AAA] leading-relaxed">
                  PDFs com informações do negócio, produtos, argumentos de venda e conhecimento do nicho.
                  O agente usa esses arquivos como contexto em cada resposta.
                </p>
                <button
                  onClick={() => setShowMemory(true)}
                  className="flex items-center gap-3 w-full px-4 py-3.5 border-2 border-dashed border-[#E88AB5]/40 rounded-xl text-sm font-semibold text-[#E88AB5] hover:border-[#E88AB5] hover:bg-pink-50 transition-all group"
                >
                  <div className="w-8 h-8 rounded-lg bg-pink-100 flex items-center justify-center group-hover:bg-[#E88AB5] transition-colors">
                    <FolderOpen className="w-4 h-4 text-[#E88AB5] group-hover:text-white transition-colors" />
                  </div>
                  <span>Adicionar Arquivos de Memória</span>
                  {memoryCount !== null && memoryCount > 0 && (
                    <span className="ml-auto flex items-center gap-1.5 text-[10px] font-bold text-[#E88AB5] bg-pink-100 px-2 py-0.5 rounded-full">
                      <FileText className="w-3 h-3" />
                      {memoryCount} PDF{memoryCount !== 1 ? "s" : ""}
                    </span>
                  )}
                </button>
              </section>

              {/* ── Salvar ───────────────────────────────────── */}
              <div className="pt-4 border-t border-[#ECECEC] space-y-3">
                {saveError && (
                  <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {saveError}
                  </div>
                )}
                <button onClick={handleSave} disabled={saving}
                  className="w-full py-3 bg-gradient-to-r from-[#E88AB5] to-[#D4729E] text-white text-sm font-bold rounded-xl hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm transition-all">
                  {saving
                    ? <><Loader2 className="w-4 h-4 animate-spin" />Salvando...</>
                    : saved
                    ? <><Check className="w-4 h-4" />Salvo! Amanda já está usando as novas configurações</>
                    : <><Save className="w-4 h-4" />Salvar Configurações</>}
                </button>
              </div>

            </div>
          </div>
        )}
      </div>

      {/* Modal Arquivo de Memória */}
      {showMemory && (
        <MemoryModal
          onClose={() => {
            setShowMemory(false);
            // atualiza contador ao fechar
            fetch("/api/memoria-agente")
              .then(r => r.json())
              .then(d => setMemoryCount((d.arquivos ?? []).length))
              .catch(() => {});
          }}
        />
      )}
    </div>
  );
}
