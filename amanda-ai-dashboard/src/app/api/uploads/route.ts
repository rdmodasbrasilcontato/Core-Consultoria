import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const buckets = ["amanda-imagens", "amanda-audios", "amanda-docs"];
    const allFiles: Array<{
      id: string;
      name: string;
      bucket: string;
      tipo: string;
      size: number;
      created_at: string;
      url: string;
    }> = [];

    for (const bucket of buckets) {
      try {
        const { data, error } = await supabaseAdmin.storage.from(bucket).list("", {
          limit: 50,
          sortBy: { column: "created_at", order: "desc" },
        });

        if (error || !data) continue;

        for (const file of data) {
          if (file.name === ".emptyFolderPlaceholder") continue;
          const { data: urlData } = supabaseAdmin.storage.from(bucket).getPublicUrl(file.name);
          const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
          const tipo = ["jpg","jpeg","png","gif","webp"].includes(ext) ? "image"
            : ["mp3","ogg","wav","m4a"].includes(ext) ? "audio"
            : ["pdf"].includes(ext) ? "pdf"
            : "file";

          allFiles.push({
            id: file.id ?? file.name,
            name: file.name,
            bucket,
            tipo,
            size: file.metadata?.size ?? 0,
            created_at: file.created_at ?? new Date().toISOString(),
            url: urlData.publicUrl,
          });
        }
      } catch {
        // Bucket may not exist, skip silently
      }
    }

    allFiles.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return NextResponse.json({ data: allFiles });
  } catch (err) {
    console.error("uploads GET error:", err);
    return NextResponse.json({ error: "Erro ao listar uploads" }, { status: 500 });
  }
}
