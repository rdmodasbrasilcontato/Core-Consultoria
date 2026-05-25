"use client";

import {
  createContext, useCallback, useContext, useEffect, useRef, useState,
} from "react";
import { supabaseBrowser as supabase } from "@/lib/supabase-browser";

// ── Types matching API responses ─────────────────────────────────────────────

export interface Stats {
  totalClientes: number;
  conversasAtivas: number;
  followupsPendentes: number;
  followupsEnviadosHoje: number;
  followupsRespondidos: number;
  handoffsAtivos: number;
  leadsQuentes: number;
  mensagens24h: number;
  optOuts: number;
  taxaResposta: number;
}

export interface MsgDay {
  date: string;
  label: string;
  enviadas: number;
  recebidas: number;
}

export interface Analytics {
  mensagensDia: MsgDay[];
  followupsPorStatus: Array<{ status: string; count: number }>;
  pedidosPorStatus: Array<{ status: string; count: number; total: number }>;
  topClientes: Array<{
    id: string;
    nome: string;
    nome_preferido?: string;
    temperatura_lead: number;
    valor_total_gasto?: number;
    total_pedidos?: number;
  }>;
  emocoes: Array<{ emocao: string; count: number }>;
}

export interface Log {
  id: string;
  tipo: string;
  origem: string;
  mensagem: string;
  created_at: string;
}

interface RealtimeContextValue {
  stats: Stats | null;
  analytics: Analytics | null;
  logs: Log[];
  loadingStats: boolean;
  loadingAnalytics: boolean;
  loadingLogs: boolean;
  lastUpdated: Date | null;
  error: string | null;
  refetch: () => void;
}

// ── Context ──────────────────────────────────────────────────────────────────

const RealtimeContext = createContext<RealtimeContextValue>({
  stats: null,
  analytics: null,
  logs: [],
  loadingStats: true,
  loadingAnalytics: true,
  loadingLogs: true,
  lastUpdated: null,
  error: null,
  refetch: () => {},
});

export function useRealtime() {
  return useContext(RealtimeContext);
}

// ── Provider ─────────────────────────────────────────────────────────────────

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const statsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const analyticsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Fetchers ───────────────────────────────────────────────────────────────

  const fetchStats = useCallback(() => {
    fetch("/api/stats")
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) {
          setStats(d);
          setLastUpdated(new Date());
          setError(null);
        } else {
          setError(d.error);
        }
      })
      .catch(() => setError("Erro ao conectar"))
      .finally(() => setLoadingStats(false));
  }, []);

  const fetchAnalytics = useCallback(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) {
          setAnalytics(d);
          setLastUpdated(new Date());
        }
      })
      .catch(() => {})
      .finally(() => setLoadingAnalytics(false));
  }, []);

  const fetchLogs = useCallback(() => {
    fetch("/api/logs?limit=7")
      .then((r) => r.json())
      .then((d) => {
        setLogs(d.data ?? []);
        setLastUpdated(new Date());
      })
      .catch(() => {})
      .finally(() => setLoadingLogs(false));
  }, []);

  // ── Debounced schedulers (avoid hammering API on bulk inserts) ─────────────

  const scheduleStats = useCallback(() => {
    if (statsTimer.current) clearTimeout(statsTimer.current);
    statsTimer.current = setTimeout(fetchStats, 400);
  }, [fetchStats]);

  const scheduleAnalytics = useCallback(() => {
    if (analyticsTimer.current) clearTimeout(analyticsTimer.current);
    analyticsTimer.current = setTimeout(fetchAnalytics, 400);
  }, [fetchAnalytics]);

  const scheduleLogs = useCallback(() => {
    if (logsTimer.current) clearTimeout(logsTimer.current);
    logsTimer.current = setTimeout(fetchLogs, 400);
  }, [fetchLogs]);

  // ── Manual refetch exposed to consumers ────────────────────────────────────

  const refetch = useCallback(() => {
    fetchStats();
    fetchAnalytics();
    fetchLogs();
  }, [fetchStats, fetchAnalytics, fetchLogs]);

  // ── Initial load + Supabase Realtime subscriptions ────────────────────────

  useEffect(() => {
    fetchStats();
    fetchAnalytics();
    fetchLogs();

    const channel = supabase
      .channel("dashboard-realtime")
      // clientes → stats + analytics (top clientes, leads quentes, opt-outs)
      .on("postgres_changes", { event: "*", schema: "public", table: "clientes" }, () => {
        scheduleStats();
        scheduleAnalytics();
      })
      // conversas → stats (conversas ativas)
      .on("postgres_changes", { event: "*", schema: "public", table: "conversas" }, () => {
        scheduleStats();
      })
      // followups → stats + analytics (distribuição)
      .on("postgres_changes", { event: "*", schema: "public", table: "followups" }, () => {
        scheduleStats();
        scheduleAnalytics();
      })
      // handoffs → stats
      .on("postgres_changes", { event: "*", schema: "public", table: "handoffs" }, () => {
        scheduleStats();
      })
      // mensagens → stats + analytics (gráfico por dia)
      .on("postgres_changes", { event: "*", schema: "public", table: "mensagens" }, () => {
        scheduleStats();
        scheduleAnalytics();
      })
      // pedidos → analytics
      .on("postgres_changes", { event: "*", schema: "public", table: "pedidos" }, () => {
        scheduleAnalytics();
      })
      // emocao_analise → analytics
      .on("postgres_changes", { event: "*", schema: "public", table: "emocao_analise" }, () => {
        scheduleAnalytics();
      })
      // logs_sistema → atividade recente
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "logs_sistema" }, () => {
        scheduleLogs();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      if (statsTimer.current) clearTimeout(statsTimer.current);
      if (analyticsTimer.current) clearTimeout(analyticsTimer.current);
      if (logsTimer.current) clearTimeout(logsTimer.current);
    };
  }, [fetchStats, fetchAnalytics, fetchLogs, scheduleStats, scheduleAnalytics, scheduleLogs]);

  return (
    <RealtimeContext.Provider value={{
      stats, analytics, logs,
      loadingStats, loadingAnalytics, loadingLogs,
      lastUpdated, error, refetch,
    }}>
      {children}
    </RealtimeContext.Provider>
  );
}
