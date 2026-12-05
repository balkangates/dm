import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Görev tamamlama: doğrulama ve puan yazımı dv_task_complete RPC'sindedir (istemciye güvenilmez). */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ ok: false, error: "Giriş gerekli." }, { status: 401 });
  const { data, error } = await sb.rpc("dv_task_complete", { p_task_id: id });
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  return NextResponse.json(data);
}
