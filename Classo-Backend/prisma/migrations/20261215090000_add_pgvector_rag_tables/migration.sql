-- Enable pgvector extension for semantic vector similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- CreateTable: rag_documents (Multi-tenant AI knowledge base documents)
CREATE TABLE "rag_documents" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "source_type" TEXT NOT NULL DEFAULT 'POLICY_DOC',
    "source_id" TEXT,
    "audience" TEXT NOT NULL DEFAULT 'ALL_SCHOOL',
    "grade_level" INTEGER,
    "class_id" TEXT,
    "student_id" TEXT,
    "target_user_id" TEXT,
    "file_name" TEXT,
    "raw_content" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'READY',
    "chunk_count" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "uploaded_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rag_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable: document_chunks (Pre-filtered multi-tenant vector + FTS chunks)
CREATE TABLE "document_chunks" (
    "id" TEXT NOT NULL,
    "school_id" TEXT NOT NULL,
    "document_id" TEXT NOT NULL,
    "chunk_index" INTEGER NOT NULL,
    "section_title" TEXT,
    "source_type" TEXT NOT NULL DEFAULT 'POLICY_DOC',
    "audience" TEXT NOT NULL DEFAULT 'ALL_SCHOOL',
    "grade_level" INTEGER,
    "class_id" TEXT,
    "student_id" TEXT,
    "target_user_id" TEXT,
    "content" TEXT NOT NULL,
    "token_count" INTEGER NOT NULL DEFAULT 0,
    "embedding" vector(768),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "document_chunks_pkey" PRIMARY KEY ("id")
);

-- Multi-tenant & Pre-filter Indexes
CREATE INDEX "rag_documents_school_id_idx" ON "rag_documents"("school_id");
CREATE INDEX "rag_documents_school_id_source_type_idx" ON "rag_documents"("school_id", "source_type");

CREATE INDEX "document_chunks_school_id_idx" ON "document_chunks"("school_id");
CREATE INDEX "document_chunks_school_id_audience_idx" ON "document_chunks"("school_id", "audience");
CREATE INDEX "document_chunks_school_id_class_id_idx" ON "document_chunks"("school_id", "class_id");
CREATE INDEX "document_chunks_school_id_student_id_idx" ON "document_chunks"("school_id", "student_id");

-- Hybrid Search Indexes: pgvector HNSW (cosine) + PostgreSQL Full-Text Search (GIN)
CREATE INDEX "document_chunks_embedding_hnsw_idx" ON "document_chunks" USING hnsw ("embedding" vector_cosine_ops);
CREATE INDEX "document_chunks_content_fts_idx" ON "document_chunks" USING gin (to_tsvector('simple', coalesce("section_title", '') || ' ' || "content"));

-- Foreign Keys
ALTER TABLE "rag_documents" ADD CONSTRAINT "rag_documents_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rag_documents" ADD CONSTRAINT "rag_documents_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "document_chunks" ADD CONSTRAINT "document_chunks_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "document_chunks" ADD CONSTRAINT "document_chunks_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "rag_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
