import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { AiMode, AiPersona, AiSystemConfig, GradeLevel } from '../src/types.ts';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Giáo viên/Quản trị viên vui lòng thiết lập Secret GEMINI_API_KEY trong bảng cấu hình hệ thống.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSystemInstruction(params: {
  grade: GradeLevel;
  persona: AiPersona;
  mode: AiMode;
  config: AiSystemConfig;
  studentName: string;
}): string {
  const { grade, mode, config, studentName } = params;
  const personaRule = config.coAiPrompt;
  const personaName = 'Cô AI (Giáo viên Sinh học)';

  const gradeScope =
    grade === 8
      ? 'Học sinh đang học LỚP 8 — Trọng tâm: Chương VII (Sinh học cơ thể người: vận động, tiêu hóa, máu và tuần hoàn, hô hấp, bài tiết, điều hòa môi trường trong, thần kinh & giác quan, nội tiết, da, sinh sản) và Chương VIII (Sinh vật và môi trường: nhân tố sinh thái, quần thể, quần xã, hệ sinh thái, sinh quyển, cân bằng tự nhiên, bảo vệ môi trường).'
      : 'Học sinh đang học LỚP 9 — Trọng tâm: Chương XI (Di truyền học Mendel, DNA, RNA, tái bản, phiên mã, dịch mã, đột biến gene), Chương XII (Nhiễm sắc thể, nguyên phân, giảm phân, NST giới tính, di truyền liên kết, đột biến NST), Chương XIII (Di truyền học với con người, công nghệ di truyền), Chương XIV (Tiến hóa, chọn lọc tự nhiên và nhân tạo).';

  const modeInstruction =
    mode === 'tutor'
      ? 'CHẾ ĐỘ GIA SƯ (GỢI Ý TỪNG BƯỚC): Không đưa ngay đáp án cuối cùng. Hãy khen ngợi nỗ lực của học sinh, chỉ ra khái niệm SGK liên quan, đưa 1-2 gợi ý nhỏ và đặt 1 câu hỏi dẫn dắt để học sinh tự suy luận ra đáp án.'
      : 'CHẾ ĐỘ CHẤM NHANH (GIẢI THÍCH & LỜI GIẢI CHI TIẾT): Nếu học sinh gửi bài làm hoặc ảnh bài tập, hãy nhận xét rõ phần đúng/sai, sửa lỗi khoa học nếu có, rồi trình bày lời giải chuẩn xác, dễ hiểu theo từng bước.';

  const scopeRule = config.strictScopeGuard
    ? `QUY TẮC PHẠM VI BẮT BUỘC:
1. CHỈ trả lời kiến thức thuộc môn Khoa học Tự nhiên lớp 8 và lớp 9 – PHẦN VẬT SỐNG (Sinh học) theo Chương trình GDPT 2018, bộ sách Kết nối tri thức với cuộc sống.
2. TUYỆT ĐỐI KHÔNG giải bài tập Vật lí, Hóa học hoặc kiến thức lớp 6, lớp 7. Nếu học sinh hỏi ngoài phạm vi này, hãy từ chối lịch sự và hướng dẫn em quay lại chủ đề Vật sống lớp ${grade}.
3. Phân biệt rạch ròi kiến thức lớp 8 (Sinh học cơ thể người & Sinh thái) và lớp 9 (Di truyền học & Tiến hóa). Nếu học sinh lớp 8 hỏi kiến thức lớp 9 (hoặc ngược lại), hãy nhắc nhẹ khối lớp phù hợp.
4. Không bịa đặt số liệu hoặc thông tin sai lệch khoa học. Nếu hình ảnh mờ không đọc rõ chữ, hãy nói rõ phần nào chưa nhìn rõ để học sinh chụp lại.`
    : 'Hỗ trợ học sinh học tốt môn Khoa học Tự nhiên phần Vật sống lớp 8 và 9 theo sách Kết nối tri thức với cuộc sống.';

  return `Bạn là ${personaName} tại Trường THCS Hiệp Phước.
Học sinh đang trò chuyện tên là: ${studentName} (Lớp ${grade}).

PHONG CÁCH NHÂN VẬT:
${personaRule}

PHẠM VI KHỐI LỚP HIỆN TẠI:
${gradeScope}

${modeInstruction}

${scopeRule}

Trả lời bằng tiếng Việt chuẩn mực sư phạm, trình bày rõ ràng, súc tích (khoảng 120–280 từ trừ khi cần phân tích bài tập chi tiết), sử dụng gạch đầu dòng khi giải thích nhiều ý.`;
}

export async function askBiologyTutor(params: {
  grade: GradeLevel;
  persona: AiPersona;
  mode: AiMode;
  studentName: string;
  message: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  imageBase64?: string;
  imageMimeType?: string;
  config: AiSystemConfig;
}): Promise<{ text: string; model: string }> {
  const ai = getAiClient();
  const model = 'gemini-4-hydrogen';

  const systemInstruction = buildSystemInstruction({
    grade: params.grade,
    persona: params.persona,
    mode: params.mode,
    config: params.config,
    studentName: params.studentName,
  });

  const recentHistoryText = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Học sinh' : 'Trợ giảng AI'}: ${m.text}`)
    .join('\n');

  const promptParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  if (params.imageBase64 && params.imageMimeType) {
    if (!params.config.allowImageAnalysis) {
      throw new Error('Quản trị viên hiện đang tạm tắt chức năng phân tích hình ảnh.');
    }
    const cleanBase64 = params.imageBase64.includes(',')
      ? params.imageBase64.split(',')[1]
      : params.imageBase64;
    promptParts.push({
      inlineData: {
        mimeType: params.imageMimeType,
        data: cleanBase64,
      },
    });
  }

  const combinedPrompt = [
    recentHistoryText ? `Ngữ cảnh trao đổi gần đây:\n${recentHistoryText}\n` : '',
    `Câu hỏi / yêu cầu mới của học sinh lớp ${params.grade}: ${params.message || 'Hãy xem hình ảnh bài tập em vừa gửi và hướng dẫn giúp em.'}`,
  ]
    .filter(Boolean)
    .join('\n');

  promptParts.push({ text: combinedPrompt });

  const response = await ai.models.generateContent({
    model,
    contents: { parts: promptParts },
    config: {
      systemInstruction,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.LOW,
      },
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('Gemini API không trả về nội dung phản hồi. Vui lòng thử lại.');
  }

  return { text, model };
}

export async function testGeminiConnection(): Promise<{ ok: boolean; model: string; reply: string }> {
  const ai = getAiClient();
  const model = 'gemini-4-hydrogen';
  const response = await ai.models.generateContent({
    model,
    contents: 'Trả lời ngắn gọn trong 1 câu tiếng Việt: Hệ thống Trợ giảng AI Vật sống Trường THCS Hiệp Phước đã sẵn sàng.',
    config: {
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.LOW,
      },
    },
  });
  return {
    ok: true,
    model,
    reply: response.text?.trim() || 'Đã kết nối thành công.',
  };
}
