import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export type SqlClient = NeonQueryFunction<false, false>;

/**
 * Creates a stateless Neon serverless SQL client over HTTP.
 * Safe for Cloudflare Workers (no persistent TCP sockets or Node-only APIs).
 */
export function getSqlClient(databaseUrl: string): SqlClient {
  return neon(databaseUrl);
}

export interface DbHealthStatus {
  configured: boolean;
  connected: boolean;
  pgvector: boolean;
  error?: string;
}

export async function checkDbHealth(databaseUrl?: string): Promise<DbHealthStatus> {
  if (!databaseUrl || databaseUrl.trim().length === 0) {
    return {
      configured: false,
      connected: false,
      pgvector: false,
      error: "DATABASE_URL is not configured",
    };
  }

  try {
    const sql = getSqlClient(databaseUrl);
    const result = await sql`
      SELECT
        1 AS ok,
        EXISTS (
          SELECT 1 FROM pg_extension WHERE extname = 'vector'
        ) AS has_pgvector
    `;

    const row = result[0] as { ok?: number; has_pgvector?: boolean } | undefined;

    return {
      configured: true,
      connected: row?.ok === 1,
      pgvector: Boolean(row?.has_pgvector),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown database error";
    return {
      configured: true,
      connected: false,
      pgvector: false,
      error: message,
    };
  }
}

