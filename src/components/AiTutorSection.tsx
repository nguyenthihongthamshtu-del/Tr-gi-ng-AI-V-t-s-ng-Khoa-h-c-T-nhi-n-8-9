import { AlertTriangle, CheckCircle2, Flag, ImagePlus, Send, Sparkles, X } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client';
import { AiChatMessage, AiMode, AiPersona, GradeLevel } from '../types';

interface AiTutorSectionProps {
  studentToken: string | null;
  studentName?: string;
  studentGrade?: GradeLevel;
  messages: AiChatMessage[];
  allowImageAnalysis: boolean;
  geminiConfigured: boolean;
  prefillPrompt?: string;
  onPrefillConsumed?: () => void;
  onMessagesUpdated: (messages: AiChatMessage[], aiQuestionCount?: number) => void;
}

const SAMPLE_PROMPTS: Record<GradeLevel, string[]> = {
  8: [
    'Cô ơi, giải thích giúp em cơ chế đông máu của tiểu cầu trong Bài 33.',
    'Cô ơi, phân biệt vòng tuần hoàn nhỏ và vòng tuần hoàn lớn ở người.',
    'Trong hệ sinh thái rừng, vì sao sinh vật phân giải rất quan trọng?',
  ],
  9: [
    'Cô ơi, giải thích giúp em tỉ lệ 3:1 trong quy luật phân li của Mendel.',
    'Cô ơi, phân biệt cấu trúc phân tử DNA và mRNA theo nguyên tắc bổ sung.',
    'So sánh kết quả của nguyên phân và giảm phân từ 1 tế bào 2n.',
  ],
};

export function AiTutorSection({
  studentToken,
  studentName,
  studentGrade,
  messages,
  allowImageAnalysis,
  geminiConfigured,
  prefillPrompt,
  onPrefillConsumed,
  onMessagesUpdated,
}: AiTutorSectionProps) {
  const persona: AiPersona = 'co_ai';
  const [mode, setMode] = useState<AiMode>('tutor');
  const [input, setInput] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [imageMime, setImageMime] = useState<string>('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  // Report modal state
  const [reportingMsgId, setReportingMsgId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportingBusy, setReportingBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      onPrefillConsumed?.();
    }
  }, [prefillPrompt, onPrefillConsumed]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Vui lòng chọn ảnh định dạng PNG, JPG hoặc WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Dung lượng ảnh tối đa là 5MB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setImageMime(file.type);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!studentToken) {
      setError('Em cần nhập Họ tên và nhấn VÀO HỌC ở đầu trang trước khi trò chuyện với Trợ giảng AI.');
      return;
    }
    if (!input.trim() && !imageDataUrl) return;

    setSending(true);
    setError('');
    try {
      const res = await apiRequest<{
        messages: AiChatMessage[];
        aiQuestionCount: number;
      }>('/api/ai/chat', {
        method: 'POST',
        token: studentToken,
        body: JSON.stringify({
          persona,
          mode,
          message: input.trim(),
          imageBase64: imageDataUrl || undefined,
          imageMimeType: imageMime || undefined,
        }),
      });
      setInput('');
      setImageDataUrl('');
      setImageMime('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      onMessagesUpdated(res.messages, res.aiQuestionCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi câu hỏi cho Trợ giảng AI.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!studentToken || !reportingMsgId || !reportReason.trim()) return;
    setReportingBusy(true);
    try {
      const res = await apiRequest<{ messages: AiChatMessage[] }>('/api/ai/report', {
        method: 'POST',
        token: studentToken,
        body: JSON.stringify({
          messageId: reportingMsgId,
          reason: reportReason.trim(),
        }),
      });
      onMessagesUpdated(res.messages);
      setReportingMsgId(null);
      setReportReason('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi báo cáo.');
    } finally {
      setReportingBusy(false);
    }
  };

  const currentGrade: GradeLevel = studentGrade || 8;

  return (
    <section id="tro-giang-ai" className="py-12 border-b border-slate-200 bg-emerald-50/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700 mb-1">
              Trợ giảng AI Vật sống · Phạm vi chuẩn KHTN 8 & 9 (Kết nối tri thức)
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Hỏi đáp & Chấm bài cùng Cô AI
            </h2>
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center gap-1 p-1 bg-white border border-emerald-200 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('tutor')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'tutor' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chế độ Gia sư (Gợi ý)
            </button>
            <button
              type="button"
              onClick={() => setMode('quick_grade')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'quick_grade' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chế độ Chấm nhanh (Giải chi tiết)
            </button>
          </div>
        </div>

        {!geminiConfigured && (
          <div className="flex items-start gap-2.5 p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs sm:text-sm text-amber-900">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Máy chủ chưa được cấu hình GEMINI_API_KEY. Quản trị viên cần thiết lập Secret GEMINI_API_KEY để kích hoạt phản hồi AI trực tiếp.
            </span>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: AI Personas & Mode Guide */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <p className="text-xs font-bold text-slate-700">Giáo viên AI đồng hành</p>

              <div className="w-full flex items-center gap-3.5 p-3 rounded-xl border bg-emerald-50 border-emerald-500 text-left">
                <img
                  src="/src/assets/images/avatar_co_ai_1797044335364.jpg"
                  alt="Cô AI Sinh học"
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-xl object-cover shrink-0 border border-emerald-200"
                />
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-slate-900">Cô AI Vật sống</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Giảng giải dịu dàng, liên hệ thực tế cơ thể, sinh thái & di truyền học
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
              <p className="text-xs font-bold text-slate-700">Gợi ý câu hỏi nhanh (KHTN {currentGrade})</p>
              <div className="space-y-2">
                {SAMPLE_PROMPTS[currentGrade].map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setInput(sample)}
                    className="w-full text-left p-2.5 text-xs text-slate-700 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-900 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500 pt-1">
                Lưu ý: Trợ giảng AI chỉ giải đáp Vật sống Lớp 8 & 9. Em có thể chụp ảnh sơ đồ hoặc bài làm để AI nhận diện và sửa lỗi.
              </p>
            </div>
          </div>

          {/* Right Column: Live Chat Panel */}
          <div className="lg:col-span-8 bg-white border border-emerald-200 rounded-2xl flex flex-col min-h-[520px] max-h-[640px] overflow-hidden">
            {/* Chat Header */}
            <div className="px-5 py-3.5 border-b border-slate-200 bg-emerald-50/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/src/assets/images/avatar_co_ai_1797044335364.jpg"
                  alt="Cô AI"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-lg object-cover border border-emerald-200"
                />
                <div>
                  <p className="font-display font-bold text-sm text-slate-900">
                    Cô AI · {mode === 'tutor' ? 'Chế độ Gia sư' : 'Chế độ Chấm nhanh'}
                  </p>
                  <p className="text-xs text-slate-600">
                    {studentName
                      ? `Đang hỗ trợ ${studentName} (Lớp ${currentGrade})`
                      : 'Vui lòng vào học ở đầu trang để bắt đầu hỏi AI'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-emerald-800 hidden sm:inline">
                GDPT 2018 · Kết nối tri thức
              </span>
            </div>

            {/* Chat Messages */}
            <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/40">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto py-8 space-y-2">
                  <Sparkles className="w-8 h-8 text-emerald-600" />
                  <p className="font-display font-bold text-slate-900">
                    Sẵn sàng giải đáp thắc mắc Sinh học 8 & 9
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Hãy nhập câu hỏi hoặc tải lên ảnh bài tập, sơ đồ tư duy, bài làm tự luận để Cô AI hướng dẫn em nhé!
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl p-4 text-sm space-y-2 ${
                          isUser
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-xs opacity-80">
                          <span className="font-semibold">
                            {isUser ? studentName || 'Học sinh' : 'Cô AI'}
                          </span>
                          <span>{new Date(msg.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>

                        {msg.imagePreview && (
                          <img
                            src={msg.imagePreview}
                            alt="Hình ảnh bài tập học sinh gửi"
                            className="max-h-56 rounded-xl border border-white/20 object-contain bg-white"
                          />
                        )}

                        <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>

                        {!isUser && (
                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                            <span className="text-xs text-slate-400">
                              {msg.mode === 'tutor' ? 'Gợi ý gia sư' : 'Lời giải chi tiết'}
                            </span>
                            {msg.reported ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Đã gửi giáo viên kiểm duyệt</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setReportingMsgId(msg.id)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-700 cursor-pointer"
                              >
                                <Flag className="w-3.5 h-3.5" />
                                <span>Báo cáo nghi sai</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {sending && (
                <div className="flex justify-start">
                  <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs sm:text-sm text-slate-600">
                    Cô AI đang phân tích kiến thức Vật sống...
                  </div>
                </div>
              )}
            </div>

            {/* Report Incorrect AI Modal Bar */}
            {reportingMsgId && (
              <form
                onSubmit={handleSubmitReport}
                className="p-3.5 bg-amber-50 border-t border-amber-200 flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  required
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Mô tả nội dung nghi sai để thầy/cô kiểm duyệt..."
                  className="flex-1 min-w-[200px] px-3 py-1.5 text-xs sm:text-sm bg-white border border-amber-300 rounded-lg focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={reportingBusy}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg cursor-pointer"
                >
                  {reportingBusy ? 'Đang gửi...' : 'Gửi báo cáo'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReportingMsgId(null);
                    setReportReason('');
                  }}
                  className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Hủy
                </button>
              </form>
            )}

            {/* Error Bar */}
            {error && (
              <div className="px-4 py-2.5 bg-rose-50 border-t border-rose-200 text-xs text-rose-800 flex items-center justify-between gap-2">
                <span>{error}</span>
                <button type="button" onClick={() => setError('')} className="cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Image Preview Bar */}
            {imageDataUrl && (
              <div className="px-4 py-2 bg-emerald-50 border-t border-emerald-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src={imageDataUrl}
                    alt="Xem trước ảnh bài tập"
                    className="w-12 h-12 rounded-lg object-cover border border-emerald-300"
                  />
                  <span className="text-xs font-medium text-emerald-900">
                    Ảnh bài tập / sơ đồ đã sẵn sàng gửi AI phân tích
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setImageDataUrl('');
                    setImageMime('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="text-xs text-rose-700 font-semibold cursor-pointer"
                >
                  Xóa ảnh
                </button>
              </div>
            )}

            {/* Composer */}
            <form onSubmit={handleSend} className="p-3.5 border-t border-slate-200 bg-white flex items-center gap-2">
              {allowImageAnalysis && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Gửi ảnh bài tập hoặc sơ đồ Sinh học"
                    className="p-2.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 border border-slate-200 rounded-xl transition-colors shrink-0 cursor-pointer"
                  >
                    <ImagePlus className="w-5 h-5" />
                  </button>
                </>
              )}

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Nhập câu hỏi Sinh học 8/9 hoặc gửi ảnh bài làm..."
                className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />

              <button
                type="submit"
                disabled={sending || (!input.trim() && !imageDataUrl)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Gửi câu hỏi</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
