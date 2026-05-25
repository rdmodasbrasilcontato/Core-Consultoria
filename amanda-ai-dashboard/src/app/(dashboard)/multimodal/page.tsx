"use client";

import { Header } from "@/components/layout/Header";
import { ImageIcon, FileText, Music, Video, Link, Upload, Eye, Download, Cpu, X, Loader2 } from "lucide-react";
import { useState, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";

const mediaTypes = [
  { type: "image", label: "Imagens", icon: ImageIcon, count: 2341, color: "#E88AB5" },
  { type: "pdf", label: "PDFs", icon: FileText, count: 187, color: "#4D9EFF" },
  { type: "audio", label: "Áudios", icon: Music, count: 924, color: "#A855F7" },
  { type: "video", label: "Vídeos", icon: Video, count: 43, color: "#00E5A0" },
  { type: "url", label: "URLs", icon: Link, count: 891, color: "#FFB800" },
];

interface MediaItem {
  id: string; type: string; name: string; size: string;
  analysis: string; client: string; time: string; processing?: boolean;
}

const recentMedia: MediaItem[] = [
  { id: "1", type: "image", name: "produto-serum.jpg", size: "2.4 MB", analysis: "OCR: Sérum Vitamina C 30ml, Fórmula avançada com ácido ascórbico 15%", client: "Ana Carolina", time: "2min atrás" },
  { id: "2", type: "audio", name: "mensagem-voz.ogg", size: "1.1 MB", analysis: "Transcrição: Olá! Queria saber se vocês têm o produto em outra fragrância...", client: "Bruno Mendes", time: "15min atrás" },
  { id: "3", type: "pdf", name: "catalogo-skincare.pdf", size: "8.7 MB", analysis: "OCR: Catálogo Completo Skincare 2024 — 48 páginas com 120 produtos...", client: "Carla Ferreira", time: "1h atrás" },
  { id: "4", type: "image", name: "pele-antes-depois.jpg", size: "3.2 MB", analysis: "Análise: Resultado visível em 14 dias — pele mais radiante e uniforme", client: "Eduarda Santos", time: "2h atrás" },
];

const typeIcons = { image: ImageIcon, audio: Music, pdf: FileText, video: Video, url: Link };
const typeColors: Record<string, string> = { image: "#E88AB5", audio: "#A855F7", pdf: "#4D9EFF", video: "#00E5A0", url: "#FFB800" };

function getFileType(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) return "image";
  if (ext === "pdf") return "pdf";
  if (["mp3", "ogg", "wav", "m4a"].includes(ext)) return "audio";
  if (["mp4", "avi", "mov"].includes(ext)) return "video";
  return "file";
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MultimodalPage() {
  const [dragOver, setDragOver] = useState(false);
  const [media, setMedia] = useState<MediaItem[]>(recentMedia);
  const [processing, setProcessing] = useState(false);
  const [viewItem, setViewItem] = useState<MediaItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (f: File) => {
    const type = getFileType(f.name);
    const placeholder: MediaItem = {
      id: `m-${Date.now()}`, type, name: f.name, size: formatSize(f.size),
      analysis: "", client: "Upload manual", time: "agora", processing: true,
    };
    setMedia((prev) => [placeholder, ...prev]);
    await new Promise((r) => setTimeout(r, 1500 + Math.random() * 1000));
    const analyses: Record<string, string> = {
      image: `OCR/Análise: Imagem processada com sucesso. ${f.name} analisada pela IA.`,
      audio: `Transcrição: Áudio transcrito com sucesso. Duração estimada: ${Math.floor(f.size / 15000)}s`,
      pdf: `OCR: Documento PDF processado. ${Math.floor(f.size / 8000)} páginas extraídas.`,
      video: `Análise de vídeo: Processamento concluído. Thumbnails gerados.`,
      file: `Arquivo processado: ${f.name} — ${formatSize(f.size)}`,
    };
    setMedia((prev) => prev.map((m) => m.id === placeholder.id
      ? { ...m, processing: false, analysis: analyses[type] || analyses.file }
      : m
    ));
  }, []);

  const handleFiles = useCallback(async (fileList: FileList) => {
    setProcessing(true);
    for (const f of Array.from(fileList)) await processFile(f);
    setProcessing(false);
  }, [processFile]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="flex flex-col min-h-screen">
      {viewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setViewItem(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#111]">Resultado do Processamento</h3>
              <button onClick={() => setViewItem(null)} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#F3F3F2]"><X className="w-4 h-4 text-[#888]" /></button>
            </div>
            <div className="bg-[#F8F8F7] border border-[#ECECEC] rounded-xl p-4 mb-4">
              <div className="flex items-center gap-2 mb-2"><Cpu className="w-4 h-4 text-[#E88AB5]" /><span className="text-xs font-semibold text-[#E88AB5]">IA Amanda — Processamento Multimodal</span></div>
              <p className="text-sm text-[#333] leading-relaxed">{viewItem.analysis}</p>
            </div>
            <div className="text-xs text-[#AAA] space-y-1">
              <p><span className="font-semibold text-[#888]">Arquivo:</span> {viewItem.name}</p>
              <p><span className="font-semibold text-[#888]">Tamanho:</span> {viewItem.size}</p>
              <p><span className="font-semibold text-[#888]">Cliente:</span> {viewItem.client}</p>
            </div>
            <button onClick={() => setViewItem(null)} className="w-full mt-4 py-2.5 btn-primary text-sm">Fechar</button>
          </div>
        </div>
      )}

      <Header title="Multimodal" subtitle="Processamento de imagens, áudios, PDFs e mais" />
      <div className="flex-1 p-6 space-y-6">
        <div className="grid grid-cols-5 gap-4">
          {mediaTypes.map((mt) => {
            const Icon = mt.icon;
            return (
              <div key={mt.type} className="card p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${mt.color}15`, border: `1px solid ${mt.color}25` }}>
                    <Icon className="w-4 h-4" style={{ color: mt.color }} />
                  </div>
                </div>
                <p className="text-xl font-bold text-[#111111]">{mt.count.toLocaleString()}</p>
                <p className="text-xs text-[#1A1A1A] mt-0.5">{mt.label}</p>
              </div>
            );
          })}
        </div>

        <input ref={fileInputRef} type="file" multiple className="hidden" onChange={(e) => { if (e.target.files?.length) handleFiles(e.target.files); e.target.value = ""; }}
          accept="image/*,.pdf,.mp3,.ogg,.wav,.mp4" />

        <div
          className={cn("border-2 border-dashed rounded-2xl p-10 text-center transition-all cursor-pointer", dragOver ? "border-[#E88AB5] bg-[#FFF5F8]" : "border-[#D9D9D9] hover:border-[#C5C5C5]")}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="flex flex-col items-center gap-4">
            <div className={cn("w-16 h-16 rounded-2xl border flex items-center justify-center transition-all", dragOver ? "bg-[#FFE8F1] border-[#F0A0C8]" : "bg-[#F3F3F2] border-[#D9D9D9]")}>
              {processing ? <Loader2 className="w-7 h-7 text-[#E88AB5] animate-spin" /> : <Upload className={cn("w-7 h-7", dragOver ? "text-[#E88AB5]" : "text-[#1A1A1A]")} />}
            </div>
            <div>
              <p className="text-base font-semibold text-[#111111] mb-1">
                {processing ? "Processando com IA..." : "Arraste arquivos ou clique para fazer upload"}
              </p>
              <p className="text-xs text-[#1A1A1A]">Suporta: JPG, PNG, PDF, MP3, OGG, MP4 — Máx. 50MB</p>
            </div>
            {!processing && (
              <button onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }} className="btn-primary text-sm">
                Selecionar Arquivos
              </button>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[#111111] mb-4">Processados ({media.length})</h3>
          <div className="space-y-3">
            {media.map((item) => {
              const IconComp = typeIcons[item.type as keyof typeof typeIcons] || ImageIcon;
              const color = typeColors[item.type] ?? "#888";
              return (
                <div key={item.id} className="card p-5 hover:border-[#D9D9D9] transition-all group">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: `${color}15`, border: `1px solid ${color}25` }}>
                      {item.processing ? <Loader2 className="w-6 h-6 animate-spin" style={{ color }} /> : <IconComp className="w-6 h-6" style={{ color }} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-[#111111]">{item.name}</p>
                          <span className="text-xs text-[#1A1A1A]">{item.size}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#1A1A1A]">
                          <span>{item.client}</span><span>·</span><span>{item.time}</span>
                        </div>
                      </div>
                      <div className="bg-[#F8F8F7] border border-[#ECECEC] rounded-xl px-3 py-2 mb-3">
                        <div className="flex items-center gap-1.5 mb-1">
                          <Cpu className="w-3 h-3 text-[#D4729E]" />
                          <span className="text-xs text-[#D4729E] font-semibold">{item.type === "audio" ? "Transcrição IA" : "OCR / Análise IA"}</span>
                        </div>
                        {item.processing ? (
                          <div className="flex items-center gap-2"><Loader2 className="w-3 h-3 animate-spin text-[#D4729E]" /><span className="text-xs text-[#888]">Processando com IA...</span></div>
                        ) : (
                          <p className="text-xs text-[#111111] line-clamp-2">{item.analysis}</p>
                        )}
                      </div>
                      {!item.processing && (
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => setViewItem(item)} className="btn-secondary text-xs flex items-center gap-1.5 py-1.5"><Eye className="w-3.5 h-3.5" />Ver</button>
                          <button className="btn-secondary text-xs flex items-center gap-1.5 py-1.5"><Download className="w-3.5 h-3.5" />Baixar</button>
                        </div>
                      )}
                    </div>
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
