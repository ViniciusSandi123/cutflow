import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export type Banco = NodePgDatabase<typeof schema>;

// Em desenvolvimento o Next recarrega os módulos; guardamos o pool no globalThis para não abrir conexões a cada recarga.
const global = globalThis as unknown as { cutflowPool?: Pool };

function criarPool() {
  if (!process.env.DATABASE_URL) {
    console.warn('[CutFlow] DATABASE_URL não definida: configure o Postgres (veja o README).');
  }
  return new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
}

const pool = global.cutflowPool ?? criarPool();
if (process.env.NODE_ENV !== 'production') global.cutflowPool = pool;

export const db: Banco = drizzle(pool, { schema });
