import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";
import { blindIndex, encrypt } from "../src/lib/crypto";

const prisma = new PrismaClient();

/**
 * Datos de demostración ficticios para probar el flujo completo sin usar
 * información clínica real.
 */
async function main() {
  const email = process.env.SEED_EMAIL ?? "demo@psicoagenda.app";
  const password = process.env.SEED_PASSWORD ?? "Demo1234!";

  const clinic = await prisma.clinic.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {},
    create: { id: "00000000-0000-0000-0000-000000000001", name: "Consultorio demo" },
  });

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      clinicId: clinic.id,
      fullName: "Alberto López",
      email,
      passwordHash: await hash(password),
      role: "owner",
    },
  });

  const existing = await prisma.patient.count({ where: { clinicId: clinic.id } });
  if (existing > 0) {
    console.log(`Datos demo ya presentes. Usuario: ${email}`);
    return;
  }

  const names = ["Ana Ruiz", "Carlos Méndez", "Lucía Ferrer"];
  const now = new Date();

  for (const [index, name] of names.entries()) {
    const patient = await prisma.patient.create({
      data: {
        clinicId: clinic.id,
        code: `P-${String(index + 1).padStart(4, "0")}`,
        fullName: encrypt(name),
        fullNameIdx: blindIndex(name),
        ageManual: 28 + index * 5,
        phone: encrypt(`55000000${index}${index}`),
        phoneIdx: blindIndex(`55000000${index}${index}`),
        createdById: user.id,
        currentConsult: {
          create: { reasons: encrypt("Manejo de estrés y organización personal.") },
        },
      },
    });

    const startsAt = new Date(now);
    startsAt.setDate(startsAt.getDate() + index);
    startsAt.setHours(17, 0, 0, 0);

    const appointment = await prisma.appointment.create({
      data: {
        clinicId: clinic.id,
        professionalId: user.id,
        patientId: patient.id,
        type: "consulta_individual",
        startsAt,
        durationMin: 60,
        modality: "presencial",
        status: "confirmada",
      },
    });

    await prisma.reminder.create({
      data: {
        clinicId: clinic.id,
        appointmentId: appointment.id,
        offsetMinutes: 1440,
        fireAt: new Date(startsAt.getTime() - 1440 * 60_000),
      },
    });

    const sessionDate = new Date(now);
    sessionDate.setDate(sessionDate.getDate() - 7);

    await prisma.clinicalSession.create({
      data: {
        clinicId: clinic.id,
        patientId: patient.id,
        professionalId: user.id,
        sessionNumber: 1,
        date: sessionDate,
        topic: encrypt("Primera entrevista"),
        pendingNext: encrypt("Revisar el registro de actividades de la semana."),
      },
    });
  }

  console.log(`Datos demo listos. Entra con ${email} / ${password}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
