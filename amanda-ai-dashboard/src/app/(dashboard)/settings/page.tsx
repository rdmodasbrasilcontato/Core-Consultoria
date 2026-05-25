"use client";

import { Header } from "@/components/layout/Header";
import { Settings, User, Bell, Shield, Globe, Palette, Building2, Key, Save, Eye, EyeOff, Check, Copy, RefreshCw, Monitor, Sun, Moon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const settingsTabs = [
  { id: "profile", label: "Perfil", icon: User },
  { id: "company", label: "Empresa", icon: Building2 },
  { id: "notifications", label: "Notificações", icon: Bell },
  { id: "security", label: "Segurança", icon: Shield },
  { id: "appearance", label: "Aparência", icon: Palette },
  { id: "api", label: "API Keys", icon: Key },
];

interface NotifPref {
  label: string; desc: string; enabled: boolean;
}

const defaultNotifs: NotifPref[] = [
  { label: "Nova mensagem recebida", desc: "Alerta quando um cliente enviar mensagem", enabled: true },
  { label: "Follow-up enviado", desc: "Confirmação de envio de follow-up", enabled: true },
  { label: "Novo lead cadastrado", desc: "Quando um novo lead entrar no sistema", enabled: true },
  { label: "Erro de integração", desc: "Falha em alguma integração", enabled: true },
  { label: "Score alterado significativamente", desc: "Quando o lead score mudar +50 pontos", enabled: false },
  { label: "Relatório semanal", desc: "Resumo semanal às segundas-feiras", enabled: false },
];

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} className={cn("w-11 h-6 rounded-full relative transition-colors flex-shrink-0", enabled ? "bg-[#E88AB5]" : "bg-[#D9D9D9]")}>
      <span className={cn("absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all", enabled ? "left-5" : "left-0.5")} />
    </button>
  );
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("profile");
  const [saved, setSaved] = useState(false);
  const [notifs, setNotifs] = useState<NotifPref[]>(defaultNotifs);
  const [showPass, setShowPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">("light");
  const [fontSize, setFontSize] = useState("medium");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [apiKeys, setApiKeys] = useState({
    read: "amndai_rk_prod_xxxxxxxxxxxxxxxx",
    write: "amndai_wk_prod_xxxxxxxxxxxxxxxx",
    webhook: "whk_secret_xxxxxxxxxxxxxxxxxxxxxxxx",
  });
  const [twoFA, setTwoFA] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState("30");

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleCopyKey = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleRegenKey = (key: keyof typeof apiKeys) => {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    const rand = Array.from({ length: 16 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    const prefix = key === "read" ? "amndai_rk_prod_" : key === "write" ? "amndai_wk_prod_" : "whk_secret_";
    setApiKeys((prev) => ({ ...prev, [key]: prefix + rand }));
  };

  const toggleNotif = (idx: number) => {
    setNotifs((prev) => prev.map((n, i) => i === idx ? { ...n, enabled: !n.enabled } : n));
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Configurações" subtitle="Gerencie sua conta e preferências" />
      <div className="flex-1 p-6">
        <div className="flex gap-6">
          {/* Tabs sidebar */}
          <div className="w-52 flex-shrink-0 space-y-1">
            {settingsTabs.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setActiveTab(id)}
                className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left",
                  activeTab === id ? "bg-[#FFE8F1] text-[#D4729E] border border-[#F7B6D2]" : "text-[#1A1A1A] hover:text-[#222222] hover:bg-[#F3F3F2]"
                )}>
                <Icon className="w-4 h-4" />{label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="flex-1 space-y-6">
            {activeTab === "profile" && (
              <div className="card p-6 space-y-6">
                <h3 className="text-base font-semibold text-[#111111]">Informações do Perfil</h3>
                <div className="flex items-center gap-5">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#E88AB5] to-[#D4729E] flex items-center justify-center text-white text-2xl font-bold">A</div>
                  <div>
                    <input type="file" accept="image/*" id="avatar-upload" className="hidden" onChange={() => {}} />
                    <label htmlFor="avatar-upload" className="btn-secondary text-sm cursor-pointer">Alterar foto</label>
                    <p className="text-xs text-[#1A1A1A] mt-1.5">JPG, PNG ou GIF. Máx. 2MB</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-5">
                  {[
                    { label: "Nome completo", value: "Administrador Amanda AI", type: "text" },
                    { label: "Email", value: "admin@amandaai.com.br", type: "email" },
                    { label: "Telefone", value: "+55 11 99999-0000", type: "tel" },
                    { label: "Cargo", value: "Super Administrador", type: "text" },
                  ].map((f) => (
                    <div key={f.label}>
                      <label className="text-xs text-[#1A1A1A] mb-1.5 block">{f.label}</label>
                      <input className="input-dark w-full" type={f.type} defaultValue={f.value} />
                    </div>
                  ))}
                </div>
                <div>
                  <label className="text-xs text-[#1A1A1A] mb-1.5 block">Fuso horário</label>
                  <select className="input-dark">
                    <option>America/Sao_Paulo (GMT-3)</option>
                    <option>America/Manaus (GMT-4)</option>
                    <option>America/Belem (GMT-3)</option>
                  </select>
                </div>
                <button onClick={handleSave} className="btn-primary flex items-center gap-2">
                  {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                  {saved ? "Salvo!" : "Salvar Alterações"}
                </button>
              </div>
            )}

            {activeTab === "company" && (
              <div className="card p-6 space-y-5">
                <h3 className="text-base font-semibold text-[#111111]">Dados da Empresa</h3>
                <div className="grid grid-cols-2 gap-5">
                  {[
                    { label: "Nome da empresa", value: "Amanda AI Solutions" },
                    { label: "CNPJ", value: "00.000.000/0001-00" },
                    { label: "Website", value: "https://amandaai.com.br" },
                    { label: "Segmento", value: "Beleza & Cosméticos" },
                  ].map((f) => (
                    <div key={f.label}>
                      <label className="text-xs text-[#1A1A1A] mb-1.5 block">{f.label}</label>
                      <input className="input-dark w-full" defaultValue={f.value} />
                    </div>
                  ))}
                </div>
                <div>
                  <label className="text-xs text-[#1A1A1A] mb-1.5 block">Plano Atual</label>
                  <div className="bg-gradient-to-r from-[#FFE8F1] to-[#FFF5F8] border border-[#F7B6D2] rounded-xl px-4 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-[#D4729E]">Plano Pro</p>
                      <p className="text-xs text-[#1A1A1A]">Até 5.000 clientes · 3 agentes · API ilimitada</p>
                    </div>
                    <button className="btn-primary text-sm">Upgrade</button>
                  </div>
                </div>
                <button onClick={handleSave} className="btn-primary flex items-center gap-2">
                  {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                  {saved ? "Salvo!" : "Salvar"}
                </button>
              </div>
            )}

            {activeTab === "notifications" && (
              <div className="card p-6 space-y-5">
                <h3 className="text-base font-semibold text-[#111111]">Preferências de Notificação</h3>
                <div className="space-y-3">
                  {notifs.map((n, i) => (
                    <div key={n.label} className="flex items-center justify-between bg-[#F8F8F7] border border-[#ECECEC] rounded-xl px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-[#111111]">{n.label}</p>
                        <p className="text-xs text-[#888] mt-0.5">{n.desc}</p>
                      </div>
                      <Toggle enabled={n.enabled} onChange={() => toggleNotif(i)} />
                    </div>
                  ))}
                </div>
                <button onClick={handleSave} className="btn-primary flex items-center gap-2">
                  {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                  {saved ? "Salvo!" : "Salvar Preferências"}
                </button>
              </div>
            )}

            {activeTab === "security" && (
              <div className="space-y-5">
                <div className="card p-6 space-y-5">
                  <h3 className="text-base font-semibold text-[#111111]">Alterar Senha</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-[#1A1A1A] mb-1.5 block">Senha atual</label>
                      <div className="relative">
                        <input className="input-dark w-full pr-10" type={showPass ? "text" : "password"} placeholder="••••••••" />
                        <button onClick={() => setShowPass((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888]">
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-[#1A1A1A] mb-1.5 block">Nova senha</label>
                      <div className="relative">
                        <input className="input-dark w-full pr-10" type={showNewPass ? "text" : "password"} placeholder="Mínimo 8 caracteres" />
                        <button onClick={() => setShowNewPass((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888]">
                          {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-[#1A1A1A] mb-1.5 block">Confirmar nova senha</label>
                      <input className="input-dark w-full" type="password" placeholder="Repita a nova senha" />
                    </div>
                    <button onClick={handleSave} className="btn-primary flex items-center gap-2">
                      {saved ? <Check className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                      {saved ? "Senha alterada!" : "Alterar Senha"}
                    </button>
                  </div>
                </div>

                <div className="card p-6 space-y-4">
                  <h3 className="text-base font-semibold text-[#111111]">Autenticação de Dois Fatores</h3>
                  <div className="flex items-center justify-between bg-[#F8F8F7] border border-[#ECECEC] rounded-xl px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-[#111111]">2FA via Authenticator App</p>
                      <p className="text-xs text-[#888] mt-0.5">Google Authenticator ou Authy</p>
                    </div>
                    <Toggle enabled={twoFA} onChange={() => setTwoFA((v) => !v)} />
                  </div>
                  {twoFA && (
                    <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                      <p className="text-xs text-green-700 font-semibold">✓ 2FA ativado. Configure no seu app autenticador usando a chave: <span className="font-mono">AMND-AI-2FA-KEY</span></p>
                    </div>
                  )}
                </div>

                <div className="card p-6 space-y-4">
                  <h3 className="text-base font-semibold text-[#111111]">Sessões & Timeout</h3>
                  <div>
                    <label className="text-xs text-[#1A1A1A] mb-1.5 block">Timeout de sessão</label>
                    <select value={sessionTimeout} onChange={(e) => setSessionTimeout(e.target.value)} className="input-dark">
                      <option value="15">15 minutos</option>
                      <option value="30">30 minutos</option>
                      <option value="60">1 hora</option>
                      <option value="480">8 horas</option>
                      <option value="0">Nunca</option>
                    </select>
                  </div>
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3">
                    <p className="text-xs text-yellow-700">⚠️ Sessões abertas em outros dispositivos serão encerradas após {sessionTimeout === "0" ? "nunca" : `${sessionTimeout}min`} de inatividade.</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "appearance" && (
              <div className="space-y-5">
                <div className="card p-6 space-y-5">
                  <h3 className="text-base font-semibold text-[#111111]">Tema</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: "light", label: "Claro", icon: Sun, preview: "bg-white border-[#ECECEC]" },
                      { id: "dark", label: "Escuro", icon: Moon, preview: "bg-zinc-900 border-zinc-700" },
                      { id: "system", label: "Sistema", icon: Monitor, preview: "bg-gradient-to-br from-white to-zinc-900 border-[#ECECEC]" },
                    ].map((t) => {
                      const Icon = t.icon;
                      const isActive = theme === t.id;
                      return (
                        <button key={t.id} onClick={() => setTheme(t.id as typeof theme)}
                          className={cn("card p-4 flex flex-col items-center gap-3 transition-all", isActive ? "border-[#E88AB5] bg-[#FFF5F8]" : "hover:border-[#D9D9D9]")}>
                          <div className={cn("w-full h-16 rounded-xl border-2", t.preview, isActive ? "border-[#E88AB5]" : "border-[#ECECEC]")} />
                          <div className="flex items-center gap-2">
                            <Icon className={cn("w-4 h-4", isActive ? "text-[#D4729E]" : "text-[#888]")} />
                            <span className={cn("text-sm font-semibold", isActive ? "text-[#D4729E]" : "text-[#555]")}>{t.label}</span>
                            {isActive && <Check className="w-3.5 h-3.5 text-[#D4729E]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="card p-6 space-y-5">
                  <h3 className="text-base font-semibold text-[#111111]">Tipografia</h3>
                  <div>
                    <label className="text-xs text-[#1A1A1A] mb-2 block">Tamanho da fonte</label>
                    <div className="flex gap-2">
                      {[
                        { id: "small", label: "Pequena" },
                        { id: "medium", label: "Média" },
                        { id: "large", label: "Grande" },
                      ].map((f) => (
                        <button key={f.id} onClick={() => setFontSize(f.id)}
                          className={cn("flex-1 py-2 rounded-xl text-sm font-medium border transition-all",
                            fontSize === f.id ? "bg-[#FFE8F1] text-[#D4729E] border-[#F7B6D2]" : "bg-white text-[#555] border-[#ECECEC] hover:bg-[#F8F8F7]"
                          )}>
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-[#1A1A1A] mb-2 block">Cor de destaque</label>
                    <div className="flex gap-2">
                      {["#E88AB5", "#FF6B35", "#4D9EFF", "#A855F7", "#00E5A0", "#FFB800"].map((c) => (
                        <button key={c} className="w-8 h-8 rounded-full border-2 border-transparent hover:scale-110 transition-all"
                          style={{ background: c }} title={c} />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="card p-6 space-y-4">
                  <h3 className="text-base font-semibold text-[#111111]">Densidade da Interface</h3>
                  <div className="flex gap-2">
                    {[
                      { id: "compact", label: "Compacta" },
                      { id: "normal", label: "Normal" },
                      { id: "comfortable", label: "Confortável" },
                    ].map((d) => (
                      <button key={d.id} className="flex-1 py-2 rounded-xl text-sm font-medium border bg-white text-[#555] border-[#ECECEC] hover:bg-[#F8F8F7] transition-all">
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "api" && (
              <div className="card p-6 space-y-5">
                <h3 className="text-base font-semibold text-[#111111]">API Keys & Tokens</h3>
                <div className="space-y-4">
                  {(Object.entries({
                    read: "Amanda AI API Key (Read)",
                    write: "Amanda AI API Key (Write)",
                    webhook: "Webhook Secret",
                  }) as [keyof typeof apiKeys, string][]).map(([key, label]) => (
                    <div key={key}>
                      <label className="text-xs text-[#1A1A1A] mb-1.5 block">{label}</label>
                      <div className="flex gap-2">
                        <input className="input-dark flex-1 font-mono text-xs" type="password" value={apiKeys[key]} readOnly />
                        <button onClick={() => handleCopyKey(key, apiKeys[key])}
                          className="btn-secondary text-sm px-3 flex items-center gap-1.5 min-w-[80px] justify-center">
                          {copiedKey === key ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedKey === key ? "Copiado" : "Copiar"}
                        </button>
                        <button onClick={() => handleRegenKey(key)} className="btn-secondary text-sm px-3 flex items-center gap-1.5">
                          <RefreshCw className="w-3.5 h-3.5" />Regenerar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3">
                  <p className="text-xs text-yellow-700">⚠️ Nunca compartilhe suas API keys. Mantenha-as seguras e em variáveis de ambiente.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
