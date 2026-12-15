import { Injectable, Logger } from '@nestjs/common';

export interface GroundedChunkInput {
  index: number;
  title: string;
  sectionTitle?: string | null;
  sourceType: string;
  content: string;
}

export interface LlmAnswerResult {
  answer: string;
  provider: 'gemini' | 'grounded-fallback';
  model: string;
  grounded: boolean;
}

/**
 * Tầng gọi mô hình ngôn ngữ (Gemini 2.5 Flash) có ràng buộc nghiêm ngặt:
 * - Chỉ trả lời dựa trên ngữ cảnh đã được tiền lọc theo quyền (Pre-filtered Context).
 * - Bắt buộc trích dẫn nguồn [1], [2]...
 * - Từ chối lịch sự nếu không đủ thông tin trong kho tài liệu của trường.
 */
@Injectable()
export class RagLlmService {
  private readonly logger = new Logger(RagLlmService.name);

  async generateGroundedAnswer(params: {
    question: string;
    schoolName: string;
    roleLabel: string;
    chunks: GroundedChunkInput[];
  }): Promise<LlmAnswerResult> {
    if (params.chunks.length === 0) {
      return {
        answer:
          'Xin lỗi, mình chưa tìm thấy thông tin liên quan trong quy chế, thông báo hoặc tài liệu được phép truy cập của nhà trường. Bạn vui lòng liên hệ Giáo viên chủ nhiệm hoặc Văn phòng nhà trường để được hỗ trợ chính xác.',
        provider: 'grounded-fallback',
        model: 'none',
        grounded: false,
      };
    }

    const contextBlock = params.chunks
      .map(
        (c) =>
          `[${c.index}] Nguồn: ${c.title}${c.sectionTitle ? ` — ${c.sectionTitle}` : ''} (${c.sourceType})\n${c.content}`,
      )
      .join('\n\n---\n\n');

    const systemInstruction = [
      `Bạn là Trợ lý AI chính thức của trường ${params.schoolName} trên nền tảng Classo.`,
      `Người hỏi hiện có vai trò: ${params.roleLabel}.`,
      'QUY TẮC BẮT BUỘC:',
      '1. CHỈ trả lời dựa trên các đoạn [1], [2], ... trong NGỮ CẢNH được cung cấp. Tuyệt đối KHÔNG bịa số liệu, quy định hay thông tin ngoài ngữ cảnh.',
      '2. Mỗi ý trả lời phải kèm trích dẫn nguồn dạng [1], [2].',
      '3. Nếu ngữ cảnh KHÔNG chứa thông tin để trả lời câu hỏi, hãy nói rõ: "Hiện chưa có thông tin chính thức về nội dung này trong tài liệu của nhà trường."',
      '4. Trả lời ngắn gọn, rõ ràng, thân thiện bằng tiếng Việt.',
    ].join('\n');

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const model = process.env.GEMINI_CHAT_MODEL || 'gemini-3.5-flash-lite';

    if (apiKey && process.env.NODE_ENV !== 'test') {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `NGỮ CẢNH TÀI LIỆU CỦA TRƯỜNG:\n${contextBlock}\n\nCÂU HỎI CỦA NGƯỜI DÙNG:\n${params.question}`,
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 700,
              },
            }),
          },
        );

        if (res.ok) {
          const json = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const text = json?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || '')
            .join('')
            .trim();
          if (text) {
            return { answer: text, provider: 'gemini', model, grounded: true };
          }
        } else {
          const errText = await res.text();
          this.logger.warn(
            `Gemini chat returned ${res.status} (${errText.slice(0, 180)}). Using grounded excerpt fallback.`,
          );
        }
      } catch (err) {
        this.logger.warn(
          `Gemini chat error (${(err as Error).message}). Using grounded excerpt fallback.`,
        );
      }
    }

    // Fallback tổng hợp trích đoạn an toàn khi offline / test
    const topSnippets = params.chunks
      .slice(0, 3)
      .map(
        (c) =>
          `• **${c.title}${c.sectionTitle ? ` (${c.sectionTitle})` : ''}** [${c.index}]: ${c.content.slice(0, 260).trim()}${c.content.length > 260 ? '...' : ''}`,
      )
      .join('\n');

    return {
      answer: `Dựa trên tài liệu chính thức của **${params.schoolName}**, dưới đây là các nội dung liên quan nhất:\n\n${topSnippets}`,
      provider: 'grounded-fallback',
      model: 'extractive-fallback',
      grounded: true,
    };
  }
}
