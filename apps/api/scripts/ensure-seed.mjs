import { spawn } from 'node:child_process';
import { PrismaPg } from '@prisma/adapter-pg';
// The script runs in the production image after the TypeScript build.
import { PrismaClient } from '../dist/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

try {
  const products = await prisma.product.count();
  const expectedProducts = Math.max(1, Number(process.env.SEED_COUNT ?? 300_000));

  if (products === expectedProducts) {
    console.log(`Seed omitido: existen exactamente ${products} productos.`);
  } else {
    console.log(
      `Seed requerido: hay ${products} productos y se esperan ${expectedProducts}. ` +
        'Regenerando la base...',
    );
    await new Promise((resolve, reject) => {
      const child = spawn('npx', ['--no-install', 'tsx', 'prisma/seed.ts'], {
        cwd: process.cwd(),
        stdio: 'inherit',
        shell: process.platform === 'win32',
      });
      child.on('error', reject);
      child.on('exit', (code) =>
        code === 0 ? resolve() : reject(new Error(`Seed terminó con código ${code}`)),
      );
    });
  }
} finally {
  await prisma.$disconnect();
}
