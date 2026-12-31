import { Hono } from "hono";
import { cors } from "hono/cors";
import type { HealthResponse } from "@tender/shared";
import { checkDbHealth } from "./services/db.js";
import type { AppEnv } from "./types.js";

const app = new Hono<AppEnv>();

// ---------------------------------------------------------------------------
// CORS (allow configured origins; defaults to local Vite dev server)
// ---------------------------------------------------------------------------
app.use("*", async (c, next) => {
  const configured = (c.env.ALLOWED_ORIGINS ?? "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  const middleware = cors({
    origin: (requestOrigin) => {
      if (!requestOrigin) return configured[0] ?? "";
      if (configured.includes("*")) return requestOrigin;
      return configured.includes(requestOrigin) ? requestOrigin : "";
    },
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type"],
    maxAge: 600,
  });

  return middleware(c, next);
});

// ---------------------------------------------------------------------------
// Global Error Handler (structured JSON responses)
// ---------------------------------------------------------------------------
app.onError((err, c) => {
  console.error(
    JSON.stringify({
      level: "error",
      event: "unhandled_error",
      path: c.req.path,
      method: c.req.method,
      message: err.message,
    }),
  );

  return c.json(
    {
      error: "INTERNAL_ERROR",
      message: "حدث خطأ غير متوقع في الخادم. يرجى المحاولة مرة أخرى.",
    },
    500,
  );
});

app.notFound((c) => {
  return c.json(
    {
      error: "NOT_FOUND",
      message: "المسار المطلوب غير موجود.",
    },
    404,
  );
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
app.get("/", (c) => {
  return c.json({
    service: "tender-go-no-go-api",
    message: "Tender Go/No-Go Matrix API is running.",
    endpoints: {
      health: "/health",
      analyze: "POST /api/analyze (coming next)",
    },
  });
});

app.get("/health", async (c) => {
  const db = await checkDbHealth(c.env.DATABASE_URL);
  const healthy = db.connected && db.pgvector;

  const payload: HealthResponse = {
    status: healthy ? "ok" : "degraded",
    service: "tender-go-no-go-api",
    timestamp: new Date().toISOString(),
    db,
  };

  return c.json(payload, healthy ? 200 : 503);
});

export default app;

