import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

const BACKEND_URL = process.env.AMANDA_BACKEND_URL ?? "http://localhost:3000";
const ADMIN_KEY   = process.env.AMANDA_ADMIN_KEY   ?? "";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("followup_schedule_dates")
      .select("*")
      .order("scheduled_at", { ascending: true });

    if (error) throw error;
    return NextResponse.json({ data: data ?? [] });
  } catch (err) {
    console.error("followup-dates GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar datas" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { dates } = await req.json() as {
      dates: Array<{ ordem: number; scheduled_at: string; label?: string; ativo: boolean }>;
    };

    if (!Array.isArray(dates)) {
      return NextResponse.json({ error: "dates deve ser um array" }, { status: 400 });
    }

    // Delete all
    await supabaseAdmin
      .from("followup_schedule_dates")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");

    // Insert new
    if (dates.length > 0) {
      const rows = dates.map((d, i) => ({
        ordem:        i + 1,
        scheduled_at: d.scheduled_at,
        label:        d.label ?? null,
        ativo:        d.ativo ?? true,
        atualizado_em: new Date().toISOString(),
      }));

      const { error } = await supabaseAdmin
        .from("followup_schedule_dates")
        .insert(rows);

      if (error) throw error;
    }

    // Signal backend to reload cache
    try {
      await fetch(`${BACKEND_URL}/admin/followup-dates/reload`, {
        method: "POST",
        headers: { "x-admin-key": ADMIN_KEY },
      });
    } catch {
      // Non-fatal
    }

    return NextResponse.json({ ok: true, total: dates.length });
  } catch (err) {
    console.error("followup-dates POST error:", err);
    return NextResponse.json({ error: "Erro ao salvar datas" }, { status: 500 });
  }
}
