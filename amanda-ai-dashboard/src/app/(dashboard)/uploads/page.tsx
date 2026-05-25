"use client";

import { Header } from "@/components/layout/Header";
import { Upload, ImageIcon, FileText, Music, File, Trash2, Download, Eye, X, Check, Loader2 } from "lucide-react";
import { useState, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";

interface FileItem {
  id: string; name: string; type: string; size: string; url: string; uploadedAt: string; client: string;
}

const mockFiles: FileItem[] = [
  { id: "f1", name: "produto-serum-vitaminac.jpg", type: "image", size: "2.4 MB", url: "#", uploadedAt: "2 min atrás", client: "Ana Carolina" },
  { id: "f2", name: "catalogo-skincare-2024.pdf", type: "pdf", size: "8.7 MB", url: "#", uploadedAt: "15 min atrás", client: "Carla Ferreira" },
  { id: "f3", name: "audio-consulta-bronze.ogg", type: "audio", size: "1.1 MB", url: "#", uploadedAt: "1h atrás", client: "Bruno Mendes" },
  { id: "f4", name: "kit-premium-foto.jpg", type: "image", size: "3.8 MB", url: "#", uploadedAt: "2h atrás", client: "Eduarda Santos" },
  { id: "f5", name: "manual-produto.pdf", type: "pdf", size: "4.2 MB", url: "#", uploadedAt: "3h atrás", client: "Sistema" },
  { id: "f6", name: "resultado-tratamento.jpg", type: "image", size: "1.9 MB", url: "#", uploadedAt: "5h atrás", client: "Fabio Rodrigues" },
];

const typeIcon = {
  image: { icon: ImageIcon, color: "#E88AB5" },
  pdf: { icon: FileText, color: "#4D9EFF" },
  audio: { icon: Music, color: "#A855F7" },
  file: { icon: File, color: "#888888" },
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileType(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext)) return "image";
  if (["pdf"].includes(ext)) return "pdf";
  if (["mp3", "ogg", "wav", "m4a"].includes(ext)) return "audio";
  return "file";
}

interface PreviewModalProps { file: FileItem; onClose: () => void; }
function PreviewModal({ file, onClose }: PreviewModalProps) {
  const cfg = typeIcon[file.type as keyof typeof typeIcon] || typeIcon.file;
  const Icon = cfg.icon;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-[#111]">Detalhes do Arquivo</h3>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#F3F3F2]"><X className="w-4 h-4 text-[#888]" /></button>
        </div>
        <div className="flex flex-col items-center gap-4 py-6">
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center" style={{ background: `${cfg.color}15`, border: `2px solid ${cfg.color}30` }}>
            <Icon className="w-10 h-10" style={{ color: cfg.color }} />
          </div>
          <div className="text-center">
            <p className="text-base font-bold text-[#111]">{file.name}</p>
            <p className="text-sm text-[#888] mt-1">{file.size} · {file.type.toUpperCase()}</p>
            <p className="text-xs text-[#AAA] mt-0.5">Cliente: {file.client} · {file.uploadedAt}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-[#ECECEC] rounded-xl text-sm font-semibold text-[#555] hover:bg-[#F3F3F2]">Fechar</button>
          <button className="flex-1 py-2.5 bg-[#E88AB5] text-white text-sm font-bold rounded-xl hover:bg-[#D4729E] flex items-center justify-center gap-2">
            <Download className="w-4 h-4" />Baixar
          </button>
        </div>
      </div>
    </div>
  );
}

export default function UploadsPage() {
  const [dragOver, setDragOver] = useState(false);
  const [files, setFiles] = useState<FileItem[]>(mockFiles);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<FileItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(async (fileList: FileList) => {
    setUploading(true);
    const newFiles: FileItem[] = [];
    for (const f of Array.from(fileList)) {
      await new Promise((r) => setTimeout(r, 300));
      newFiles.push({
        id: `f-${Date.now()}-${Math.random()}`,
        name: f.name,
        type: getFileType(f.name),
        size: formatFileSize(f.size),
        url: URL.createObjectURL(f),
        uploadedAt: "agora",
        client: "Upload manual",
      });
    }
    setFiles((prev) => [...newFiles, ...prev]);
    setUploading(false);
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length) processFiles(e.dataTransfer.files);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) processFiles(e.target.files);
    e.target.value = "";
  };

  return (
    <div className="flex flex-col min-h-screen">
      {preview && <PreviewModal file={preview} onClose={() => setPreview(null)} />}

      <Header title="Uploads" subtitle="Gerenciamento de arquivos e mídias" />
      <div className="flex-1 p-6 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Total Arquivos", value: files.length, color: "text-[#111111]" },
            { label: "Imagens", value: files.filter((f) => f.type === "image").length, color: "text-[#D4729E]" },
            { label: "PDFs", value: files.filter((f) => f.type === "pdf").length, color: "text-blue-400" },
            { label: "Áudios", value: files.filter((f) => f.type === "audio").length, color: "text-purple-400" },
          ].map((s) => (
            <div key={s.label} className="card p-4">
              <p className={cn("text-2xl font-bold", s.color)}>{s.value}</p>
              <p className="text-xs text-[#1A1A1A] mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Upload zone */}
        <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileChange}
          accept="image/*,.pdf,.mp3,.ogg,.wav,.m4a,.mp4" />

        <div
          className={cn("border-2 border-dashed rounded-2xl p-10 text-center transition-all cursor-pointer", dragOver ? "border-[#E88AB5] bg-[#FFF5F8]" : "border-[#D9D9D9] hover:border-[#C5C5C5]")}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="flex flex-col items-center gap-3">
            <div className={cn("w-14 h-14 rounded-2xl border flex items-center justify-center transition-all", dragOver ? "bg-[#FFE8F1] border-[#F0A0C8]" : "bg-[#F3F3F2] border-[#D9D9D9]")}>
              {uploading ? <Loader2 className="w-6 h-6 text-[#E88AB5] animate-spin" /> : <Upload className={cn("w-6 h-6", dragOver ? "text-[#E88AB5]" : "text-[#1A1A1A]")} />}
            </div>
            <div>
              <p className="text-sm font-semibold text-[#111111] mb-0.5">
                {uploading ? "Enviando arquivos..." : "Arraste arquivos aqui ou clique para selecionar"}
              </p>
              <p className="text-xs text-[#1A1A1A]">JPG, PNG, PDF, MP3, OGG — Máx. 50MB por arquivo</p>
            </div>
            {!uploading && (
              <button
                onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                className="btn-primary text-sm"
              >
                Selecionar Arquivos
              </button>
            )}
          </div>
        </div>

        {/* Files table */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECECEC]">
            <h3 className="text-sm font-semibold text-[#111111]">Arquivos Recentes ({files.length})</h3>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#ECECEC]">
                {["Arquivo", "Tipo", "Tamanho", "Cliente", "Enviado em", "Ações"].map((h) => (
                  <th key={h} className="text-left py-3 px-4 text-[11px] font-semibold text-[#1A1A1A] uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {files.map((file) => {
                const cfg = typeIcon[file.type as keyof typeof typeIcon] || typeIcon.file;
                const Icon = cfg.icon;
                return (
                  <tr key={file.id} className="border-b border-[#ECECEC] hover:bg-[#F8F8F7] transition-colors group">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ background: `${cfg.color}15`, border: `1px solid ${cfg.color}25` }}>
                          <Icon className="w-4 h-4" style={{ color: cfg.color }} />
                        </div>
                        <span className="text-sm text-[#222222] font-medium max-w-[200px] truncate">{file.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-xs capitalize px-2 py-0.5 rounded-md" style={{ background: `${cfg.color}15`, color: cfg.color }}>{file.type}</span>
                    </td>
                    <td className="py-3 px-4"><span className="text-sm text-[#111111]">{file.size}</span></td>
                    <td className="py-3 px-4"><span className="text-sm text-[#111111]">{file.client}</span></td>
                    <td className="py-3 px-4"><span className="text-xs text-[#1A1A1A]">{file.uploadedAt}</span></td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => setPreview(file)} className="w-7 h-7 rounded-lg bg-[#F3F3F2] border border-[#D9D9D9] flex items-center justify-center hover:border-[#E88AB5] transition-colors" title="Visualizar">
                          <Eye className="w-3.5 h-3.5 text-[#111111]" />
                        </button>
                        <button className="w-7 h-7 rounded-lg bg-[#F3F3F2] border border-[#D9D9D9] flex items-center justify-center hover:border-[#4D9EFF] transition-colors" title="Baixar">
                          <Download className="w-3.5 h-3.5 text-[#111111]" />
                        </button>
                        <button
                          onClick={() => setFiles((prev) => prev.filter((f) => f.id !== file.id))}
                          className="w-7 h-7 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center hover:bg-red-100 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-400" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {files.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <Upload className="w-8 h-8 text-[#DDD] mx-auto mb-3" />
                    <p className="text-sm text-[#888]">Nenhum arquivo enviado ainda</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
