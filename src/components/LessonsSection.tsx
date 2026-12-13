import { BookOpen, CheckCircle2, ExternalLink, GitBranch, PlayCircle, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GradeLevel, Lesson } from '../types';

interface LessonsSectionProps {
  lessons: Lesson[];
  studentGrade?: GradeLevel;
  completedLessonIds: string[];
  isAuthenticated: boolean;
  onCompleteLesson: (lessonId: string) => Promise<void>;
  onAskAiAboutLesson: (lessonTitle: string, grade: GradeLevel) => void;
}

export function LessonsSection({
  lessons,
  studentGrade,
  completedLessonIds,
  isAuthenticated,
  onCompleteLesson,
  onAskAiAboutLesson,
}: LessonsSectionProps) {
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(studentGrade || 8);
  const filteredLessons = lessons
    .filter((l) => l.grade === selectedGrade)
    .sort((a, b) => a.lessonNumber - b.lessonNumber);

  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState('');

  useEffect(() => {
    if (studentGrade) {
      setSelectedGrade(studentGrade);
    }
  }, [studentGrade]);

  useEffect(() => {
    if (filteredLessons.length > 0 && !filteredLessons.some((l) => l.id === selectedLessonId)) {
      setSelectedLessonId(filteredLessons[0].id);
    }
  }, [selectedGrade, filteredLessons, selectedLessonId]);

  const activeLesson = filteredLessons.find((l) => l.id === selectedLessonId) || filteredLessons[0];
  const isCompleted = activeLesson ? completedLessonIds.includes(activeLesson.id) : false;

  const handleLearnClick = async () => {
    if (!activeLesson) return;
    if (!isAuthenticated) {
      setActionNotice('Em hãy nhập họ tên và nhấn VÀO HỌC ở đầu trang để lưu tiến độ bài học.');
      return;
    }
    setActionNotice('');
    setMarkingId(activeLesson.id);
    try {
      await onCompleteLesson(activeLesson.id);
      setActionNotice('Đã ghi nhận hoàn thành bài học vào hồ sơ của em!');
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Không thể lưu tiến độ.');
    } finally {
      setMarkingId(null);
    }
  };

  // Group lessons by chapter
  const chapters = Array.from(new Set(filteredLessons.map((l) => l.chapter)));

  return (
    <section id="bai-giang" className="py-12 border-b border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold text-emerald-700 mb-1">
              Phần 1 · Chương trình Khoa học Tự nhiên (Phần Vật sống)
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Bài giảng Sinh học theo Sách giáo khoa
            </h2>
          </div>

          {/* Grade Switcher */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setSelectedGrade(8)}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                selectedGrade === 8
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              KHTN Lớp 8
            </button>
            <button
              type="button"
              onClick={() => setSelectedGrade(9)}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                selectedGrade === 9
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              KHTN Lớp 9
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Sidebar: Chapter & Lesson Tree */}
          <aside className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
            {chapters.map((chapter) => (
              <div key={chapter} className="space-y-1.5">
                <h3 className="text-xs font-bold text-emerald-800 px-2 py-1">{chapter}</h3>
                <div className="space-y-1">
                  {filteredLessons
                    .filter((l) => l.chapter === chapter)
                    .map((lesson) => {
                      const active = activeLesson?.id === lesson.id;
                      const done = completedLessonIds.includes(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => {
                            setSelectedLessonId(lesson.id);
                            setActionNotice('');
                          }}
                          className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            active
                              ? 'bg-emerald-600 text-white font-semibold'
                              : 'bg-white hover:bg-emerald-50 text-slate-700 border border-slate-200/80'
                          }`}
                        >
                          <span className="truncate">{lesson.title}</span>
                          {done && (
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-100' : 'text-emerald-600'}`}
                            />
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </aside>

          {/* Right Panel: Lesson Content */}
          {activeLesson ? (
            <article className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    KHTN Lớp {activeLesson.grade} · {activeLesson.chapter}
                  </p>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                    {activeLesson.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{activeLesson.summary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={markingId === activeLesson.id}
                    onClick={handleLearnClick}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isCompleted
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{isCompleted ? 'Đã học bài này' : 'HỌC BÀI'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAskAiAboutLesson(activeLesson.title, activeLesson.grade)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Hỏi AI bài này</span>
                  </button>
                </div>
              </div>

              {actionNotice && (
                <div className="p-3 text-xs sm:text-sm bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg">
                  {actionNotice}
                </div>
              )}

              {/* Visual Diagram + Optional Video */}
              <div className="grid md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-7 space-y-4">
                  {activeLesson.theorySections.map((sec, idx) => (
                    <div key={idx} className="space-y-2">
                      <h4 className="font-display font-bold text-base text-slate-900">{sec.heading}</h4>
                      <ul className="space-y-1.5 text-sm text-slate-700 leading-relaxed list-disc pl-5">
                        {sec.points.map((pt, pIdx) => (
                          <li key={pIdx}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                <div className="md:col-span-5 space-y-3">
                  <div className="rounded-xl overflow-hidden border border-slate-200 bg-emerald-50">
                    <img
                      src={
                        activeLesson.imageUrl ||
                        (activeLesson.grade === 8
                          ? '/src/assets/images/grade8_human_biology_1797044336751.jpg'
                          : '/src/assets/images/grade9_genetics_dna_1797044337105.jpg')
                      }
                      alt={activeLesson.imageCaption || activeLesson.title}
                      referrerPolicy="no-referrer"
                      className="w-full aspect-[4/3] object-cover"
                    />
                    {activeLesson.imageCaption && (
                      <p className="p-2.5 text-xs text-slate-600 bg-slate-50 border-t border-slate-200">
                        {activeLesson.imageCaption}
                      </p>
                    )}
                  </div>

                  {activeLesson.videoUrl && /^https?:\/\//i.test(activeLesson.videoUrl) && (
                    <a
                      href={activeLesson.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 p-3 text-xs sm:text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <PlayCircle className="w-4 h-4 shrink-0" />
                        <span>Xem video minh họa bài giảng</span>
                      </span>
                      <ExternalLink className="w-4 h-4 shrink-0" />
                    </a>
                  )}
                </div>
              </div>

              {/* Mind Map Section */}
              {activeLesson.mindMap.length > 0 && (
                <div className="pt-5 border-t border-slate-100 space-y-3">
                  <div className="flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-emerald-700" />
                    <h4 className="font-display font-bold text-base text-slate-900">
                      Sơ đồ tư duy trọng tâm
                    </h4>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {activeLesson.mindMap.map((branch) => (
                      <div
                        key={branch.id}
                        className="p-3.5 bg-emerald-50/50 border border-emerald-200/80 rounded-xl"
                      >
                        <p className="font-display font-bold text-sm text-emerald-900 mb-2">
                          {branch.title}
                        </p>
                        <ul className="space-y-1 text-xs text-slate-700">
                          {branch.children.map((child, cIdx) => (
                            <li key={cIdx} className="flex items-start gap-1.5">
                              <span className="text-emerald-600 font-bold">•</span>
                              <span>{child}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Biology Glossary Section */}
              {activeLesson.glossary.length > 0 && (
                <div className="pt-5 border-t border-slate-100 space-y-3">
                  <h4 className="font-display font-bold text-base text-slate-900">Thuật ngữ Sinh học</h4>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {activeLesson.glossary.map((item, gIdx) => (
                      <div key={gIdx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                        <p className="text-sm font-bold text-teal-800">{item.term}</p>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.definition}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ) : (
            <div className="lg:col-span-8 p-8 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-2xl">
              Chưa có bài giảng cho khối lớp này.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
