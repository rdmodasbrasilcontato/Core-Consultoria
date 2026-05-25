"use client";

import { Header } from "@/components/layout/Header";
import { cn } from "@/lib/utils";
import { useState, useRef, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Search, MessageCircle, Send, Smile, Bot, BotOff, X, Loader2, RefreshCw } from "lucide-react";

interface Cliente {
  id: string;
  nome: string;
  nome_preferido?: string;
  telefone: string;
  nivel_engajamento?: string;
  temperatura_lead: number;
}

interface Conversa {
  id: string;
  canal: string;
  status: string;
  ultima_mensagem?: string;
  ultima_mensagem_em?: string;
  quantidade_mensagens: number;
  emocao_detectada?: string;
  lead_score?: number;
  handoff_ativo: boolean;
  clientes: Cliente | null;
}

interface Mensagem {
  id: string;
  tipo: string;
  conteudo: string;
  direcao: string;
  origem?: string;
  emocao_detectada?: string;
  criado_em: string;
  arquivo_url?: string;
  transcricao_audio?: string;
  descricao_imagem?: string;
}

function getTempColor(t: number) {
  if (t >= 101) return "#E88AB5";
  if (t >= 76) return "#FF6B35";
  if (t >= 51) return "#FFB800";
  if (t >= 26) return "#A855F7";
  return "#4D9EFF";
}

function getEmotionEmoji(e?: string) {
  const map: Record<string, string> = {
    feliz: "😊", animado: "🤩", neutro: "😐", curioso: "🤔",
    ansioso: "😰", frustrado: "😤", triste: "😢", satisfeito: "😌",
  };
  return e ? (map[e.toLowerCase()] ?? "💬") : "💬";
}

function timeAgo(dt?: string) {
  if (!dt) return "";
  const d = Math.floor((Date.now() - new Date(dt).getTime()) / 1000);
  if (d < 60) return "agora";
  if (d < 3600) return `${Math.floor(d / 60)}min`;
  if (d < 86400) return `${Math.floor(d / 3600)}h`;
  return `${Math.floor(d / 86400)}d`;
}

function clientName(c: Cliente | null) {
  if (!c) return "Desconhecido";
  return c.nome_preferido || c.nome;
}

function clientInitials(c: Cliente | null) {
  return clientName(c).split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

const emojis = ["😊", "🥰", "💕", "✨", "🌟", "👍", "❤️", "😍", "🤩", "💪", "🙏", "🎉"];

function ConversationsContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id");

  const [convList, setConvList] = useState<Conversa[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [selected, setSelected] = useState<Conversa | null>(null);
  const [messages, setMessages] = useState<Mensagem[]>([]);
  const [msgLoading, setMsgLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [iaActive, setIaActive] = useState(true);
  const [emojiPanel, setEmojiPanel] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const loadConversas = useCallback(async () => {
    setListLoading(true);
    try {
      const res = await fetch("/api/conversas?limit=50");
      const data = await res.json();
      const list: Conversa[] = data.data ?? [];
      setConvList(list);

      // Select by URL param or first
      const target = initialId ? list.find((c) => c.id === initialId) : list[0];
      if (target) setSelected(target);
    } catch {
      // silent
    } finally {
      setListLoading(false);
    }
  }, [initialId]);

  useEffect(() => { loadConversas(); }, [loadConversas]);

  const loadMessages = useCallback(async (id: string) => {
    setMsgLoading(true);
    try {
      const res = await fetch(`/api/conversas/${id}`);
      const data = await res.json();
      setMessages(data.data ?? []);
    } catch {
      setMessages([]);
    } finally {
      setMsgLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selected) loadMessages(selected.id);
  }, [selected, loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const text = message.trim();
    if (!text || !selected) return;
    setSending(true);
    const optimistic: Mensagem = {
      id: `tmp-${Date.now()}`,
      tipo: "text",
      conteudo: text,
      direcao: "saida",
      criado_em: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setConvList((prev) => prev.map((c) =>
      c.id === selected.id ? { ...c, ultima_mensagem: text, ultima_mensagem_em: new Date().toISOString() } : c
    ));
    setMessage("");
    textareaRef.current?.focus();
    setSending(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleSelect = (conv: Conversa) => {
    setSelected(conv);
    setEmojiPanel(false);
  };

  const filtered = convList.filter((c) => {
    if (!search) return true;
    const name = clientName(c.clientes).toLowerCase();
    const phone = c.clientes?.telefone ?? "";
    return name.includes(search.toLowerCase()) || phone.includes(search);
  });

  return (
    <div className="flex flex-col h-screen">
      <Header title="Conversas" subtitle="Central de mensagens WhatsApp" />
      <div className="flex flex-1 overflow-hidden">

        {/* Lista de conversas */}
        <div className="w-80 flex-shrink-0 border-r border-[#ECECEC] flex flex-col">
          <div className="p-4 border-b border-[#ECECEC] flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1A1A1A]" />
              <input className="input-dark w-full pl-9 text-sm" placeholder="Buscar conversa..."
                value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <button onClick={loadConversas} title="Atualizar" className="btn-secondary p-2 flex-shrink-0">
              <RefreshCw className={cn("w-4 h-4", listLoading && "animate-spin")} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {listLoading ? (
              <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-[#D4729E]" /></div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <MessageCircle className="w-8 h-8 text-[#DDD] mb-3" />
                <p className="text-sm text-[#888]">Nenhuma conversa encontrada</p>
              </div>
            ) : filtered.map((conv) => {
              const color = getTempColor(conv.clientes?.temperatura_lead ?? 0);
              return (
                <button key={conv.id} onClick={() => handleSelect(conv)}
                  className={cn(
                    "w-full flex items-start gap-3 p-4 border-b border-[#ECECEC] text-left transition-all hover:bg-[#F8F8F7]",
                    selected?.id === conv.id && "bg-[#FFF5F8] border-l-2 border-l-[#E88AB5]"
                  )}>
                  <div className="w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center text-sm font-bold"
                    style={{ background: `${color}25`, border: `1px solid ${color}30`, color }}>
                    {clientInitials(conv.clientes)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-sm font-semibold text-[#111111] truncate">{clientName(conv.clientes)}</span>
                      <span className="text-xs text-[#1A1A1A] flex-shrink-0 ml-2">{timeAgo(conv.ultima_mensagem_em)}</span>
                    </div>
                    <p className="text-xs text-[#555] truncate">{conv.clientes?.telefone ?? ""}</p>
                    <p className="text-xs text-[#1A1A1A] truncate mt-0.5">{conv.ultima_mensagem ?? "—"}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs">{getEmotionEmoji(conv.emocao_detectada)}</span>
                      {conv.handoff_ativo && (
                        <span className="text-xs bg-yellow-500/10 text-yellow-600 border border-yellow-500/20 px-1.5 py-0.5 rounded-full">Handoff</span>
                      )}
                      <span className="text-xs text-[#AAA] ml-auto">{conv.quantidade_mensagens} msgs</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Área do chat */}
        {!selected ? (
          <div className="flex-1 flex items-center justify-center bg-[#FAFAFA]">
            <div className="text-center">
              <MessageCircle className="w-12 h-12 text-[#DDD] mx-auto mb-3" />
              <p className="text-sm text-[#888]">Selecione uma conversa</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header do chat */}
            <div className="flex items-center gap-4 px-6 py-4 border-b border-[#ECECEC] bg-white flex-shrink-0">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold"
                style={{
                  background: `${getTempColor(selected.clientes?.temperatura_lead ?? 0)}25`,
                  color: getTempColor(selected.clientes?.temperatura_lead ?? 0)
                }}>
                {clientInitials(selected.clientes)}
              </div>
              <div>
                <p className="text-sm font-semibold text-[#111111]">{clientName(selected.clientes)}</p>
                <p className="text-xs text-[#1A1A1A]">{selected.clientes?.telefone ?? ""}</p>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <span className="text-sm">{getEmotionEmoji(selected.emocao_detectada)}</span>
                <span className="text-xs text-[#888] bg-[#F3F3F2] border border-[#ECECEC] px-2 py-1 rounded-lg capitalize">{selected.canal}</span>
                <button
                  onClick={() => setIaActive((v) => !v)}
                  className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all",
                    iaActive ? "bg-green-500/10 border-green-500/20 text-green-700" : "bg-red-500/10 border-red-500/20 text-red-600"
                  )}>
                  {iaActive ? <Bot className="w-3.5 h-3.5" /> : <BotOff className="w-3.5 h-3.5" />}
                  IA {iaActive ? "Ativa" : "Pausada"}
                </button>
              </div>
            </div>

            {/* Mensagens */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-[#FAFAFA]">
              {msgLoading ? (
                <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-[#D4729E]" /></div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                  <MessageCircle className="w-8 h-8 text-[#DDD] mb-3" />
                  <p className="text-sm text-[#888]">Nenhuma mensagem ainda</p>
                </div>
              ) : messages.map((msg) => {
                const isOutgoing = msg.direcao === "saida";
                return (
                  <div key={msg.id} className={cn("flex", isOutgoing ? "justify-end" : "justify-start")}>
                    <div className={cn(
                      "max-w-[70%] px-4 py-3 rounded-2xl text-sm shadow-sm",
                      isOutgoing
                        ? "bg-[#E88AB5] text-white rounded-br-sm"
                        : "bg-white border border-[#ECECEC] text-[#222222] rounded-bl-sm"
                    )}>
                      {msg.tipo === "audio" && msg.transcricao_audio ? (
                        <p className="leading-relaxed italic">🎵 {msg.transcricao_audio}</p>
                      ) : msg.tipo === "image" && msg.descricao_imagem ? (
                        <p className="leading-relaxed">🖼️ {msg.descricao_imagem}</p>
                      ) : (
                        <p className="leading-relaxed whitespace-pre-wrap">{msg.conteudo}</p>
                      )}
                      <p className={cn("text-xs mt-1.5", isOutgoing ? "text-[#FFD6E7]" : "text-[#AAA]")}>
                        {new Date(msg.criado_em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                        {isOutgoing && <span className="ml-1">✓✓</span>}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-[#ECECEC] bg-white flex-shrink-0 relative">
              {emojiPanel && (
                <div className="absolute bottom-full left-4 mb-2 bg-white border border-[#ECECEC] rounded-2xl p-3 shadow-lg z-10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[#888]">Emojis</span>
                    <button onClick={() => setEmojiPanel(false)}><X className="w-3 h-3 text-[#888]" /></button>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {emojis.map((e) => (
                      <button key={e} onClick={() => { setMessage((m) => m + e); setEmojiPanel(false); }}
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#F3F3F2] rounded-lg text-lg transition-colors">
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex items-end gap-3 bg-[#F8F8F7] border border-[#ECECEC] rounded-2xl p-3 focus-within:border-[#E88AB5] transition-colors">
                <textarea
                  ref={textareaRef}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Digite uma mensagem... (Enter para enviar)"
                  className="flex-1 bg-transparent text-sm text-[#222222] placeholder:text-[#AAA] outline-none resize-none max-h-32"
                  rows={1}
                />
                <button onClick={() => setEmojiPanel((v) => !v)} className={cn("p-1.5 rounded-lg hover:bg-[#ECECEC] transition-colors", emojiPanel && "text-[#E88AB5]")}>
                  <Smile className="w-4 h-4 text-[#888]" />
                </button>
                <button onClick={handleSend} disabled={!message.trim() || sending}
                  className="btn-primary p-2.5 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed">
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-[#AAA] mt-1.5 text-center">Enter para enviar · Shift+Enter para nova linha</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ConversationsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="w-6 h-6 animate-spin text-[#D4729E]" /></div>}>
      <ConversationsContent />
    </Suspense>
  );
}
