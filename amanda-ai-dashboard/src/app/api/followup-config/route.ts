import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

const BACKEND_URL = process.env.AMANDA_BACKEND_URL ?? "http://localhost:3000";
const ADMIN_KEY   = process.env.AMANDA_ADMIN_KEY   ?? "";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("followup_sequence_config")
      .select("*")
      .order("ordem", { ascending: true });

    if (error) throw error;
    return NextResponse.json({ data: data ?? [] });
  } catch (err) {
    console.error("followup-config GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar configuração" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { steps } = await req.json() as {
      steps: Array<{
        ordem: number;
        etapa_key: string;
        label: string;
        delay_value: number;
        delay_unit: string;
        delay_ms: number;
        color: string;
        business_hours_only: boolean;
        ativo: boolean;
        mensagem_template?: string | null;
      }>;
    };

    if (!Array.isArray(steps) || steps.length === 0) {
      return NextResponse.json({ error: "steps deve ser um array não vazio" }, { status: 400 });
    }

    // Validate etapa_key uniqueness within the new config
    const keys = steps.map(s => s.etapa_key);
    if (new Set(keys).size !== keys.length) {
      return NextResponse.json({ error: "etapa_key duplicada na configuração" }, { status: 400 });
    }

    // 1. Delete all existing config
    const { error: delError } = await supabaseAdmin
      .from("followup_sequence_config")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000"); // delete all

    if (delError) throw delError;

    // 2. Insert new config
    const rows = steps.map(s => ({
      ordem:               s.ordem,
      etapa_key:           s.etapa_key,
      label:               s.label,
      delay_value:         s.delay_value,
      delay_unit:          s.delay_unit,
      delay_ms:            s.delay_ms,
      color:               s.color,
      business_hours_only: s.business_hours_only,
      ativo:               s.ativo ?? true,
      mensagem_template:   s.mensagem_template ?? null,
      atualizado_em:       new Date().toISOString(),
    }));

    const { error: insError } = await supabaseAdmin
      .from("followup_sequence_config")
      .insert(rows);

    if (insError) throw insError;

    // 3. Tell Amanda backend to reload its cache
    try {
      await fetch(`${BACKEND_URL}/admin/followup-config/reload`, {
        method: "POST",
        headers: { "x-admin-key": ADMIN_KEY },
      });
    } catch {
      // Non-fatal: backend will refresh naturally within 5 min
      console.warn("followup-config: backend cache reload skipped (backend unreachable)");
    }

    return NextResponse.json({ ok: true, total: steps.length });
  } catch (err) {
    console.error("followup-config POST error:", err);
    return NextResponse.json({ error: "Erro ao salvar configuração" }, { status: 500 });
  }
}
