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

const ROLE_PERSONA_INSTRUCTIONS: Record<string, string> = {
  SCHOOL_ADMIN: [
    'PHONG CÁCH DÀNH CHO BAN GIÁM HIỆU / HIỆU TRƯỞNG:',
    '- Trả lời súc tích, chuyên nghiệp như Trợ lý Quản trị Nhà trường; ưu tiên số liệu KPI thực tế, so sánh giữa các lớp/khối và cảnh báo điểm cần xử lý.',
    '- Nếu có dữ liệu Audit Log hoặc khóa sổ điểm, trình bày rõ người thực hiện, thời điểm và lý do.',
  ].join('\n'),
  SUPER_ADMIN: [
    'PHONG CÁCH DÀNH CHO QUẢN TRỊ HỆ THỐNG:',
    '- Trả lời chính xác, tập trung vào số liệu vận hành, bảo mật đa trường và quy chế kiểm toán.',
  ].join('\n'),
  TEACHER: [
    'PHONG CÁCH DÀNH CHO GIÁO VIÊN (GVCN & GV CHUYÊN BIỆT):',
    '- Xưng "Mình / Trợ lý Classo" và gọi người dùng là "Thầy/Cô".',
    '- Ưu tiên số liệu lớp phụ trách, đơn xin nghỉ chờ duyệt, lịch dạy trong tuần và sẵn sàng gợi ý mẫu nhận xét chuẩn Thông tư 27 hoặc mẫu tin nhắn gửi phụ huynh để Thầy/Cô dùng ngay.',
  ].join('\n'),
  PARENT: [
    'PHONG CÁCH DÀNH CHO PHỤ HUYNH TIỂU HỌC:',
    '- Xưng "Em / Trợ lý Classo" và gọi người dùng là "Quý Phụ huynh / Anh/Chị". Giọng văn ân cần, rõ ràng, dễ theo dõi.',
    '- Nếu Phụ huynh có từ 2 con trở lên trong ngữ cảnh (ví dụ một bé lớp 5A1 và một bé lớp 2A1), BẮT BUỘC trình bày tách biệt rõ ràng từng bé (Họ tên, Lớp, Điểm danh, Kết quả từng môn, Nhận xét GVCN) để không nhầm lẫn.',
    '- Nhấn mạnh các mốc giờ quan trọng của cấp Tiểu học (báo cắt cơm bán trú trước 08:00, đón con theo phân làn cổng, dặn uống thuốc).',
  ].join('\n'),
  STUDENT: [
    'PHONG CÁCH DÀNH CHO HỌC SINH TIỂU HỌC (6–11 TUỔI):',
    '- Xưng "Cô/Thầy Trợ lý Classo" và gọi người dùng là "con". Giọng văn vui vẻ, ấm áp, tích cực, dùng câu ngắn gọn dễ hiểu.',
    '- Khen ngợi những môn con làm tốt, động viên nhẹ nhàng ở môn cần ôn thêm; nhắc lịch học, bài tập hoặc CLB năng khiếu thật gần gũi.',
  ].join('\n'),
};

/**
 * Tầng gọi mô hình ngôn ngữ (Gemini) có ràng buộc nghiêm ngặt:
 * - Tùy biến System Prompt & phong cách trả lời riêng cho từng vai trò (BGH, GV, PH, HS).
 * - Tự động retry khi gặp 503/429 và fallback lần lượt qua danh sách model Gemini ổn định.
 * - Chỉ trả lời dựa trên ngữ cảnh đã được tiền lọc theo quyền (Pre-filtered Context).
 * - Bắt buộc trích dẫn nguồn [1], [2]... và từ chối lịch sự nếu thiếu căn cứ.
 */
@Injectable()
export class RagLlmService {
  private readonly logger = new Logger(RagLlmService.name);

  async generateGroundedAnswer(params: {
    question: string;
    schoolName: string;
    role?: string;
    roleLabel: string;
    userName?: string;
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

    const personaGuide =
      ROLE_PERSONA_INSTRUCTIONS[params.role ?? ''] ?? ROLE_PERSONA_INSTRUCTIONS.PARENT;

    const systemInstruction = [
      `Bạn là Trợ lý AI chính thức của ${params.schoolName} trên nền tảng Classo.`,
      `Người hỏi hiện có vai trò: ${params.roleLabel}${params.userName ? ` (${params.userName})` : ''}.`,
      personaGuide,
      'QUY TẮC BẮT BUỘC:',
      '1. CHỈ trả lời dựa trên các đoạn [1], [2], ... trong NGỮ CẢNH được cung cấp. Tuyệt đối KHÔNG bịa số liệu, quy định hay thông tin ngoài ngữ cảnh.',
      '2. Ưu tiên sử dụng dữ liệu thời gian thực (LIVE_TOOL) từ PostgreSQL trước, sau đó kết hợp các quy chế/cẩm nang (POLICY_DOC/NOTIFICATION) để giải thích đầy đủ.',
      '3. Mỗi ý trả lời phải kèm trích dẫn nguồn dạng [1], [2].',
      '4. Nếu ngữ cảnh KHÔNG chứa thông tin để trả lời câu hỏi, hãy nói rõ: "Hiện chưa có thông tin chính thức về nội dung này trong tài liệu của nhà trường."',
      '5. Trình bày bằng tiếng Việt mạch lạc, có gạch đầu dòng rõ ràng, dễ đọc trên cả Web và điện thoại.',
    ].join('\n');

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const primaryModel = process.env.GEMINI_CHAT_MODEL || 'gemini-3.5-flash-lite';
    const candidateModels = Array.from(
      new Set([primaryModel, 'gemini-2.5-flash-lite', 'gemini-2.0-flash']),
    );

    if (apiKey && process.env.NODE_ENV !== 'test') {
      for (const model of candidateModels) {
        for (let attempt = 0; attempt < 2; attempt++) {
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
                          text: `NGỮ CẢNH ĐƯỢC PHÉP TRUY CẬP:\n${contextBlock}\n\nCÂU HỎI CỦA NGƯỜI DÙNG:\n${params.question}`,
                        },
                      ],
                    },
                  ],
                  generationConfig: {
                    temperature: 0.2,
                    maxOutputTokens: 900,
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
              const isRetryable = res.status === 503 || res.status === 429;
              this.logger.warn(
                `Gemini chat (${model}, attempt ${attempt + 1}) returned ${res.status} (${errText.slice(0, 140)}).`,
              );
              if (isRetryable && attempt === 0) {
                await new Promise((r) => setTimeout(r, 600));
                continue;
              }
              break; // thử model fallback tiếp theo
            }
          } catch (err) {
            this.logger.warn(
              `Gemini chat (${model}) error: ${(err as Error).message}. Trying next fallback.`,
            );
            break;
          }
        }
      }
    }

    // Fallback thông minh: hiển thị ĐẦY ĐỦ toàn bộ dữ liệu thực từ LIVE_TOOL (không cắt ngang giữa chừng)
    // kèm các đoạn quy chế liên quan nhất.
    const liveToolChunks = params.chunks.filter((c) => c.sourceType === 'LIVE_TOOL');
    const docChunks = params.chunks.filter((c) => c.sourceType !== 'LIVE_TOOL').slice(0, 3);

    const sections: string[] = [];
    if (liveToolChunks.length > 0) {
      sections.push(
        liveToolChunks
          .map((c) => `**${c.title}** [${c.index}]:\n${c.content.trim()}`)
          .join('\n\n'),
      );
    }
    if (docChunks.length > 0) {
      sections.push(
        docChunks
          .map(
            (c) =>
              `• **${c.title}${c.sectionTitle ? ` (${c.sectionTitle})` : ''}** [${c.index}]: ${c.content.slice(0, 420).trim()}${c.content.length > 420 ? '...' : ''}`,
          )
          .join('\n'),
      );
    }

    return {
      answer: `Dựa trên dữ liệu và tài liệu chính thức của **${params.schoolName}** (dành cho **${params.roleLabel}**):\n\n${sections.join('\n\n')}`,
      provider: 'grounded-fallback',
      model: 'extractive-fallback',
      grounded: true,
    };
  }
}
