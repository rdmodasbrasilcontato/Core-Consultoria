"use client";

import { Header } from "@/components/layout/Header";
import { mockPrompts } from "@/lib/mock-data";
import { Prompt } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FileText, Plus, Edit3, Trash2, Copy, Check, Activity, Search, X, Save, Loader2 } from "lucide-react";
import { useState } from "react";

type PromptType = "system" | "user" | "assistant" | "template";

interface PromptForm {
  name: string; description: string; content: string; type: PromptType; variables: string; isActive: boolean;
}
const emptyForm: PromptForm = { name: "", description: "", content: "", type: "template", variables: "", isActive: true };

const typeColors: Record<PromptType, string> = {
  system: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  template: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  user: "bg-green-500/10 text-green-400 border-green-500/20",
  assistant: "bg-[#FFE8F1] text-[#D4729E] border-[#F7B6D2]",
};

function PromptModal({ mode, prompt, onClose, onSave }: {
  mode: "create" | "edit"; prompt?: Prompt; onClose: () => void; onSave: (d: PromptForm) => void;
}) {
  const [form, setForm] = useState<PromptForm>(prompt ? {
    name: prompt.name, description: prompt.description, content: prompt.content,
    type: prompt.type, variables: prompt.variables.join(", "), isActive: prompt.isActive,
  } : emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handle = async () => {
    if (!form.name || !form.content) { setError("Nome e conteúdo são obrigatórios"); return; }
    setSaving(true);
    await new Promise((r) => setTimeout(r, 400));
    onSave(form);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111]">{mode === "create" ? "Novo Prompt" : "Editar Prompt"}</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#F3F3F2] text-[#888]"><X className="w-4 h-4" /></button>
        </div>
        {error && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#555] mb-1 block">Nome *</label>
              <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="w-full input-dark" placeholder="Nome do prompt" />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#555] mb-1 block">Tipo</label>
              <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as PromptType }))} className="w-full input-dark">
                <option value="system">System</option>
                <option value="template">Template</option>
                <option value="user">User</option>
                <option value="assistant">Assistant</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#555] mb-1 block">Descrição</label>
            <input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="w-full input-dark" placeholder="Finalidade deste prompt" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#555] mb-1 block">Conteúdo *</label>
            <textarea rows={6} value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              className="w-full input-dark resize-none font-mono text-xs" placeholder="Conteúdo do prompt. Use {{variavel}} para variáveis dinâmicas." />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#555] mb-1 block">Variáveis (separadas por vírgula)</label>
            <input value={form.variables} onChange={(e) => setForm((f) => ({ ...f, variables: e.target.value }))} className="w-full input-dark" placeholder="nome, produto, empresa" />
            <p className="text-xs text-[#AAA] mt-1">Use {`{{nome}}`} no conteúdo para referenciar as variáveis</p>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <div onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))}
              className={cn("w-10 h-5 rounded-full relative transition-colors cursor-pointer", form.isActive ? "bg-[#E88AB5]" : "bg-[#D9D9D9]")}>
              <span className={cn("absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all", form.isActive ? "left-5" : "left-0.5")} />
            </div>
            <span className="text-xs font-semibold text-[#555]">Prompt Ativo</span>
          </label>
        </div>
        <div className="flex gap-3 pt-1">
          <button onClick={onClose} className="flex-1 py-2.5 border border-[#ECECEC] rounded-xl text-sm font-semibold text-[#555] hover:bg-[#F3F3F2]">Cancelar</button>
          <button onClick={handle} disabled={saving}
            className="flex-1 py-2.5 bg-gradient-to-r from-[#E88AB5] to-[#D4729E] text-white text-sm font-bold rounded-xl hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {mode === "create" ? "Criar Prompt" : "Salvar"}
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteConfirm({ name, onCancel, onConfirm }: { name: string; onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4 text-center">
        <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center mx-auto"><Trash2 className="w-6 h-6 text-red-500" /></div>
        <div>
          <h3 className="text-base font-bold text-[#111]">Excluir prompt?</h3>
          <p className="text-sm text-[#888] mt-1">Tem certeza que deseja excluir <strong className="text-[#111]">{name}</strong>?</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 border border-[#ECECEC] rounded-xl text-sm font-semibold text-[#555] hover:bg-[#F3F3F2]">Cancelar</button>
          <button onClick={onConfirm} className="flex-1 py-2.5 bg-red-500 text-white text-sm font-bold rounded-xl hover:bg-red-600">Excluir</button>
        </div>
      </div>
    </div>
  );
}

export default function PromptsPage() {
  const [prompts, setPrompts] = useState<Prompt[]>(mockPrompts);
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [editPrompt, setEditPrompt] = useState<Prompt | null>(null);
  const [deletePrompt, setDeletePrompt] = useState<Prompt | null>(null);

  const handleCopy = (id: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  };

  const filtered = prompts.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase()));

  const handleCreate = (form: PromptForm) => {
    const newPrompt: Prompt = {
      id: `prompt-${Date.now()}`,
      name: form.name, description: form.description, content: form.content,
      type: form.type,
      variables: form.variables.split(",").map((v) => v.trim()).filter(Boolean),
      isActive: form.isActive, usageCount: 0, companyId: "company-1",
      createdAt: new Date().toISOString(),
    };
    setPrompts((prev) => [newPrompt, ...prev]);
  };

  const handleEdit = (form: PromptForm) => {
    if (!editPrompt) return;
    setPrompts((prev) => prev.map((p) => p.id === editPrompt.id
      ? { ...p, name: form.name, description: form.description, content: form.content, type: form.type, variables: form.variables.split(",").map((v) => v.trim()).filter(Boolean), isActive: form.isActive }
      : p
    ));
  };

  const handleDelete = () => {
    if (!deletePrompt) return;
    setPrompts((prev) => prev.filter((p) => p.id !== deletePrompt.id));
    setDeletePrompt(null);
  };

  return (
    <div className="flex flex-col min-h-screen">
      {createModal && <PromptModal mode="create" onClose={() => setCreateModal(false)} onSave={handleCreate} />}
      {editPrompt && <PromptModal mode="edit" prompt={editPrompt} onClose={() => setEditPrompt(null)} onSave={handleEdit} />}
      {deletePrompt && <DeleteConfirm name={deletePrompt.name} onCancel={() => setDeletePrompt(null)} onConfirm={handleDelete} />}

      <Header title="Prompts & Templates" subtitle="Biblioteca de prompts e mensagens" />
      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex gap-4">
            {[
              { label: "Total", value: prompts.length },
              { label: "Ativos", value: prompts.filter((p) => p.isActive).length },
              { label: "Uso total", value: prompts.reduce((s, p) => s + p.usageCount, 0).toLocaleString() },
            ].map((s) => (
              <div key={s.label} className="card px-4 py-3 flex items-center gap-3">
                <p className="text-lg font-bold text-[#111111]">{s.value}</p>
                <p className="text-xs text-[#1A1A1A]">{s.label}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1A1A1A]" />
              <input className="input-dark pl-9 w-60" placeholder="Buscar prompts..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <button onClick={() => setCreateModal(true)} className="btn-primary flex items-center gap-2 text-sm">
              <Plus className="w-4 h-4" />Novo Prompt
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {filtered.map((prompt) => (
            <div key={prompt.id} className="card p-6 hover:border-[#D9D9D9] transition-all group">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#F3F3F2] border border-[#D9D9D9] flex items-center justify-center">
                    <FileText className="w-4 h-4 text-[#D4729E]" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#111111]">{prompt.name}</p>
                    <p className="text-xs text-[#1A1A1A]">{prompt.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full border capitalize", typeColors[prompt.type])}>
                    {prompt.type}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-[#1A1A1A] opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => handleCopy(prompt.id, prompt.content)} className="btn-ghost p-1.5" title="Copiar conteúdo">
                      {copied === prompt.id ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={() => setEditPrompt(prompt)} className="btn-ghost p-1.5" title="Editar"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => setDeletePrompt(prompt)} className="p-1.5 hover:bg-red-500/10 rounded-lg transition-colors" title="Excluir"><Trash2 className="w-3.5 h-3.5 text-red-400" /></button>
                  </div>
                </div>
              </div>

              <div className="bg-[#F8F8F7] border border-[#ECECEC] rounded-xl px-4 py-3 mb-4 font-mono text-xs text-[#111111] leading-relaxed line-clamp-3">
                {prompt.content}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 flex-wrap">
                  {prompt.variables.map((v) => (
                    <span key={v} className="text-xs bg-[#FFE8F1] text-[#D4729E] border border-[#F7B6D2] px-2 py-0.5 rounded-md font-mono">
                      {`{{${v}}}`}
                    </span>
                  ))}
                  {prompt.variables.length === 0 && <span className="text-xs text-[#AAA]">Sem variáveis</span>}
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", prompt.isActive ? "bg-green-500/10 text-green-500" : "bg-[#F3F3F2] text-[#888]")}>
                    {prompt.isActive ? "Ativo" : "Inativo"}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-[#1A1A1A]">
                    <Activity className="w-3 h-3" />
                    {prompt.usageCount.toLocaleString()} usos
                  </div>
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="card p-12 text-center">
              <FileText className="w-8 h-8 text-[#DDD] mx-auto mb-3" />
              <p className="text-sm text-[#888]">Nenhum prompt encontrado</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
