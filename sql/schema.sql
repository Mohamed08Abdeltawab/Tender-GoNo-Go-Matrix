-- Tender Go/No-Go Matrix — Neon PostgreSQL + pgvector Schema
-- Run this script in the Neon SQL Editor.

CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Indexed Tender Documents (Temporary Cache, NO raw PDFs stored)
CREATE TABLE IF NOT EXISTS tender_documents (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_hash       CHAR(64) NOT NULL UNIQUE,
    title           TEXT,
    page_count      INT NOT NULL CHECK (page_count BETWEEN 1 AND 50),
    status          TEXT NOT NULL DEFAULT 'INDEXED', -- INDEXED | FAILED
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours')
);

-- 2. Chunks with Full-Text Search (simple config for Arabic/numbers) + Vector
CREATE TABLE IF NOT EXISTS tender_chunks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id     UUID NOT NULL REFERENCES tender_documents(id) ON DELETE CASCADE,
    page_number     INT NOT NULL,
    chunk_index     INT NOT NULL,
    content         TEXT NOT NULL,
    tsv             TSVECTOR GENERATED ALWAYS AS (to_tsvector('simple', content)) STORED,
    embedding       VECTOR(768) -- Match Gemini text-embedding-004 (768 dims)
);

CREATE INDEX IF NOT EXISTS idx_chunks_doc_id ON tender_chunks(document_id);
CREATE INDEX IF NOT EXISTS idx_chunks_tsv ON tender_chunks USING GIN(tsv);
CREATE INDEX IF NOT EXISTS idx_chunks_embedding ON tender_chunks USING HNSW (embedding vector_cosine_ops);

-- 3. Simple IP Rate Limiting (Protect Free AI Quota)
CREATE TABLE IF NOT EXISTS rate_limits (
    ip_hash         CHAR(64) PRIMARY KEY,
    request_count   INT NOT NULL DEFAULT 1,
    window_start    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

