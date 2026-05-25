import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const [
      clientesRes,
      conversasRes,
      followupsPendentesRes,
      followupsEnviadosHojeRes,
      followupsRespondidosRes,
      handoffsRes,
      leadsQuentesRes,
      mensagens24hRes,
      optOutRes,
    ] = await Promise.all([
      supabaseAdmin.from("clientes").select("id", { count: "exact", head: true }).eq("opt_out", false),
      supabaseAdmin.from("conversas").select("id", { count: "exact", head: true }).eq("status", "ativa"),
      supabaseAdmin.from("followups").select("id", { count: "exact", head: true }).eq("status", "pendente"),
      supabaseAdmin.from("followups").select("id", { count: "exact", head: true }).eq("status", "enviado").gte("enviado_em", new Date(new Date().setHours(0,0,0,0)).toISOString()),
      supabaseAdmin.from("followups").select("id", { count: "exact", head: true }).eq("respondido", true),
      supabaseAdmin.from("handoffs").select("id", { count: "exact", head: true }).eq("status", "ativo"),
      supabaseAdmin.from("clientes").select("id", { count: "exact", head: true }).gte("temperatura_lead", 51).eq("opt_out", false),
      supabaseAdmin.from("mensagens").select("id", { count: "exact", head: true }).eq("direcao", "entrada").gte("criado_em", new Date(Date.now() - 24*60*60*1000).toISOString()),
      supabaseAdmin.from("clientes").select("id", { count: "exact", head: true }).eq("opt_out", true),
    ]);

    const totalFollowupsEnviados = (followupsEnviadosHojeRes.count ?? 0) + (followupsRespondidosRes.count ?? 0);
    const taxaResposta = totalFollowupsEnviados > 0
      ? Math.round(((followupsRespondidosRes.count ?? 0) / totalFollowupsEnviados) * 100)
      : 0;

    return NextResponse.json({
      totalClientes:       clientesRes.count ?? 0,
      conversasAtivas:     conversasRes.count ?? 0,
      followupsPendentes:  followupsPendentesRes.count ?? 0,
      followupsEnviadosHoje: followupsEnviadosHojeRes.count ?? 0,
      followupsRespondidos: followupsRespondidosRes.count ?? 0,
      handoffsAtivos:      handoffsRes.count ?? 0,
      leadsQuentes:        leadsQuentesRes.count ?? 0,
      mensagens24h:        mensagens24hRes.count ?? 0,
      optOuts:             optOutRes.count ?? 0,
      taxaResposta,
    });
  } catch (err) {
    console.error("Stats error:", err);
    return NextResponse.json({ error: "Erro ao buscar stats" }, { status: 500 });
  }
}
