export type ClientTemperature = "cold" | "cool" | "warm" | "hot" | "fire";
export type ClientStatus = "lead" | "active" | "vip" | "inactive" | "closed";
// Backend-aligned follow-up types
export type FollowUpStatus = "pendente" | "enviado" | "respondido" | "falhou" | "cancelado" | "pausado";
export type TipoFollowup = "reativacao" | "abandono" | "pos_venda" | "engajamento" | "carrinho" | "loop_mensal";
export type EtapaFollowup = "20_min" | "3_horas" | "8_horas" | "1_dia" | "3_dias" | "7_dias" | "15_dias" | "30_dias";
export type EtapaFunil = "topo" | "meio" | "fundo" | "cliente" | "recompra";
export type NivelEngajamento = "frio" | "morno" | "quente" | "muito_quente" | "vip";
export type IntegrationStatus = "connected" | "disconnected" | "connecting" | "error";
export type WhatsAppProvider = "zapi" | "evolution" | "meta" | "ultramsg";
export type AIProvider = "openai" | "claude" | "gemini" | "grok" | "ollama";
export type StorageProvider = "cloudinary" | "s3" | "supabase";
export type Emotion = "happy" | "sad" | "neutral" | "excited" | "frustrated" | "curious" | "interested";
export type Intention = "buy" | "browse" | "support" | "complaint" | "inquiry" | "unknown";
export type KanbanColumn =
  | "new_leads"
  | "waiting"
  | "cold"
  | "warm"
  | "hot"
  | "fire"
  | "active"
  | "vip"
  | "post_sale"
  | "closed";

export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  photo?: string;
  city?: string;
  state?: string;
  tags: string[];
  leadScore: number;
  temperature: ClientTemperature;
  emotion: Emotion;
  intention: Intention;
  behavior: string;
  frequency: number;
  engagement: number;
  avgTicket: number;
  totalSpent: number;
  conversationCount: number;
  followUpCount: number;
  purchaseCount: number;
  lastInteraction: string;
  createdAt: string;
  kanbanColumn: KanbanColumn;
  status: ClientStatus;
  notes?: string;
  products: string[];
  categories: string[];
  agentId?: string;
  companyId: string;
}

export interface Conversation {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientPhoto?: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  emotion: Emotion;
  temperature: ClientTemperature;
  agentId: string;
  companyId: string;
  channel: "whatsapp" | "instagram" | "telegram";
  status: "active" | "closed" | "waiting";
  messages: Message[];
}

export interface Message {
  id: string;
  conversationId: string;
  content: string;
  type: "text" | "image" | "audio" | "video" | "document" | "sticker";
  from: "client" | "agent" | "system";
  timestamp: string;
  status: "sent" | "delivered" | "read" | "failed";
  mediaUrl?: string;
  transcription?: string;
  emotion?: Emotion;
}

export interface FollowUpContexto {
  emocao?: string;
  intencao?: string;
  produtos_mencionados?: string[];
  categorias?: string[];
  ocasiao?: string | null;
  urgencia?: boolean;
  proximo_passo?: string;
  probabilidade_compra?: number;
}

export interface FollowUp {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  message: string;
  mensagemGerada?: string;
  scheduledAt: string;
  sentAt?: string;
  status: FollowUpStatus;
  tipo: TipoFollowup;
  etapa: EtapaFollowup;
  etapaFunil: EtapaFunil;
  nivelEngajamento: NivelEngajamento;
  temperaturaLeadScore: number;
  context: string;
  contextoDetalhado?: FollowUpContexto;
  emotion: Emotion;
  score: number;
  tentativas: number;
  optOut: boolean;
  canceladoPor?: string;
  antispamHoje?: number;
  handoffAtivo?: boolean;
  response?: string;
  companyId: string;
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  personality: string;
  prompt: string;
  aiProvider: AIProvider;
  model: string;
  temperature: number;
  maxTokens: number;
  contextSize: number;
  isActive: boolean;
  companyId: string;
  createdAt: string;
  stats: {
    totalConversations: number;
    totalMessages: number;
    avgResponseTime: number;
    satisfactionRate: number;
  };
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  tags: string[];
  image?: string;
  isActive: boolean;
  companyId: string;
  totalSales: number;
  revenue: number;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  productCount: number;
  companyId: string;
}

export interface Integration {
  id: string;
  type: string;
  name: string;
  status: IntegrationStatus;
  config: Record<string, string>;
  lastSync?: string;
  companyId: string;
  stats?: Record<string, number | string>;
}

export interface WhatsAppInstance {
  id: string;
  provider: WhatsAppProvider;
  instanceId: string;
  token: string;
  clientToken?: string;
  baseUrl?: string;
  phone?: string;
  status: IntegrationStatus;
  qrCode?: string;
  messagesSent: number;
  messagesReceived: number;
  uptime: number;
  companyId: string;
}

export interface AIConfig {
  id: string;
  provider: AIProvider;
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
  contextSize: number;
  estimatedCost: number;
  tokensUsed: number;
  status: IntegrationStatus;
  companyId: string;
}

export interface Memory {
  id: string;
  clientId: string;
  clientName: string;
  type: "short" | "long" | "embedding";
  content: string;
  emotion?: Emotion;
  tags: string[];
  embedding?: number[];
  relevanceScore?: number;
  createdAt: string;
  expiresAt?: string;
  companyId: string;
}

export interface AnalyticsData {
  date: string;
  conversations: number;
  messages: number;
  leads: number;
  conversions: number;
  revenue: number;
  avgScore: number;
}

export interface MetricCard {
  title: string;
  value: string | number;
  change: number;
  changeType: "positive" | "negative" | "neutral";
  icon: string;
  color: string;
}

export interface Company {
  id: string;
  name: string;
  logo?: string;
  plan: "starter" | "pro" | "enterprise";
  createdAt: string;
  settings: {
    timezone: string;
    language: string;
    currency: string;
  };
}

export interface Log {
  id: string;
  level: "info" | "warn" | "error" | "debug" | "success";
  message: string;
  source: string;
  timestamp: string;
  details?: Record<string, unknown>;
  companyId: string;
}

export interface Prompt {
  id: string;
  name: string;
  description: string;
  content: string;
  type: "system" | "user" | "assistant" | "template";
  variables: string[];
  isActive: boolean;
  usageCount: number;
  companyId: string;
  createdAt: string;
}
