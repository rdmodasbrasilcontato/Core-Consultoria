"use client";

import { Header } from "@/components/layout/Header";
import { mockCategories } from "@/lib/mock-data";
import { Category } from "@/lib/types";
import { Tag, Plus, Edit3, Trash2, Package, X, Save, Loader2, Check } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface CatForm { name: string; description: string; color: string; }
const emptyForm: CatForm = { name: "", description: "", color: "#E88AB5" };
const presetColors = ["#E88AB5", "#FF6B35", "#00E5A0", "#4D9EFF", "#A855F7", "#FFB800", "#FF1F6D", "#10B981"];

function CategoryModal({ mode, cat, onClose, onSave }: {
  mode: "create" | "edit"; cat?: Category; onClose: () => void; onSave: (d: CatForm) => void;
}) {
  const [form, setForm] = useState<CatForm>(cat ? { name: cat.name, description: cat.description, color: cat.color } : emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handle = async () => {
    if (!form.name) { setError("Nome obrigatório"); return; }
    setSaving(true);
    await new Promise((r) => setTimeout(r, 350));
    onSave(form);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111]">{mode === "create" ? "Nova Categoria" : "Editar Categoria"}</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#F3F3F2] text-[#888]"><X className="w-4 h-4" /></button>
        </div>
        {error && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-[#555] mb-1 block">Nome *</label>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="w-full input-dark" placeholder="Ex: Skincare" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#555] mb-1 block">Descrição</label>
            <input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="w-full input-dark" placeholder="Descrição da categoria" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#555] mb-1 block">Cor</label>
            <div className="flex items-center gap-2 flex-wrap">
              {presetColors.map((c) => (
                <button key={c} onClick={() => setForm((f) => ({ ...f, color: c }))}
                  className={cn("w-7 h-7 rounded-full border-2 transition-all", form.color === c ? "border-[#111] scale-110" : "border-transparent")}
                  style={{ background: c }} />
              ))}
              <input type="color" value={form.color} onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                className="w-7 h-7 rounded-full cursor-pointer border-0 p-0" title="Cor personalizada" />
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-[#F8F8F7] rounded-xl border border-[#ECECEC]">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${form.color}20`, border: `1px solid ${form.color}40` }}>
              <Tag className="w-5 h-5" style={{ color: form.color }} />
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: form.color }}>{form.name || "Preview"}</p>
              <p className="text-xs text-[#888]">{form.description || "Descrição"}</p>
            </div>
          </div>
        </div>
        <div className="flex gap-3 pt-1">
          <button onClick={onClose} className="flex-1 py-2.5 border border-[#ECECEC] rounded-xl text-sm font-semibold text-[#555] hover:bg-[#F3F3F2]">Cancelar</button>
          <button onClick={handle} disabled={saving}
            className="flex-1 py-2.5 bg-gradient-to-r from-[#E88AB5] to-[#D4729E] text-white text-sm font-bold rounded-xl hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {mode === "create" ? "Criar" : "Salvar"}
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
        <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center mx-auto">
          <Trash2 className="w-6 h-6 text-red-500" />
        </div>
        <div>
          <h3 className="text-base font-bold text-[#111]">Excluir categoria?</h3>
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

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>(mockCategories);
  const [createModal, setCreateModal] = useState(false);
  const [editCat, setEditCat] = useState<Category | null>(null);
  const [deleteCat, setDeleteCat] = useState<Category | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const handleCreate = (form: CatForm) => {
    const newCat: Category = {
      id: `cat-${Date.now()}`,
      name: form.name,
      description: form.description,
      color: form.color,
      icon: "tag",
      productCount: 0,
      companyId: "company-1",
    };
    setCategories((prev) => [newCat, ...prev]);
    setSavedId(newCat.id);
    setTimeout(() => setSavedId(null), 2000);
  };

  const handleEdit = (form: CatForm) => {
    if (!editCat) return;
    setCategories((prev) => prev.map((c) => c.id === editCat.id ? { ...c, name: form.name, description: form.description, color: form.color } : c));
    setSavedId(editCat.id);
    setTimeout(() => setSavedId(null), 2000);
  };

  const handleDelete = () => {
    if (!deleteCat) return;
    setCategories((prev) => prev.filter((c) => c.id !== deleteCat.id));
    setDeleteCat(null);
  };

  return (
    <div className="flex flex-col min-h-screen">
      {createModal && <CategoryModal mode="create" onClose={() => setCreateModal(false)} onSave={handleCreate} />}
      {editCat && <CategoryModal mode="edit" cat={editCat} onClose={() => setEditCat(null)} onSave={handleEdit} />}
      {deleteCat && <DeleteConfirm name={deleteCat.name} onCancel={() => setDeleteCat(null)} onConfirm={handleDelete} />}

      <Header title="Categorias" subtitle="Organize seus produtos por categorias" />
      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-xs text-[#1A1A1A]">{categories.length} categorias cadastradas</p>
          <button onClick={() => setCreateModal(true)} className="btn-primary flex items-center gap-2 text-sm">
            <Plus className="w-4 h-4" />Nova Categoria
          </button>
        </div>
        <div className="grid grid-cols-3 gap-6">
          {categories.map((cat) => (
            <div key={cat.id} className={cn("card p-6 hover:border-[#D9D9D9] transition-all group relative", savedId === cat.id && "border-green-400")}>
              {savedId === cat.id && (
                <div className="absolute top-3 right-3 flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full border border-green-200">
                  <Check className="w-3 h-3" />Salvo
                </div>
              )}
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: `${cat.color}15`, border: `1px solid ${cat.color}30` }}>
                  <Tag className="w-6 h-6" style={{ color: cat.color }} />
                </div>
                <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setEditCat(cat)} className="w-7 h-7 rounded-lg bg-[#F3F3F2] border border-[#D9D9D9] flex items-center justify-center hover:border-[#E88AB5] transition-colors">
                    <Edit3 className="w-3.5 h-3.5 text-[#111111]" />
                  </button>
                  <button onClick={() => setDeleteCat(cat)} className="w-7 h-7 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center hover:bg-red-100 transition-colors">
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  </button>
                </div>
              </div>
              <h3 className="text-base font-bold text-[#111111] mb-1">{cat.name}</h3>
              <p className="text-xs text-[#1A1A1A] mb-4">{cat.description}</p>
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[#1A1A1A]" />
                <span className="text-sm font-semibold" style={{ color: cat.color }}>{cat.productCount}</span>
                <span className="text-xs text-[#1A1A1A]">produtos</span>
              </div>
              <div className="mt-4 h-1 rounded-full" style={{ background: `${cat.color}30` }}>
                <div className="h-full rounded-full" style={{ width: `${Math.min((cat.productCount / 15) * 100, 100)}%`, background: cat.color }} />
              </div>
            </div>
          ))}
          <button onClick={() => setCreateModal(true)} className="card p-6 border-dashed hover:border-[#F0A0C8] hover:bg-[#FFF5F8] transition-all group flex flex-col items-center justify-center gap-3 min-h-[180px]">
            <div className="w-12 h-12 rounded-2xl bg-[#F3F3F2] group-hover:bg-[#FFE8F1] border border-[#D9D9D9] group-hover:border-[#F0A0C8] flex items-center justify-center transition-all">
              <Plus className="w-5 h-5 text-[#1A1A1A] group-hover:text-[#D4729E] transition-colors" />
            </div>
            <p className="text-sm text-[#1A1A1A] group-hover:text-[#D4729E] font-medium transition-colors">Nova Categoria</p>
          </button>
        </div>
      </div>
    </div>
  );
}
