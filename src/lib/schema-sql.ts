/** SQLite tables for a fresh demo file. Kept in sync with prisma/schema.prisma. */
export const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "Planner" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS "Trainer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "maxTravelMinutes" INTEGER NOT NULL,
    "specialties" TEXT NOT NULL DEFAULT '[]',
    "icsUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "BusyBlock" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "trainerId" TEXT NOT NULL,
    "start" DATETIME NOT NULL,
    "end" DATETIME NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'local',
    CONSTRAINT "BusyBlock_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "Trainer" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS "TrainingRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "defaultCity" TEXT NOT NULL,
    "defaultVenue" TEXT NOT NULL DEFAULT '',
    "travelMode" TEXT NOT NULL DEFAULT 'automatic',
    "fixedBufferMin" INTEGER NOT NULL DEFAULT 45,
    "overlapThreshold" TEXT NOT NULL DEFAULT '60',
    "status" TEXT NOT NULL DEFAULT 'open',
    "confirmedTrainerId" TEXT,
    "confirmedTrainerName" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "RequestDate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "requestId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "city" TEXT NOT NULL DEFAULT '',
    "venue" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "RequestDate_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "TrainingRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS "Outreach" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "requestId" TEXT NOT NULL,
    "trainerId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "note" TEXT NOT NULL DEFAULT '',
    "snapshot" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" DATETIME,
    CONSTRAINT "Outreach_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "TrainingRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Outreach_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "Trainer" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS "TravelCache" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "origin" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "dayType" TEXT NOT NULL,
    "timeSlot" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,
    "source" TEXT NOT NULL,
    "recognized" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Planner_email_key" ON "Planner"("email")`,
  `CREATE INDEX IF NOT EXISTS "BusyBlock_trainerId_idx" ON "BusyBlock"("trainerId")`,
  `CREATE INDEX IF NOT EXISTS "RequestDate_requestId_idx" ON "RequestDate"("requestId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Outreach_token_key" ON "Outreach"("token")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Outreach_requestId_trainerId_key" ON "Outreach"("requestId", "trainerId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "TravelCache_origin_destination_dayType_timeSlot_key" ON "TravelCache"("origin", "destination", "dayType", "timeSlot")`,
];
