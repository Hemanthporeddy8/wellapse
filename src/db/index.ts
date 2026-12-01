import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzleNodePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { Pool } from "pg";

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "profile" (
    "id" integer PRIMARY KEY NOT NULL,
    "name" text DEFAULT 'Friend' NOT NULL,
    "weight_kg" real DEFAULT 70 NOT NULL,
    "height_cm" real DEFAULT 170 NOT NULL,
    "age" integer DEFAULT 28 NOT NULL,
    "sex" text DEFAULT 'male' NOT NULL,
    "daily_calorie_goal" integer DEFAULT 2000 NOT NULL,
    "step_goal" integer DEFAULT 8000 NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "body_photos" (
    "id" serial PRIMARY KEY NOT NULL,
    "date" text NOT NULL,
    "image" text NOT NULL,
    "weight_kg" real,
    "note" text,
    "report" jsonb,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "body_photos_date_idx" ON "body_photos" ("date")`,
  `CREATE TABLE IF NOT EXISTS "food_logs" (
    "id" serial PRIMARY KEY NOT NULL,
    "date" text NOT NULL,
    "meal" text DEFAULT 'snack' NOT NULL,
    "name" text NOT NULL,
    "emoji" text,
    "calories" integer NOT NULL,
    "protein" real DEFAULT 0 NOT NULL,
    "carbs" real DEFAULT 0 NOT NULL,
    "fat" real DEFAULT 0 NOT NULL,
    "image" text,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "activities" (
    "id" serial PRIMARY KEY NOT NULL,
    "date" text NOT NULL,
    "type" text NOT NULL,
    "name" text NOT NULL,
    "duration_sec" integer DEFAULT 0 NOT NULL,
    "steps" integer DEFAULT 0 NOT NULL,
    "distance_m" real DEFAULT 0 NOT NULL,
    "calories" integer DEFAULT 0 NOT NULL,
    "details" jsonb,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "meditation_sessions" (
    "id" serial PRIMARY KEY NOT NULL,
    "date" text NOT NULL,
    "duration_sec" integer DEFAULT 0 NOT NULL,
    "poses" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
  )`,
];

type DbClient = NodePgDatabase;

const globalForDb = globalThis as typeof globalThis & {
  __welllapseDb?: DbClient;
  __welllapseInitPromise?: Promise<void>;
  __welllapsePool?: Pool;
  __welllapsePglite?: PGlite;
};

function wrapWithInit<T extends { query: (...args: never[]) => Promise<unknown> }>(
  target: T,
  ensureReady: () => Promise<void>,
): T {
  return new Proxy(target, {
    get(obj, prop, receiver) {
      if (prop === "query") {
        return async (...args: never[]) => {
          await ensureReady();
          return (obj.query as (...a: never[]) => Promise<unknown>)(...args);
        };
      }
      const value = Reflect.get(obj, prop, receiver);
      return typeof value === "function" ? value.bind(obj) : value;
    },
  });
}

async function runSchemaInit(execSql: (statement: string) => Promise<unknown>) {
  for (const statement of SCHEMA_STATEMENTS) {
    await execSql(statement);
  }
}

function getOrCreateDb(): DbClient {
  if (globalForDb.__welllapseDb) {
    return globalForDb.__welllapseDb;
  }

  const databaseUrl = process.env.DATABASE_URL;

  if (databaseUrl) {
    const pool =
      globalForDb.__welllapsePool ??
      new Pool({
        connectionString: databaseUrl,
      });
    globalForDb.__welllapsePool = pool;

    const ensureReady = () => {
      if (!globalForDb.__welllapseInitPromise) {
        globalForDb.__welllapseInitPromise = runSchemaInit((sql) => pool.query(sql)).catch((err) => {
          globalForDb.__welllapseInitPromise = undefined;
          throw err;
        });
      }
      return globalForDb.__welllapseInitPromise;
    };

    const wrappedPool = wrapWithInit(pool, ensureReady);
    globalForDb.__welllapseDb = drizzleNodePg(wrappedPool);
    return globalForDb.__welllapseDb;
  }

  // Fallback to embedded PGlite when DATABASE_URL is not configured (e.g., preview deployments).
  let pglite = globalForDb.__welllapsePglite;
  if (!pglite) {
    const dataDir = process.env.VERCEL ? "/tmp/welllapse-pglite" : ".pglite";
    try {
      pglite = new PGlite(dataDir);
    } catch {
      pglite = new PGlite();
    }
    globalForDb.__welllapsePglite = pglite;
  }

  const ensureReady = () => {
    if (!globalForDb.__welllapseInitPromise) {
      globalForDb.__welllapseInitPromise = (async () => {
        await pglite.waitReady;
        await runSchemaInit((sql) => pglite.query(sql));
      })().catch((err) => {
        globalForDb.__welllapseInitPromise = undefined;
        throw err;
      });
    }
    return globalForDb.__welllapseInitPromise;
  };

  const wrappedPglite = wrapWithInit(pglite, ensureReady);
  globalForDb.__welllapseDb = drizzlePglite(wrappedPglite) as unknown as DbClient;
  return globalForDb.__welllapseDb;
}

// Defer client creation until first query so Next.js build-time route collection never requires DATABASE_URL.
export const db: DbClient = new Proxy({} as DbClient, {
  get(_, prop) {
    const instance = getOrCreateDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
