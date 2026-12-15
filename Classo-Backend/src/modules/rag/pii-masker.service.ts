import { Injectable } from '@nestjs/common';

export interface MaskResult {
  maskedText: string;
  replacements: Map<string, string>; // placeholder -> original
  maskedCount: number;
}

/**
 * Lớp bảo vệ dữ liệu cá nhân & dữ liệu trẻ em (Nghị định 13/2023/NĐ-CP)
 * Che số điện thoại, CCCD/CMND, email và tên định danh trước khi gửi prompt ra LLM bên ngoài,
 * sau đó giải mã ngược (unmask) tên hiển thị an toàn khi trả kết quả về cho đúng chủ thể có quyền.
 */
@Injectable()
export class PiiMaskerService {
  mask(
    input: string,
    sensitiveNames: Array<{ name: string; label: string }> = [],
  ): MaskResult {
    const replacements = new Map<string, string>();
    let maskedText = input;
    let maskedCount = 0;

    // 1. Che tên định danh học sinh / phụ huynh bằng mã ẩn danh có thể khôi phục
    const sortedNames = [...sensitiveNames]
      .filter((item) => item.name && item.name.trim().length >= 2)
      .sort((a, b) => b.name.length - a.name.length);

    let nameIdx = 1;
    for (const item of sortedNames) {
      const escaped = item.name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'gi');
      if (regex.test(maskedText)) {
        const token = `[${item.label}_${nameIdx++}]`;
        replacements.set(token, item.name.trim());
        maskedText = maskedText.replace(regex, token);
        maskedCount += 1;
      }
    }

    // 2. Che số CCCD/CMND (12 chữ số liên tiếp)
    maskedText = maskedText.replace(/\b\d{12}\b/g, (match) => {
      maskedCount += 1;
      const token = `[CCCD_${maskedCount}]`;
      replacements.set(token, match);
      return token;
    });

    // 3. Che số điện thoại Việt Nam (03x, 05x, 07x, 08x, 09x, +84...)
    maskedText = maskedText.replace(/(?:\+84|0)(?:3|5|7|8|9)\d{8}\b/g, (match) => {
      maskedCount += 1;
      const token = `[SDT_${maskedCount}]`;
      replacements.set(token, match);
      return token;
    });

    // 4. Che địa chỉ email cá nhân
    maskedText = maskedText.replace(
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
      (match) => {
        maskedCount += 1;
        const token = `[EMAIL_${maskedCount}]`;
        replacements.set(token, match);
        return token;
      },
    );

    return { maskedText, replacements, maskedCount };
  }

  /** Khôi phục lại tên hiển thị (không khôi phục SĐT/CCCD trừ khi cần thiết) */
  unmask(text: string, replacements: Map<string, string>): string {
    let output = text;
    for (const [token, original] of replacements.entries()) {
      if (token.startsWith('[HS_') || token.startsWith('[PH_') || token.startsWith('[GV_')) {
        output = output.split(token).join(original);
      }
    }
    return output;
  }
}
