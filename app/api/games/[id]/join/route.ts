import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Oyuna katılım: tekillik ve puan yazımı dv_game_join RPC'sindedir. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ ok: false, error: "Giriş gerekli." }, { status: 401 });
  const { data, error } = await sb.rpc("dv_game_join", { p_game_id: id });
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  return NextResponse.json(data);
}
