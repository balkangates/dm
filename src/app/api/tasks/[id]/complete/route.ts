import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/db";
import { tasks, taskCompletions, users, earnings } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSessionUser, SESSION_COOKIE } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  const user = await getSessionUser(cookieStore.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });

  const { id } = await params;
  const taskId = Number(id);
  const rows = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  const task = rows[0];
  if (!task || !task.isActive) return NextResponse.json({ error: "Görev bulunamadı" }, { status: 404 });
  if (task.expiresAt && task.expiresAt < new Date()) {
    return NextResponse.json({ error: "Görev süresi dolmuş" }, { status: 400 });
  }

  // Aynı görev birden fazla kez tamamlanamaz
  const existing = await db
    .select({ id: taskCompletions.id })
    .from(taskCompletions)
    .where(and(eq(taskCompletions.userId, user.id), eq(taskCompletions.taskId, taskId)))
    .limit(1);
  if (existing.length) {
    return NextResponse.json({ error: "Bu görevi zaten tamamladınız" }, { status: 409 });
  }

  await db.insert(taskCompletions).values({
    userId: user.id,
    taskId,
    status: "approved",
    points: task.rewardPoints,
  });

  await db
    .update(users)
    .set({ gamePoints: user.gamePoints + task.rewardPoints })
    .where(eq(users.id, user.id));

  await db.insert(earnings).values({
    userId: user.id,
    type: "task",
    amount: "0",
    points: task.rewardPoints,
    status: "approved",
    description: `Görev: ${task.title}`,
  });

  return NextResponse.json({ ok: true, points: task.rewardPoints });
}
