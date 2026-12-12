import type { Prisma, PrismaClient } from "@prisma/client";
import { DEMO_EMAIL } from "@/lib/constants";
import { prepareDatabase, prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { zonedLocalToUtc } from "@/lib/time";

type Db = PrismaClient | Prisma.TransactionClient;

let seeded = false;
let seeding: Promise<void> | null = null;

export function ensureSeeded(): Promise<void> {
  if (seeded) return Promise.resolve();
  if (!seeding) {
    seeding = (async () => {
      await prepareDatabase();
      await seedDatabase();
      seeded = true;
    })().catch((error: unknown) => {
      seeding = null;
      throw error;
    });
  }
  return seeding;
}

export async function seedDatabase(): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const existing = await tx.planner.findUnique({ where: { email: DEMO_EMAIL } });
    if (existing) return;
    await seedInto(tx);
  });
}

async function seedInto(db: Db): Promise<void> {

  await db.planner.create({
    data: {
      name: "Alex Martens",
      email: DEMO_EMAIL,
      passwordHash: hashPassword("demo-plankracht"),
    },
  });

  const sanne = await createTrainer(db, {
    name: "Sanne Veldhuis",
    email: "sanne.veldhuis@example.com",
    phone: "06 4100 1001",
    city: "Utrecht",
    maxTravelMinutes: 60,
    specialties: ["feedback", "communicatie", "leiderschap"],
  });
  const thomas = await createTrainer(db, {
    name: "Thomas Berg",
    email: "thomas.berg@example.com",
    phone: "06 4100 1002",
    city: "Amsterdam",
    maxTravelMinutes: 50,
    specialties: ["didactiek", "train-de-trainer"],
  });
  await createTrainer(db, {
    name: "Fatima El Amrani",
    email: "fatima.elamrani@example.com",
    phone: "06 4100 1003",
    city: "Rotterdam",
    maxTravelMinutes: 75,
    specialties: ["diversiteit", "communicatie"],
  });
  const lisa = await createTrainer(db, {
    name: "Lisa Vermeer",
    email: "lisa.vermeer@example.com",
    phone: "06 4100 1004",
    city: "Den Haag",
    maxTravelMinutes: 70,
    specialties: ["feedback", "coaching"],
  });
  await createTrainer(db, {
    name: "Joris Dekker",
    email: "joris.dekker@example.com",
    phone: "06 4100 1005",
    city: "Eindhoven",
    maxTravelMinutes: 90,
    specialties: ["sales", "onderhandelen"],
  });
  await createTrainer(db, {
    name: "Noor Bakker",
    email: "noor.bakker@example.com",
    phone: "06 4100 1006",
    city: "Groningen",
    maxTravelMinutes: 120,
    specialties: ["persoonlijke effectiviteit", "timemanagement"],
  });
  const mehdi = await createTrainer(db, {
    name: "Mehdi Yilmaz",
    email: "mehdi.yilmaz@example.com",
    phone: "06 4100 1007",
    city: "Arnhem",
    maxTravelMinutes: 75,
    specialties: ["teamwork", "samenwerken"],
  });
  await createTrainer(db, {
    name: "Eva Kuipers",
    email: "eva.kuipers@example.com",
    phone: "06 4100 1008",
    city: "Maastricht",
    maxTravelMinutes: 90,
    specialties: ["vitaliteit", "verzuim"],
    icsUrl: "/api/demo-ics/eva",
  });

  await db.busyBlock.createMany({
    data: [
      block(sanne.id, "2027-01-21", "13:00", "14:00"),
      block(lisa.id, "2027-01-19", "08:00", "17:00"),
      block(mehdi.id, "2027-01-28", "09:00", "17:00"),
      block(thomas.id, "2027-03-02", "10:00", "12:00"),
    ],
  });

  await createRequest(db, {
    clientName: "Zorggroep Horizon",
    title: "Feedback in de praktijk",
    defaultCity: "Utrecht",
    defaultVenue: "Academiegebouw",
    dates: [
      { date: "2027-01-19", startTime: "09:00", endTime: "12:30", city: "", venue: "" },
      { date: "2027-01-21", startTime: "13:00", endTime: "16:30", city: "Rotterdam", venue: "WTC Beursplein" },
      { date: "2027-01-28", startTime: "09:30", endTime: "16:30", city: "Amsterdam", venue: "Pakhuis de Zwijger" },
    ],
  });

  await createRequest(db, {
    clientName: "Gemeente Lindenhoven",
    title: "Omgaan met weerstand",
    defaultCity: "Amersfoort",
    defaultVenue: "Stadhuis",
    dates: [{ date: "2027-02-03", startTime: "09:00", endTime: "12:30", city: "", venue: "" }],
  });

  await createRequest(db, {
    clientName: "Bureau Noordlicht",
    title: "Timemanagement voor teams",
    defaultCity: "Groningen",
    defaultVenue: "Forum Groningen",
    dates: [{ date: "2027-02-10", startTime: "18:30", endTime: "21:00", city: "", venue: "" }],
  });
}

async function createTrainer(
  db: Db,
  input: {
    name: string;
    email: string;
    phone: string;
    city: string;
    maxTravelMinutes: number;
    specialties: string[];
    icsUrl?: string;
  },
) {
  return db.trainer.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      city: input.city,
      maxTravelMinutes: input.maxTravelMinutes,
      specialties: JSON.stringify(input.specialties),
      icsUrl: input.icsUrl,
    },
  });
}

function block(trainerId: string, date: string, start: string, end: string) {
  return {
    trainerId,
    start: zonedLocalToUtc(date, start),
    end: zonedLocalToUtc(date, end),
    source: "local",
  };
}

async function createRequest(
  db: Db,
  input: {
    clientName: string;
    title: string;
    defaultCity: string;
    defaultVenue: string;
    dates: Array<{ date: string; startTime: string; endTime: string; city: string; venue: string }>;
  },
) {
  return db.trainingRequest.create({
    data: {
      clientName: input.clientName,
      title: input.title,
      defaultCity: input.defaultCity,
      defaultVenue: input.defaultVenue,
      dates: {
        create: input.dates.map((date, index) => ({ ...date, sortOrder: index })),
      },
    },
  });
}
