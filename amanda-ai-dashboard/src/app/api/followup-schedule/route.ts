import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

const BACKEND_URL = process.env.AMANDA_BACKEND_URL ?? "http://localhost:3000";
const ADMIN_KEY   = process.env.AMANDA_ADMIN_KEY   ?? "";

export interface FollowupSchedule {
  steps: number[];       // Intervalos em dias entre cada passo, ex: [1, 3, 7, 14, 30]
  loop_days: number | null; // null = sem loop | 7 = semanal | 14 = quinzenal | 28/30 = mensal
}

const DEFAULT_SCHEDULE: FollowupSchedule = {
  steps: [1, 3, 7, 14, 30],
  loop_days: null,
};

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("system_settings")
      .select("value")
      .eq("key", "followup_schedule")
      .single();

    if (error && error.code !== "PGRST116") throw error;

    const schedule: FollowupSchedule = data?.value
      ? JSON.parse(data.value)
      : DEFAULT_SCHEDULE;

    return NextResponse.json({ schedule });
  } catch (err) {
    console.error("followup-schedule GET error:", err);
    return NextResponse.json({ schedule: DEFAULT_SCHEDULE });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { schedule } = await req.json() as { schedule: FollowupSchedule };

    if (!schedule || !Array.isArray(schedule.steps)) {
      return NextResponse.json({ error: "Formato inválido" }, { status: 400 });
    }

    const cleaned: FollowupSchedule = {
      steps: schedule.steps
        .map(Number)
        .filter(n => n >= 1 && n <= 30),
      loop_days: schedule.loop_days ?? null,
    };

    const { error } = await supabaseAdmin
      .from("system_settings")
      .upsert(
        { key: "followup_schedule", value: JSON.stringify(cleaned), atualizado_em: new Date().toISOString() },
        { onConflict: "key" }
      );

    if (error) throw error;

    try {
      await fetch(`${BACKEND_URL}/admin/followup-schedule/reload`, {
        method: "POST",
        headers: { "x-admin-key": ADMIN_KEY },
      });
    } catch { /* non-fatal */ }

    return NextResponse.json({ ok: true, schedule: cleaned });
  } catch (err) {
    console.error("followup-schedule POST error:", err);
    return NextResponse.json({ error: "Erro ao salvar sequência" }, { status: 500 });
  }
}
