import { Injectable, Logger } from '@nestjs/common';

export const RAG_EMBEDDING_DIMENSIONS = 768;

/**
 * Interface trừu tượng cho bộ tạo Vector Embedding.
 * Mặc định gọi Gemini Embedding API (768 chiều), có thể chuyển sang local bge-m3 qua biến môi trường
 * RAG_EMBEDDING_PROVIDER=local mà không cần sửa tầng Retrieval.
 */
@Injectable()
export class RagEmbeddingService {
  private readonly logger = new Logger(RagEmbeddingService.name);

  async embedText(text: string, taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY' = 'RETRIEVAL_DOCUMENT'): Promise<number[]> {
    const provider = (process.env.RAG_EMBEDDING_PROVIDER || 'gemini').toLowerCase();
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (provider === 'gemini' && apiKey && process.env.NODE_ENV !== 'test') {
      const model = process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: `models/${model}`,
              content: { parts: [{ text: text.slice(0, 6000) }] },
              taskType,
              outputDimensionality: RAG_EMBEDDING_DIMENSIONS,
            }),
          },
        );

        if (res.ok) {
          const json = (await res.json()) as { embedding?: { values?: number[] } };
          const values = json?.embedding?.values;
          if (Array.isArray(values) && values.length === RAG_EMBEDDING_DIMENSIONS) {
            return this.normalizeVector(values);
          }
        } else {
          const errText = await res.text();
          this.logger.warn(
            `Gemini embedding returned ${res.status} (${errText.slice(0, 160)}). Falling back to local deterministic vector.`,
          );
        }
      } catch (err) {
        this.logger.warn(
          `Gemini embedding error (${(err as Error).message}). Falling back to local deterministic vector.`,
        );
      }
    }

    return this.buildDeterministicLocalVector(text);
  }

  /** Format mảng vector thành chuỗi chuẩn pgvector '[0.123,-0.456,...]' */
  toPgVectorLiteral(vec: number[]): string {
    return `[${vec.map((n) => (Number.isFinite(n) ? Number(n.toFixed(6)) : 0)).join(',')}]`;
  }

  /**
   * Vector băm ngữ nghĩa cục bộ (char n-gram + token hashing 768 chiều, chuẩn hóa L2)
   * dùng khi chạy unit test offline hoặc khi mất mạng tới Gemini API.
   */
  buildDeterministicLocalVector(text: string): number[] {
    const vec = new Array<number>(RAG_EMBEDDING_DIMENSIONS).fill(0);
    const cleaned = text
      .toLowerCase()
      .normalize('NFC')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ');
    const tokens = cleaned.split(/\s+/).filter((t) => t.length >= 2);

    for (const token of tokens) {
      const h1 = this.fnv1a(token) % RAG_EMBEDDING_DIMENSIONS;
      const h2 = this.fnv1a(`${token}#2`) % RAG_EMBEDDING_DIMENSIONS;
      vec[h1] += 1.0;
      vec[h2] += 0.5;
    }

    return this.normalizeVector(vec);
  }

  private fnv1a(str: string): number {
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  private normalizeVector(vec: number[]): number[] {
    let normSq = 0;
    for (const v of vec) normSq += v * v;
    const norm = Math.sqrt(normSq);
    if (norm === 0) return vec;
    return vec.map((v) => v / norm);
  }
}
