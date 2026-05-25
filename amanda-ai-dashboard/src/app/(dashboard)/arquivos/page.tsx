"use client";

import { Header } from "@/components/layout/Header";
import { cn } from "@/lib/utils";
import {
  Upload, FileText, ImageIcon, Film, Music2, Trash2,
  Loader2, X, Plus, AlertCircle, FolderOpen, Paperclip,
  Link2, ClipboardPaste, Tag,
} from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";

interface Arquivo {
  id: string;
  nome: string;
  categoria: string;
  tipo_mime: string;
  tamanho: number;
  caminho: string;
  url_publica: string;
  palavras_chave: string[];
  criado_em: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

function MimeIcon({ mime }: { mime: string }) {
  const cls = "w-6 h-6 flex-shrink-0";
  if (mime.startsWith("image/")) return <ImageIcon className={cn(cls, "text-blue-500")} />;
  if (mime.startsWith("video/")) return <Film       className={cn(cls, "text-purple-500")} />;
  if (mime.startsWith("audio/")) return <Music2     className={cn(cls, "text-emerald-500")} />;
  return                                <FileText   className={cn(cls, "text-rose-500")} />;
}

function MimeBadge({ mime }: { mime: string }) {
  const ext = mime.split("/")[1]
    ?.toUpperCase()
    .replace("VND.OPENXMLFORMATS-OFFICEDOCUMENT.WORDPROCESSINGML.DOCUMENT", "DOCX")
    .replace("MPEG", "MP3")
    .slice(0, 6) ?? "ARQ";
  const color =
    mime.startsWith("image/") ? "bg-blue-100 text-blue-700 border border-blue-200"
    : mime.startsWith("video/") ? "bg-purple-100 text-purple-700 border border-purple-200"
    : mime.startsWith("audio/") ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
    : "bg-rose-100 text-rose-700 border border-rose-200";
  return (
    <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider", color)}>
      {ext}
    </span>
  );
}

export default function ArquivosPage() {
  const [arquivos,   setArquivos]   = useState<Arquivo[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [uploading,  setUploading]  = useState(false);
  const [uploadErr,  setUploadErr]  = useState("");
  const [dragging,   setDragging]   = useState(false);
  const fileInputRef                = useRef<HTMLInputElement>(null);
  const [urlMode,    setUrlMode]    = useState(false);
  const [urlInput,   setUrlInput]   = useState("");

  const [kwInputs,   setKwInputs]   = useState<Record<string, string>>({});
  const [kwSaving,   setKwSaving]   = useState<Record<string, boolean>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadArquivos = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch("/api/arquivos?categoria=midia");
      const data = await res.json();
      setArquivos(data.arquivos ?? []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadArquivos(); }, [loadArquivos]);

  async function handleUpload(file: File) {
    setUploading(true);
    setUploadErr("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("categoria", "midia");
      const res  = await fetch("/api/arquivos/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) { setUploadErr(data.error ?? "Erro ao enviar arquivo"); return; }
      await loadArquivos();
    } catch {
      setUploadErr("Erro de conexão ao enviar arquivo");
    } finally { setUploading(false); }
  }

  function onFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  }

  function onPaste(e: React.ClipboardEvent<HTMLDivElement>) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.kind === "file") {
        const file = item.getAsFile();
        if (file) { handleUpload(file); break; }
      }
    }
  }

  async function handleUrlUpload() {
    const url = urlInput.trim();
    if (!url) return;
    setUploading(true);
    setUploadErr("");
    try {
      const res  = await fetch("/api/arquivos/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, categoria: "midia" }),
      });
      const data = await res.json();
      if (!res.ok) { setUploadErr(data.error ?? "Erro ao importar URL"); return; }
      setUrlInput("");
      setUrlMode(false);
      await loadArquivos();
    } catch {
      setUploadErr("Erro de conexão ao importar URL");
    } finally { setUploading(false); }
  }

  async function handleDelete(arq: Arquivo) {
    setDeletingId(arq.id);
    try {
      await fetch("/api/arquivos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: arq.id, caminho: arq.caminho }),
      });
      setArquivos(prev => prev.filter(a => a.id !== arq.id));
    } catch { /* silent */ }
    finally { setDeletingId(null); }
  }

  async function addKeyword(arqId: string, keyword: string) {
    if (!keyword.trim()) return;
    const kw  = keyword.trim().toUpperCase();
    const arq = arquivos.find(a => a.id === arqId);
    if (!arq || arq.palavras_chave.includes(kw)) {
      setKwInputs(p => ({ ...p, [arqId]: "" }));
      return;
    }
    const updated = [...arq.palavras_chave, kw];
    setKwSaving(p => ({ ...p, [arqId]: true }));
    try {
      await fetch("/api/arquivos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: arqId, palavras_chave: updated }),
      });
      setArquivos(prev => prev.map(a => a.id === arqId ? { ...a, palavras_chave: updated } : a));
      setKwInputs(p => ({ ...p, [arqId]: "" }));
    } finally { setKwSaving(p => ({ ...p, [arqId]: false })); }
  }

  async function removeKeyword(arqId: string, kw: string) {
    const arq = arquivos.find(a => a.id === arqId);
    if (!arq) return;
    const updated = arq.palavras_chave.filter(k => k !== kw);
    try {
      await fetch("/api/arquivos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: arqId, palavras_chave: updated }),
      });
      setArquivos(prev => prev.map(a => a.id === arqId ? { ...a, palavras_chave: updated } : a));
    } catch { /* silent */ }
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Arquivos para Envio"
        subtitle="Imagens, vídeos e áudios disparados automaticamente ao cliente quando as palavras-chave são detectadas na conversa"
      />

      <div className="flex-1 p-6">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* ── Upload zone ───────────────────────────── */}
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onPaste={onPaste}
            tabIndex={0}
            onClick={() => { if (!uploading && !urlMode) fileInputRef.current?.click(); }}
            className={cn(
              "flex flex-col items-center justify-center gap-4 p-10 rounded-2xl border-2 border-dashed transition-all select-none outline-none",
              dragging  ? "border-[#E88AB5] bg-pink-50 cursor-copy"
              : uploading ? "border-[#E88AB5] bg-pink-50/40 cursor-default"
              : "border-[#ECECEC] bg-white hover:border-[#E88AB5] hover:bg-pink-50/30 cursor-pointer"
            )}
          >
            <input ref={fileInputRef} type="file" onChange={onFileSelect} className="hidden" />

            {uploading ? (
              <>
                <Loader2 className="w-10 h-10 text-[#E88AB5] animate-spin" />
                <p className="text-sm font-semibold text-[#E88AB5]">Enviando e gravando no banco de dados...</p>
              </>
            ) : urlMode ? (
              <div className="w-full max-w-md space-y-3" onClick={e => e.stopPropagation()}>
                <p className="text-sm font-bold text-[#222] text-center">Cole a URL da mídia</p>
                <div className="flex gap-2">
                  <input
                    autoFocus
                    value={urlInput}
                    onChange={e => setUrlInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter") handleUrlUpload();
                      if (e.key === "Escape") { setUrlMode(false); setUrlInput(""); }
                    }}
                    placeholder="https://exemplo.com/imagem.jpg"
                    className="flex-1 text-sm px-3 py-2 border border-[#ECECEC] rounded-xl bg-white focus:outline-none focus:border-[#E88AB5] text-[#222] placeholder:text-[#CCC]"
                  />
                  <button
                    onClick={handleUrlUpload}
                    disabled={!urlInput.trim()}
                    className="px-4 py-2 bg-[#E88AB5] text-white text-sm font-semibold rounded-xl hover:bg-[#D4729E] disabled:opacity-40 transition-colors"
                  >
                    Importar
                  </button>
                  <button
                    onClick={() => { setUrlMode(false); setUrlInput(""); }}
                    className="px-3 py-2 border border-[#ECECEC] rounded-xl text-[#666] hover:bg-[#F3F3F2] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#999] text-center">Links diretos de imagem, vídeo ou áudio</p>
              </div>
            ) : (
              <>
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#E88AB5] to-[#D4729E] flex items-center justify-center shadow-sm">
                  <Upload className="w-8 h-8 text-white" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold text-[#222]">Arraste um arquivo ou clique para selecionar</p>
                  <p className="text-xs text-[#777] mt-1">Imagens · Vídeos · Áudios · PDF</p>
                  <p className="text-[11px] text-[#AAA] mt-0.5">Tamanho máximo: 50 MB</p>
                </div>
                <div className="flex gap-3 pt-1" onClick={e => e.stopPropagation()}>
                  <button
                    onClick={() => setUrlMode(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ECECEC] text-xs font-medium text-[#666] hover:border-[#E88AB5] hover:text-[#E88AB5] hover:bg-pink-50/40 transition-all"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    Upload por URL
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#ECECEC] text-xs font-medium text-[#666] hover:border-[#E88AB5] hover:text-[#E88AB5] hover:bg-pink-50/40 transition-all"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    Colar (Ctrl+V)
                  </button>
                </div>
              </>
            )}
          </div>

          {uploadErr && (
            <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {uploadErr}
            </div>
          )}

          {/* ── Lista de arquivos ─────────────────────── */}
          <div className="card overflow-hidden">

            <div className="flex items-center gap-3 px-6 py-4 border-b border-[#ECECEC] bg-[#FAFAFA]">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#E88AB5] to-[#D4729E] flex items-center justify-center shadow-sm">
                <Paperclip className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#111]">Mídias para Envio</p>
                <p className="text-xs text-[#666] font-medium">
                  {arquivos.length} {arquivos.length === 1 ? "arquivo cadastrado" : "arquivos cadastrados"}
                </p>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-6 h-6 text-[#E88AB5] animate-spin" />
              </div>
            ) : arquivos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <FolderOpen className="w-12 h-12 text-[#CCC] mb-3" />
                <p className="text-sm font-bold text-[#666]">Nenhum arquivo cadastrado</p>
                <p className="text-xs text-[#999] mt-1">Faça upload acima para começar</p>
              </div>
            ) : (
              <ul className="divide-y divide-[#F0F0F0]">
                {arquivos.map(arq => (
                  <li
                    key={arq.id}
                    className={cn(
                      "px-6 py-5 flex gap-4 items-start hover:bg-[#FAFAFA] transition-colors",
                      deletingId === arq.id && "opacity-40 pointer-events-none"
                    )}
                  >
                    {/* Miniatura */}
                    <div className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden bg-[#F0F0F0] border border-[#E8E8E8]">
                      {arq.tipo_mime.startsWith("image/") ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={arq.url_publica} alt={arq.nome} className="w-full h-full object-cover" />
                      ) : (
                        <MimeIcon mime={arq.tipo_mime} />
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-[#111] truncate max-w-xs" title={arq.nome}>
                          {arq.nome}
                        </p>
                        <MimeBadge mime={arq.tipo_mime} />
                      </div>

                      <p className="text-xs text-[#777] font-medium">
                        {formatBytes(arq.tamanho)} · {new Date(arq.criado_em).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}
                      </p>

                      {/* Palavras-chave */}
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Tag className="w-3.5 h-3.5 text-[#999] flex-shrink-0" />
                          {arq.palavras_chave.length === 0 ? (
                            <span className="text-xs text-[#AAA] italic">Nenhuma palavra-chave — adicione abaixo</span>
                          ) : (
                            arq.palavras_chave.map(kw => (
                              <span
                                key={kw}
                                className="flex items-center gap-1 px-2.5 py-1 bg-[#FFE8F1] text-[#C4527E] text-xs font-bold rounded-full border border-[#F5C0D5]"
                              >
                                {kw}
                                <button
                                  onClick={() => removeKeyword(arq.id, kw)}
                                  className="hover:text-red-600 transition-colors ml-0.5"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))
                          )}
                        </div>
                        <div className="flex gap-2 max-w-sm">
                          <input
                            value={kwInputs[arq.id] ?? ""}
                            onChange={e => setKwInputs(p => ({ ...p, [arq.id]: e.target.value }))}
                            onKeyDown={e => {
                              if (e.key === "Enter") { e.preventDefault(); addKeyword(arq.id, kwInputs[arq.id] ?? ""); }
                            }}
                            placeholder="Adicionar palavra-chave de disparo..."
                            className="flex-1 text-xs px-3 py-2 border border-[#DEDEDE] rounded-lg bg-white focus:outline-none focus:border-[#E88AB5] text-[#222] placeholder:text-[#BBB] font-medium"
                          />
                          <button
                            onClick={() => addKeyword(arq.id, kwInputs[arq.id] ?? "")}
                            disabled={kwSaving[arq.id] || !(kwInputs[arq.id] ?? "").trim()}
                            className="w-8 h-8 flex items-center justify-center bg-[#E88AB5] text-white rounded-lg disabled:opacity-40 hover:bg-[#D4729E] transition-colors flex-shrink-0"
                          >
                            {kwSaving[arq.id]
                              ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              : <Plus className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Deletar */}
                    <button
                      onClick={() => handleDelete(arq)}
                      disabled={deletingId === arq.id}
                      title="Remover arquivo"
                      className="w-9 h-9 flex items-center justify-center rounded-xl text-[#BBB] hover:text-red-500 hover:bg-red-50 transition-all flex-shrink-0 mt-0.5"
                    >
                      {deletingId === arq.id
                        ? <Loader2 className="w-4 h-4 animate-spin text-red-400" />
                        : <Trash2 className="w-4 h-4" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
