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
    // Non-fatal
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();

    // Accept both camelCase (from UI) and snake_case
    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.name        !== undefined) update.name         = body.name;
    if (body.description !== undefined) update.description  = body.description;
    if (body.personality !== undefined) update.personality  = body.personality;
    if (body.prompt      !== undefined) update.prompt       = body.prompt;
    if (body.aiProvider  !== undefined) update.ai_provider  = body.aiProvider;
    if (body.ai_provider !== undefined) update.ai_provider  = body.ai_provider;
    if (body.model       !== undefined) update.model        = body.model;
    if (body.temperature !== undefined) update.temperature  = body.temperature;
    if (body.maxTokens   !== undefined) update.max_tokens   = body.maxTokens;
    if (body.max_tokens  !== undefined) update.max_tokens   = body.max_tokens;
    if (body.isActive    !== undefined) update.is_active    = body.isActive;
    if (body.is_active   !== undefined) update.is_active    = body.is_active;

    const { data, error } = await supabaseAdmin
      .from("agentes")
      .update(update)
      .eq("id", params.id)
      .select()
      .single();

    if (error) throw error;
    await notifyBackend();
    return NextResponse.json(data);
  } catch (err) {
    console.error("agentes PATCH error:", err);
    return NextResponse.json({ error: "Erro ao atualizar agente" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { error } = await supabaseAdmin
      .from("agentes")
      .delete()
      .eq("id", params.id);

    if (error) throw error;
    await notifyBackend();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("agentes DELETE error:", err);
    return NextResponse.json({ error: "Erro ao excluir agente" }, { status: 500 });
  }
}
