import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { DEFAULT_DESSERTS } from "./constants";

function getDatabaseUrl(): string {
  return (
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    ""
  );
}

export function isNeonConfigured(): boolean {
  return Boolean(getDatabaseUrl());
}

let cachedSql: NeonQueryFunction<false, false> | null = null;
let schemaInitPromise: Promise<void> | null = null;

export function getNeonSql(): NeonQueryFunction<false, false> | null {
  const url = getDatabaseUrl();
  if (!url) return null;
  if (!cachedSql) {
    cachedSql = neon(url);
  }
  return cachedSql;
}

export async function ensureNeonSchema(): Promise<void> {
  const sql = getNeonSql();
  if (!sql) return;

  if (!schemaInitPromise) {
    schemaInitPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS desserts (
          id text PRIMARY KEY,
          day_number integer NOT NULL UNIQUE,
          day_label text NOT NULL,
          name text NOT NULL,
          author text DEFAULT '',
          active boolean NOT NULL DEFAULT true,
          created_at timestamptz NOT NULL DEFAULT now()
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS votes (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          dessert_id text NOT NULL REFERENCES desserts(id) ON DELETE CASCADE,
          voter_raw text NOT NULL,
          voter_identifier text NOT NULL,
          sabor smallint NOT NULL CHECK (sabor BETWEEN 1 AND 5),
          textura smallint NOT NULL CHECK (textura BETWEEN 1 AND 5),
          presentacion smallint NOT NULL CHECK (presentacion BETWEEN 1 AND 5),
          originalidad smallint NOT NULL CHECK (originalidad BETWEEN 1 AND 5),
          repetir smallint NOT NULL CHECK (repetir BETWEEN 1 AND 5),
          comment text DEFAULT '' CHECK (char_length(comment) <= 150),
          created_at timestamptz NOT NULL DEFAULT now(),
          CONSTRAINT votes_unique_voter_per_dessert UNIQUE (dessert_id, voter_identifier)
        )
      `;

      await sql`
        CREATE INDEX IF NOT EXISTS idx_votes_dessert_id ON votes (dessert_id)
      `;

      for (const d of DEFAULT_DESSERTS) {
        await sql`
          INSERT INTO desserts (id, day_number, day_label, name, author, active)
          VALUES (${d.id}, ${d.dayNumber}, ${d.dayLabel}, ${d.name}, ${d.author}, ${d.active})
          ON CONFLICT (id) DO NOTHING
        `;
      }
    })().catch((err) => {
      schemaInitPromise = null;
      throw err;
    });
  }

  await schemaInitPromise;
}
