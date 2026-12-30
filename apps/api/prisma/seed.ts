import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { hash } from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)) });
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});
const count = Math.max(1, Number(process.env.SEED_COUNT ?? 300_000));
let state = Number(process.env.SEED ?? 42) >>> 0;
const random = () =>
  (state = (state * 1664525 + 1013904223) >>> 0) / 4294967296;
async function main() {
  const started = performance.now();
  await prisma.analysisRun.deleteMany();
  await prisma.product.deleteMany();
  const categories = await Promise.all(
    ['Electrónica', 'Herramientas', 'Oficina', 'Hogar', 'Logística'].map(
      (name) =>
        prisma.category.upsert({
          where: { name },
          update: {},
          create: { name },
        }),
    ),
  );
  const suppliers = await Promise.all(
    [
      ['LUMA', 'Luma Supply'],
      ['PAMPA', 'Pampa Norte'],
      ['ORBE', 'Orbe Distribución'],
    ].map(([code, name]) =>
      prisma.supplier.upsert({
        where: { code },
        update: { name },
        create: { code, name },
      }),
    ),
  );
  const warehouses = await Promise.all(
    [
      ['DELTA', 'Delta', 'Sur'],
      ['NORTE', 'Norte', 'Norte'],
      ['CENTRAL', 'Central', 'Centro'],
    ].map(([code, name, region]) =>
      prisma.warehouse.upsert({
        where: { code },
        update: { name, region },
        create: { code, name, region },
      }),
    ),
  );
  await prisma.user.upsert({
    where: { email: 'admin@nexostock.local' },
    update: {},
    create: {
      email: 'admin@nexostock.local',
      passwordHash: await hash('Admin123!', 12),
      role: 'ADMIN',
    },
  });
  await prisma.user.upsert({
    where: { email: 'operator@nexostock.local' },
    update: {},
    create: {
      email: 'operator@nexostock.local',
      passwordHash: await hash('Operator123!', 12),
      role: 'OPERATOR',
    },
  });
  for (let offset = 0; offset < count; offset += 5000) {
    const rows = Array.from(
      { length: Math.min(5000, count - offset) },
      (_, i) => {
        const n = offset + i + 1,
          stock = Math.floor(random() * 501);
        return {
          sku: `NX-${String(n).padStart(7, '0')}`,
          name: `Producto sintético ${n}`,
          categoryId: categories[Math.floor(random() * categories.length)].id,
          supplierId: suppliers[Math.floor(random() * suppliers.length)].id,
          warehouseId: warehouses[Math.floor(random() * warehouses.length)].id,
          stock,
          reservedStock: Math.floor(random() * (stock + 1)),
          unitPrice: (5 + random() * 4995).toFixed(2),
          status: (['ACTIVE', 'PAUSED', 'DISCONTINUED'] as const)[
            Math.floor(random() * 3)
          ],
        };
      },
    );
    await prisma.product.createMany({ data: rows });
    process.stdout.write(`\r${Math.min(offset + 5000, count)}/${count}`);
  }
  console.log(
    `\nSeed completado en ${Math.round(performance.now() - started)} ms`,
  );
}
main().finally(() => prisma.$disconnect());
