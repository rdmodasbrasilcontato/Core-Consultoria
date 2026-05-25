import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

const BACKEND_URL = process.env.AMANDA_BACKEND_URL ?? "http://localhost:3000";
const ADMIN_KEY   = process.env.AMANDA_ADMIN_KEY   ?? "";

async function notifyBackend() {
  try {
    await fetch(`${BACKEND_URL}/admin/agent/reload`, {
      method: "POST",
      headers: { "x-admin-key": ADMIN_KEY },
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Non-fatal: backend refreshes on its own cycle
  }
}

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("agentes")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ data: data ?? [] });
  } catch (err) {
    console.error("agentes GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar agentes" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const row = {
      name:         body.name,
      description:  body.description ?? "",
      personality:  body.personality ?? "",
      prompt:       body.prompt ?? "",
      ai_provider:  body.aiProvider ?? body.ai_provider ?? "openai",
      model:        body.model ?? "gpt-4o",
      temperature:  body.temperature ?? 0.7,
      max_tokens:   body.maxTokens ?? body.max_tokens ?? 2048,
      context_size: body.contextSize ?? body.context_size ?? 16000,
      is_active:    body.isActive ?? body.is_active ?? true,
      company_id:   body.companyId ?? body.company_id ?? "company-1",
      created_at:   new Date().toISOString(),
      updated_at:   new Date().toISOString(),
    };

    const { data, error } = await supabaseAdmin
      .from("agentes")
      .insert(row)
      .select()
      .single();

    if (error) throw error;
    await notifyBackend();
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    console.error("agentes POST error:", err);
    return NextResponse.json({ error: "Erro ao criar agente" }, { status: 500 });
  }
}
