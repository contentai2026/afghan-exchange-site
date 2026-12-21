import { useState, type ReactNode } from 'react';
import { Clock, Lock, MapPin, Menu, MessageCircle, Phone, ShieldCheck, X } from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { buildPhoneHref, buildWhatsAppUrl, formatPersianDateTime } from '../lib/currencyMath';
import type { AppRoute } from '../types/exchange';
import { BrandMark } from './BrandMark';

interface LayoutProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  children: ReactNode;
}

const NAV_ITEMS: { route: AppRoute; label: string }[] = [
  { route: '/', label: 'صفحه اصلی' },
  { route: '/calculator', label: 'ماشین‌حساب' },
  { route: '/rates', label: 'جدول نرخ‌ها' },
  { route: '/history', label: 'تاریخچه نرخ' },
  { route: '/about', label: 'درباره ما' },
  { route: '/contact', label: 'تماس با ما' },
];

export function Layout({ route, onNavigate, children }: LayoutProps) {
  const { settings, isAdmin, user, lastUpdatedAt } = useExchange();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, settings.whatsappTemplate);
  const phoneHref = buildPhoneHref(settings.phoneNumber);

  const handleNav = (target: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(target);
  };

  const isAdminRoute = route === '/admin' || route === '/admin/login';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: Brand wordmark — Nav links — 1 primary action */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand mark + single-line name */}
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="flex items-center gap-2.5 text-right whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-lg py-1"
          >
            <BrandMark className="w-8 h-8 shrink-0" />
            <span className="text-base sm:text-lg font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap">
              {settings.exchangeName}
            </span>
          </button>

          {/* Zone 2: Clean single-line typography nav links */}
          <nav
            aria-label="منوی اصلی"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {NAV_ITEMS.map((item) => {
              const active = route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#0B1F3A] font-semibold'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-0.5 bg-emerald-600 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action + mobile menu trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleNav(user && isAdmin ? '/admin' : '/admin/login')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#112B4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user && isAdmin ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>داشبورد مدیریت</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>ورود مدیر</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'بستن منو' : 'باز کردن منو'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  className={`w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-50 text-emerald-800 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleNav(user && isAdmin ? '/admin' : '/admin/login')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#0B1F3A] text-white hover:bg-[#112B4E] transition-colors cursor-pointer"
              >
                {user && isAdmin ? (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>داشبورد مدیریت</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>ورود مدیر</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main page content */}
      <main className="flex-1 w-full">{children}</main>

      {/* Footer with editable contact information */}
      {!isAdminRoute && (
        <footer className="bg-[#0B1F3A] text-slate-200 border-t border-[#1A3B66] mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
              {/* Brand info */}
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <BrandMark className="w-9 h-9" />
                  <span className="text-lg font-bold text-white">{settings.exchangeName}</span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  مرجع نمایش نرخ روز ارزهای تومان، افغانی، دلار و یورو همراه با ماشین‌حساب دقیق و ارتباط مستقیم با صرافی.
                </p>
                <div className="text-xs text-slate-400">
                  آخرین به‌روزرسانی نرخ‌ها: {formatPersianDateTime(lastUpdatedAt)}
                </div>
              </div>

              {/* Navigation links */}
              <div>
                <h3 className="text-sm font-semibold text-white mb-4">دسترسی سریع</h3>
                <ul className="space-y-2.5 text-sm">
                  {NAV_ITEMS.map((item) => (
                    <li key={item.route}>
                      <button
                        type="button"
                        onClick={() => handleNav(item.route)}
                        className="text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      onClick={() => handleNav(user && isAdmin ? '/admin' : '/admin/login')}
                      className="text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      {user && isAdmin ? 'داشبورد مدیریت' : 'ورود مدیر'}
                    </button>
                  </li>
                </ul>
              </div>

              {/* Contact Details */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white mb-4">اطلاعات تماس</h3>
                <div className="flex items-start gap-2.5 text-sm text-slate-300">
                  <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{settings.address || 'هنوز ثبت نشده است'}</span>
                </div>
                <div className="flex items-start gap-2.5 text-sm text-slate-300">
                  <Clock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{settings.workingHours || 'هنوز ثبت نشده است'}</span>
                </div>
                <div className="flex items-center gap-2.5 text-sm text-slate-300">
                  <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span dir="ltr" className="tabular-nums font-mono">
                    {settings.phoneNumber || 'ثبت نشده'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-sm text-slate-300">
                  <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span dir="ltr" className="tabular-nums font-mono">
                    {settings.whatsappNumber ? `+${settings.whatsappNumber}` : 'ثبت نشده'}
                  </span>
                </div>
              </div>

              {/* Direct contact CTAs */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white mb-4">ارتباط مستقیم</h3>
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>گفتگو در واتساپ</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleNav('/contact')}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-700/60 text-emerald-100 text-sm font-medium hover:bg-emerald-700 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>اطلاعات واتساپ در بخش تماس</span>
                  </button>
                )}

                {phoneHref ? (
                  <a
                    href={phoneHref}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-slate-600 hover:border-slate-400 text-white text-sm font-medium transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    <span>تماس تلفنی مستقیم</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleNav('/contact')}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-slate-700 text-slate-300 hover:text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    <Phone className="w-4 h-4" />
                    <span>صفحه تماس با ما</span>
                  </button>
                )}
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-[#1A3B66] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
              <span>© {new Date().getFullYear()} {settings.exchangeName} — تمامی حقوق محفوظ است.</span>
              <span>محاسبه دقیق ارز بدون خطای گرد کردن اعشار</span>
            </div>
          </div>
        </footer>
      )}

      {/* Floating WhatsApp action button (compact, positioned cleanly at bottom-left for RTL) */}
      {!isAdminRoute && (
        <div className="fixed bottom-5 left-5 z-30">
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="ارتباط مستقیم در واتساپ"
              className="group inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/25 transition-transform active:scale-95"
            >
              <MessageCircle className="w-5 h-5 shrink-0" />
              <span className="text-sm font-semibold whitespace-nowrap hidden sm:inline">واتساپ</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('/contact')}
              aria-label="اطلاعات واتساپ صرافی"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-700 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-900/25 transition-transform active:scale-95 cursor-pointer"
            >
              <MessageCircle className="w-5 h-5 shrink-0" />
              <span className="text-sm font-semibold whitespace-nowrap hidden sm:inline">واتساپ</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
