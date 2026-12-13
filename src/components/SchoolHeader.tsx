import { Menu, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { SchoolCrestSvg } from './SchoolCrestSvg';

export type ActiveView = 'student' | 'admin';

interface SchoolHeaderProps {
  activeView: ActiveView;
  onNavigateSection: (sectionId: string) => void;
  onOpenAdmin: () => void;
  onReturnStudent: () => void;
}

const NAV_LINKS = [
  { id: 'bai-giang', label: 'Bài giảng' },
  { id: 'on-tap', label: 'Ôn tập' },
  { id: 'kiem-tra', label: 'Kiểm tra' },
  { id: 'tro-giang-ai', label: 'Trợ giảng AI' },
  { id: 'ho-so', label: 'Hồ sơ' },
];

export function SchoolHeader({
  activeView,
  onNavigateSection,
  onOpenAdmin,
  onReturnStudent,
}: SchoolHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-emerald-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Title */}
        <button
          type="button"
          onClick={() => {
            onReturnStudent();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-lg"
        >
          <SchoolCrestSvg className="w-9 h-9 shrink-0" />
          <span className="font-display font-bold text-base sm:text-lg tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Trường THCS Hiệp Phước
          </span>
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
          {NAV_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onReturnStudent();
                onNavigateSection(item.id);
              }}
              className="py-1 text-slate-600 hover:text-emerald-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          {activeView === 'admin' ? (
            <button
              type="button"
              onClick={onReturnStudent}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Khu vực học sinh
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>QUẢN TRỊ VIÊN</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Mở menu điều hướng"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-emerald-100 bg-white px-4 py-3 flex flex-wrap gap-2">
          {NAV_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onReturnStudent();
                onNavigateSection(item.id);
              }}
              className="px-3 py-2 text-sm font-medium text-slate-700 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-800 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
