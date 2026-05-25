import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const now = new Date();
    const days7ago = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [
      mensagensPorDiaRes,
      followupStatusRes,
      pedidosStatusRes,
      topClientesRes,
      emocoesRes,
    ] = await Promise.all([
      supabaseAdmin
        .from("mensagens")
        .select("criado_em, direcao")
        .gte("criado_em", days7ago)
        .order("criado_em", { ascending: true }),
      supabaseAdmin
        .from("followups")
        .select("status"),
      supabaseAdmin
        .from("pedidos")
        .select("status, total"),
      supabaseAdmin
        .from("clientes")
        .select("id, nome, nome_preferido, temperatura_lead, valor_total_gasto, total_pedidos")
        .order("temperatura_lead", { ascending: false })
        .limit(10),
      supabaseAdmin
        .from("emocao_analise")
        .select("emocao")
        .gte("criado_em", days7ago)
        .limit(500),
    ]);

    // Group messages by day
    const msgByDay: Record<string, { enviadas: number; recebidas: number }> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      msgByDay[key] = { enviadas: 0, recebidas: 0 };
    }
    for (const msg of mensagensPorDiaRes.data ?? []) {
      const key = msg.criado_em?.slice(0, 10);
      if (key && msgByDay[key]) {
        if (msg.direcao === "saida") msgByDay[key].enviadas++;
        else msgByDay[key].recebidas++;
      }
    }
    const mensagensDia = Object.entries(msgByDay).map(([date, counts]) => ({
      date,
      label: new Date(date).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }),
      ...counts,
    }));

    // Followups by status
    const followupCounts: Record<string, number> = {};
    for (const f of followupStatusRes.data ?? []) {
      followupCounts[f.status] = (followupCounts[f.status] || 0) + 1;
    }
    const followupsPorStatus = Object.entries(followupCounts).map(([status, count]) => ({ status, count }));

    // Orders by status
    const pedidoCounts: Record<string, { count: number; total: number }> = {};
    for (const p of pedidosStatusRes.data ?? []) {
      if (!pedidoCounts[p.status]) pedidoCounts[p.status] = { count: 0, total: 0 };
      pedidoCounts[p.status].count++;
      pedidoCounts[p.status].total += p.total || 0;
    }
    const pedidosPorStatus = Object.entries(pedidoCounts).map(([status, data]) => ({ status, ...data }));

    // Emotions
    const emocaoCounts: Record<string, number> = {};
    for (const e of emocoesRes.data ?? []) {
      if (e.emocao) emocaoCounts[e.emocao] = (emocaoCounts[e.emocao] || 0) + 1;
    }
    const emocoes = Object.entries(emocaoCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([emocao, count]) => ({ emocao, count }));

    return NextResponse.json({
      mensagensDia,
      followupsPorStatus,
      pedidosPorStatus,
      topClientes: topClientesRes.data ?? [],
      emocoes,
    });
  } catch (err) {
    console.error("analytics GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar analytics" }, { status: 500 });
  }
}
