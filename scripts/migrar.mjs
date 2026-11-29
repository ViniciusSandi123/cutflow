// Aplica as migrações da pasta ./drizzle no banco de DATABASE_URL.
// Roda sozinho no `npm run build` (inclusive na Vercel).
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

// Em desenvolvimento, lê o .env.local (na Vercel as variáveis já vêm do ambiente).
if (!process.env.DATABASE_URL) {
  try {
    process.loadEnvFile('.env.local');
  } catch {}
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.warn('[migrar] DATABASE_URL não definida: pulei as migrações. Conecte o banco e faça um novo deploy.');
  process.exit(0);
}

const pool = new pg.Pool({ connectionString: url, max: 1 });
try {
  await migrate(drizzle(pool), { migrationsFolder: './drizzle' });
  console.log('[migrar] Banco atualizado.');
} finally {
  await pool.end();
}
