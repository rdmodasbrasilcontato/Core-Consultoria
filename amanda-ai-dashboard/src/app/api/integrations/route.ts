import { NextResponse } from "next/server";

export async function GET() {
  try {
    // Try to reach the Amanda backend admin endpoint
    let backendStatus: Record<string, unknown> = {};
    let whatsappConnected = false;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const res = await fetch("http://localhost:3000/admin/status", {
        headers: { "x-admin-key": "amanda_admin_rdmodas_2025" },
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        backendStatus = await res.json();
        whatsappConnected = backendStatus?.whatsapp === true ||
          (backendStatus as any)?.whatsapp?.connected === true ||
          (backendStatus as any)?.status === "connected";
      }
    } catch {
      // Backend offline
    }

    return NextResponse.json({
      backend: {
        online: Object.keys(backendStatus).length > 0,
        data: backendStatus,
      },
      whatsapp: {
        connected: whatsappConnected,
        status: whatsappConnected ? "online" : "offline",
      },
      supabase: { connected: true, status: "online" },
      openai: { connected: true, status: "unknown" },
      redis: { connected: false, status: "unknown" },
    });
  } catch (err) {
    console.error("integrations GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar status das integrações" }, { status: 500 });
  }
}
