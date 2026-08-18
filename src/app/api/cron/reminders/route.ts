import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notificationBody } from "@/lib/reminders";
import { sendPushToUser } from "@/lib/push";
import { timeUntil } from "@/lib/dates";

export const dynamic = "force-dynamic";

/**
 * Worker de recordatorios. Cada ejecución envía los recordatorios vencidos y
 * los marca como enviados, de modo que reintentar la ejecución es idempotente.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const now = new Date();
  const due = await prisma.reminder.findMany({
    where: { status: "pendiente", enabled: true, fireAt: { lte: now } },
    take: 200,
    include: {
      appointment: { select: { professionalId: true, startsAt: true, id: true } },
      workshop: { select: { startsAt: true, id: true } },
    },
  });

  let sent = 0;

  for (const reminder of due) {
    const claimed = await prisma.reminder.updateMany({
      where: { id: reminder.id, status: "pendiente" },
      data: { status: "enviado", sentAt: now },
    });
    if (claimed.count === 0) continue;

    const startsAt = reminder.appointment?.startsAt ?? reminder.workshop?.startsAt;
    const when = startsAt ? `en ${timeUntil(startsAt, now)}` : "pronto";
    const kind = reminder.workshop ? "taller" : reminder.appointment ? "consulta" : "personalizado";
    const userId = reminder.appointment?.professionalId ?? reminder.userId;
    if (!userId) continue;

    sent += await sendPushToUser(userId, {
      title: "PsicoAgenda",
      body: notificationBody(kind, when),
      url: reminder.appointment ? `/agenda/${reminder.appointment.id}` : "/agenda",
    });
  }

  return NextResponse.json({ procesados: due.length, enviados: sent });
}
