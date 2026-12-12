import { prisma } from "../src/lib/db";
import { seedDatabase } from "../src/lib/seed";

seedDatabase()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
