"use client";

import { Header } from "@/components/layout/Header";
import { mockProducts } from "@/lib/mock-data";
import { formatCurrency } from "@/lib/utils";
import { Product } from "@/lib/types";
import { Package, Plus, TrendingUp, DollarSign, ShoppingCart, Edit3, Trash2, Search, X, Save, Loader2, Check } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface ProductForm {
  name: string;
  description: string;
  price: string;
  category: string;
  tags: string;
  isActive: boolean;
}

const emptyForm: ProductForm = {
  name: "", description: "", price: "", category: "Skincare", tags: "", isActive: true,
};

function ProductModal({
  mode, product, onClose, onSave,
}: {
  mode: "create" | "edit";
  product?: Product;
  onClose: () => void;
  onSave: (data: ProductForm) => void;
}) {
  const [form, setForm] = useState<ProductForm>(
    product
      ? { name: product.name, description: product.description, price: String(product.price), category: product.category, tags: product.tags.join(", "), isActive: product.isActive }
      : emptyForm
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handle = async () => {
    if (!form.name || !form.price) { setError("Nome e preço são obrigatórios"); return; }
    if (isNaN(Number(form.price))) { setError("Preço inválido"); return; }
    setSaving(true);
    await new Promise((r) => setTimeout(r, 400));
    onSave(form);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111]">{mode === "create" ? "Novo Produto" : "Editar Produto"}</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#F3F3F2] text-[#888]"><X className="w-4 h-4" /></button>
        </div>
        {error && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-[#555] mb-1 block">Nome *</label>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full input-dark" placeholder="Ex: Sérum Vitamina C" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#555] mb-1 block">Descrição</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full input-dark resize-none" placeholder="Descrição do produto" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#555] mb-1 block">Preço (R$) *</label>
              <input type="number" step="0.01" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                className="w-full input-dark" placeholder="0,00" />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#555] mb-1 block">Categoria</label>
              <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full input-dark">
                {["Skincare", "Anti-idade", "Suplementos", "Corpo", "Cabelos"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#555] mb-1 block">Tags (separadas por vírgula)</label>
            <input value={form.tags} onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
              className="w-full input-dark" placeholder="premium, bestseller, kit" />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <div
              onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))}
              className={cn("w-10 h-5 rounded-full relative transition-colors cursor-pointer", form.isActive ? "bg-[#E88AB5]" : "bg-[#D9D9D9]")}
            >
              <span className={cn("absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all", form.isActive ? "left-5" : "left-0.5")} />
            </div>
            <span className="text-xs font-semibold text-[#555]">Produto Ativo</span>
          </label>
        </div>
        <div className="flex gap-3 pt-1">
          <button onClick={onClose} className="flex-1 py-2.5 border border-[#ECECEC] rounded-xl text-sm font-semibold text-[#555] hover:bg-[#F3F3F2]">Cancelar</button>
          <button onClick={handle} disabled={saving}
            className="flex-1 py-2.5 bg-gradient-to-r from-[#E88AB5] to-[#D4729E] text-white text-sm font-bold rounded-xl hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {mode === "create" ? "Criar Produto" : "Salvar"}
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
          <h3 className="text-base font-bold text-[#111]">Excluir produto?</h3>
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

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>(mockProducts);
  const [search, setSearch] = useState("");
  const [createModal, setCreateModal] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const filtered = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

  const handleCreate = (form: ProductForm) => {
    const newProd: Product = {
      id: `prod-${Date.now()}`,
      name: form.name,
      description: form.description,
      price: Number(form.price),
      category: form.category,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      isActive: form.isActive,
      companyId: "company-1",
      totalSales: 0,
      revenue: 0,
      createdAt: new Date().toISOString(),
    };
    setProducts((prev) => [newProd, ...prev]);
    setSavedId(newProd.id);
    setTimeout(() => setSavedId(null), 2000);
  };

  const handleEdit = (form: ProductForm) => {
    if (!editProduct) return;
    setProducts((prev) => prev.map((p) => p.id === editProduct.id
      ? { ...p, name: form.name, description: form.description, price: Number(form.price), category: form.category, tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean), isActive: form.isActive }
      : p
    ));
    setSavedId(editProduct.id);
    setTimeout(() => setSavedId(null), 2000);
  };

  const handleDelete = () => {
    if (!deleteProduct) return;
    setProducts((prev) => prev.filter((p) => p.id !== deleteProduct.id));
    setDeleteProduct(null);
  };

  return (
    <div className="flex flex-col min-h-screen">
      {createModal && <ProductModal mode="create" onClose={() => setCreateModal(false)} onSave={handleCreate} />}
      {editProduct && <ProductModal mode="edit" product={editProduct} onClose={() => setEditProduct(null)} onSave={handleEdit} />}
      {deleteProduct && <DeleteConfirm name={deleteProduct.name} onCancel={() => setDeleteProduct(null)} onConfirm={handleDelete} />}

      <Header title="Produtos" subtitle="Catálogo de produtos e serviços" />
      <div className="flex-1 p-6 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Total Produtos", value: products.length, icon: <Package className="w-5 h-5 text-[#D4729E]" /> },
            { label: "Ativos", value: products.filter((p) => p.isActive).length, icon: <TrendingUp className="w-5 h-5 text-green-400" /> },
            { label: "Total Vendas", value: products.reduce((s, p) => s + p.totalSales, 0).toLocaleString(), icon: <ShoppingCart className="w-5 h-5 text-blue-400" /> },
            { label: "Receita Total", value: formatCurrency(products.reduce((s, p) => s + p.revenue, 0)), icon: <DollarSign className="w-5 h-5 text-yellow-400" /> },
          ].map((s) => (
            <div key={s.label} className="card p-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#F3F3F2] flex items-center justify-center">{s.icon}</div>
              <div>
                <p className="text-xl font-bold text-[#111111]">{s.value}</p>
                <p className="text-xs text-[#1A1A1A]">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 justify-between">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1A1A1A]" />
            <input className="input-dark pl-9 w-64" placeholder="Buscar produtos..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button onClick={() => setCreateModal(true)} className="btn-primary flex items-center gap-2 text-sm">
            <Plus className="w-4 h-4" />Novo Produto
          </button>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {filtered.map((product) => (
            <div key={product.id} className={cn("card p-6 hover:border-[#D9D9D9] transition-all group relative", savedId === product.id && "border-green-400")}>
              {savedId === product.id && (
                <div className="absolute top-3 right-3 flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full border border-green-200">
                  <Check className="w-3 h-3" />Salvo
                </div>
              )}
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500/10 to-pink-700/10 border border-[#F7B6D2] flex items-center justify-center">
                  <Package className="w-6 h-6 text-[#D4729E]" />
                </div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setEditProduct(product)} className="w-7 h-7 rounded-lg bg-[#F3F3F2] border border-[#D9D9D9] flex items-center justify-center hover:border-[#E88AB5] transition-colors">
                    <Edit3 className="w-3.5 h-3.5 text-[#111111]" />
                  </button>
                  <button onClick={() => setDeleteProduct(product)} className="w-7 h-7 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center hover:bg-red-100 transition-colors">
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  </button>
                </div>
              </div>

              <div className="mb-4">
                <p className="text-base font-bold text-[#111111] mb-1">{product.name}</p>
                <p className="text-xs text-[#1A1A1A] line-clamp-2">{product.description}</p>
              </div>

              <div className="flex items-center justify-between mb-4">
                <span className="text-xl font-bold text-[#D4729E]">{formatCurrency(product.price)}</span>
                <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", product.isActive ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-zinc-700/20 text-[#1A1A1A]")}>
                  {product.isActive ? "Ativo" : "Inativo"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#F8F8F7] border border-[#ECECEC] rounded-xl p-3">
                  <p className="text-sm font-bold text-[#111111]">{product.totalSales}</p>
                  <p className="text-xs text-[#1A1A1A]">Vendas</p>
                </div>
                <div className="bg-[#F8F8F7] border border-[#ECECEC] rounded-xl p-3">
                  <p className="text-sm font-bold text-green-400">{formatCurrency(product.revenue)}</p>
                  <p className="text-xs text-[#1A1A1A]">Receita</p>
                </div>
              </div>

              <div className="mt-4 flex gap-1 flex-wrap">
                <span className="text-xs bg-[#FFE8F1] text-[#D4729E] border border-[#F7B6D2] px-2 py-0.5 rounded-md">{product.category}</span>
                {product.tags.map((tag) => (
                  <span key={tag} className="text-xs bg-[#F3F3F2] text-[#1A1A1A] px-2 py-0.5 rounded-md">{tag}</span>
                ))}
              </div>
            </div>
          ))}

          <button onClick={() => setCreateModal(true)} className="card p-6 border-dashed hover:border-[#F0A0C8] hover:bg-[#FFF5F8] transition-all group flex flex-col items-center justify-center gap-3 min-h-[200px]">
            <div className="w-12 h-12 rounded-2xl bg-[#F3F3F2] group-hover:bg-[#FFE8F1] border border-[#D9D9D9] group-hover:border-[#F0A0C8] flex items-center justify-center transition-all">
              <Plus className="w-5 h-5 text-[#1A1A1A] group-hover:text-[#D4729E] transition-colors" />
            </div>
            <p className="text-sm text-[#1A1A1A] group-hover:text-[#D4729E] font-medium transition-colors">Adicionar Produto</p>
          </button>
        </div>
      </div>
    </div>
  );
}
