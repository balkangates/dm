import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/db";
import { games, gameParticipations, users, earnings } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSessionUser, SESSION_COOKIE } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  const user = await getSessionUser(cookieStore.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });

  const { id } = await params;
  const gameId = Number(id);
  const rows = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
  const game = rows[0];
  if (!game || !game.isActive) return NextResponse.json({ error: "Oyun bulunamadı" }, { status: 404 });

  const existing = await db
    .select({ id: gameParticipations.id })
    .from(gameParticipations)
    .where(and(eq(gameParticipations.userId, user.id), eq(gameParticipations.gameId, gameId)))
    .limit(1);
  if (existing.length) {
    return NextResponse.json({ error: "Bu oyuna zaten katıldınız" }, { status: 409 });
  }

  // Prototip: katılım sonrası oyun tamamlanmış sayılır, ödül puanı işlenir
  await db.insert(gameParticipations).values({
    userId: user.id,
    gameId,
    score: game.rewardPoints,
    completed: true,
  });

  await db
    .update(users)
    .set({ gamePoints: user.gamePoints + game.rewardPoints })
    .where(eq(users.id, user.id));

  await db.insert(earnings).values({
    userId: user.id,
    type: "game",
    amount: "0",
    points: game.rewardPoints,
    status: "approved",
    description: `Oyun: ${game.name}`,
  });

  return NextResponse.json({ ok: true, points: game.rewardPoints });
}
