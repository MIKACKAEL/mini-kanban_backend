import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    'DATABASE_URL is not defined. Copy .env.example to .env before running the seed.',
  );
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

/**
 * Identifiants fixes : le seed reste idempotent et peut être rejoué
 * sans créer de doublons.
 */
const MEMBERS = [
  { id: '00000000-0000-4000-8000-000000000001', name: 'Arvin' },
  { id: '00000000-0000-4000-8000-000000000002', name: 'Jean' },
  { id: '00000000-0000-4000-8000-000000000003', name: 'Mickael' },
  { id: '00000000-0000-4000-8000-000000000004', name: 'Sarah' },
];

async function main(): Promise<void> {
  for (const member of MEMBERS) {
    await prisma.user.upsert({
      where: { id: member.id },
      update: { name: member.name },
      create: member,
    });
  }

  console.log(`Seed terminé : ${MEMBERS.length} membres disponibles.`);
}

main()
  .catch((error: unknown) => {
    console.error('Échec du seed :', error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
