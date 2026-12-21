import { useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  Clock,
  MessageCircle,
  Phone,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { CurrencyFlag } from '../components/BrandMark';
import { CurrencyCalculator } from '../components/CurrencyCalculator';
import { useExchange } from '../context/ExchangeContext';
import {
  buildPhoneHref,
  buildWhatsAppUrl,
  formatPersianDateTime,
  formatRateDisplay,
} from '../lib/currencyMath';
import {
  ALL_PAIR_DEFINITIONS,
  CURRENCIES,
  NOT_REGISTERED_MESSAGE,
  type AppRoute,
  type CurrencyCode,
} from '../types/exchange';

interface HomePageProps {
  onNavigate: (route: AppRoute, params?: { from?: CurrencyCode; to?: CurrencyCode }) => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/hero_exchange_office_1797707784779.jpg';

export function HomePage({ onNavigate }: HomePageProps) {
  const { rates, ratesLoading, settings, lastUpdatedAt, configuredPairCount } = useExchange();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const primaryPairs = ALL_PAIR_DEFINITIONS.filter((p) => p.isPrimary);
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, settings.whatsappTemplate);
  const phoneHref = buildPhoneHref(settings.phoneNumber);

  return (
    <div className="animate-fade-up">
      {/* Hero Section */}
      <section className="relative bg-[#0B1F3A] text-white overflow-hidden">
        {!heroImgFailed && (
          <img
            src={HERO_IMAGE_PATH}
            alt="سالن مدرن صرافی آنلاین افغانستان"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-l from-[#071426]/95 via-[#0B1F3A]/88 to-[#0B1F3A]/72"
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-emerald-300 mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0" />
              <span>آخرین به‌روزرسانی نرخ‌ها: {formatPersianDateTime(lastUpdatedAt)}</span>
            </p>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white [text-wrap:balance]">
              {settings.exchangeName}
            </h1>

            <p className="mt-4 text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              مشاهده نرخ‌های لحظه‌ای تومان ایران، افغانی افغانستان، دلار آمریکا و یورو اروپا با محاسبه دقیق بدون خطای گرد کردن و ارتباط مستقیم در واتساپ.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/calculator')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Calculator className="w-4 h-4" />
                <span>محاسبه تبدیل ارز</span>
              </button>

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-300" />
                  <span>ارتباط در واتساپ</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('/contact')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-300" />
                  <span>اطلاعات تماس</span>
                </button>
              )}
            </div>

            <div className="mt-10 pt-6 border-t border-white/15 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs sm:text-sm text-slate-200">
              <span>۴ ارز اصلی · ۱۲ مسیر تبدیل دوطرفه</span>
              {settings.phoneNumber && (
                <span dir="ltr" className="font-mono tabular-nums text-white">
                  {settings.phoneNumber}
                </span>
              )}
              {settings.whatsappNumber && (
                <span dir="ltr" className="font-mono tabular-nums text-emerald-300">
                  WhatsApp: +{settings.whatsappNumber}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Primary Live Rates Table */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 sm:px-7 py-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0B1F3A]">
                نرخ‌های روز ارز
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {configuredPairCount > 0
                  ? `${configuredPairCount} مسیر تبدیل از ۱۲ مسیر فعال ثبت شده است`
                  : NOT_REGISTERED_MESSAGE}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('/history')}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-[#0B1F3A] transition-colors whitespace-nowrap cursor-pointer"
              >
                <TrendingUp className="w-4 h-4" />
                <span>تاریخچه تغییرات</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/rates')}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-700 hover:text-emerald-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>مشاهده همه ۱۲ مسیر</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          {ratesLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
                    <th className="py-3.5 px-5 sm:px-7">مسیر تبدیل</th>
                    <th className="py-3.5 px-4">نرخ خرید صرافی</th>
                    <th className="py-3.5 px-4">نرخ فروش صرافی</th>
                    <th className="py-3.5 px-4">به‌روزرسانی</th>
                    <th className="py-3.5 px-5 sm:px-7 text-left">تبدیل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {primaryPairs.map((pair) => {
                    const doc = rates[pair.pairId];
                    return (
                      <tr
                        key={pair.pairId}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-4 px-5 sm:px-7">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center -space-x-2 space-x-reverse">
                              <CurrencyFlag code={pair.from} className="w-6 h-6" />
                              <CurrencyFlag code={pair.to} className="w-6 h-6" />
                            </div>
                            <div>
                              <div className="font-semibold text-[#0B1F3A]">
                                {pair.labelFa}
                              </div>
                              <div
                                dir="ltr"
                                className="text-xs font-mono text-slate-500 text-right"
                              >
                                {pair.from} → {pair.to}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          {doc ? (
                            <span
                              dir="ltr"
                              className="inline-block font-mono font-semibold text-emerald-700 tabular-nums"
                            >
                              {formatRateDisplay(doc.buyRate)}{' '}
                              <span className="text-xs font-normal text-slate-500">
                                {pair.to}
                              </span>
                            </span>
                          ) : (
                            <span className="text-xs text-slate-500">
                              {NOT_REGISTERED_MESSAGE}
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4">
                          {doc ? (
                            <span
                              dir="ltr"
                              className="inline-block font-mono font-semibold text-[#0B1F3A] tabular-nums"
                            >
                              {formatRateDisplay(doc.sellRate)}{' '}
                              <span className="text-xs font-normal text-slate-500">
                                {pair.to}
                              </span>
                            </span>
                          ) : (
                            <span className="text-xs text-slate-500">
                              {NOT_REGISTERED_MESSAGE}
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {doc ? formatPersianDateTime(doc.updatedAt) : '—'}
                        </td>

                        <td className="py-4 px-5 sm:px-7 text-left">
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate('/calculator', {
                                from: pair.from,
                                to: pair.to,
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1F3A] hover:text-emerald-700 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <span>محاسبه</span>
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Split Section: Interactive Calculator + Direct Contact Card */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7">
            <CurrencyCalculator
              compact
              onNavigateContact={() => onNavigate('/contact')}
            />
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between bg-[#0B1F3A] text-white rounded-xl p-6 sm:p-8 border border-[#1A3B66]">
            <div className="space-y-5">
              <div className="w-11 h-11 rounded-lg bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <MessageCircle className="w-5 h-5" />
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white leading-snug">
                  هماهنگی سریع تبدیل ارز در واتساپ
                </h2>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                  برای دریافت تأیید نهایی نرخ، هماهنگی حواله یا تبدیل مبالغ بالا، مستقیماً با بخش مدیریت صرافی در واتساپ یا از طریق تماس تلفنی در ارتباط باشید.
                </p>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">شماره واتساپ</span>
                  <span dir="ltr" className="font-mono tabular-nums text-white font-semibold">
                    {settings.whatsappNumber ? `+${settings.whatsappNumber}` : 'ثبت نشده است'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">شماره تماس</span>
                  <span dir="ltr" className="font-mono tabular-nums text-white font-semibold">
                    {settings.phoneNumber || 'ثبت نشده است'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">ساعات کاری</span>
                  <span className="text-slate-200 text-left">{settings.workingHours}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">وضعیت کارمزد</span>
                  <span className="text-emerald-300 font-medium">
                    {settings.feeEnabled ? `${settings.feePercent}% فعال` : 'بدون کارمزد اضافی'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-2.5">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>شروع گفتگو در واتساپ</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('/contact')}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>مشاهده اطلاعات تماس</span>
                </button>
              )}

              {phoneHref ? (
                <a
                  href={phoneHref}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-medium transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  <span>تماس مستقیم تلفنی</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('/contact')}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-white/20 hover:bg-white/10 text-slate-200 text-sm font-medium transition-colors cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                  <span>آدرس و ساعات کاری</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Supported Currencies & Editorial Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <div className="border-t border-slate-200 pt-12">
          <h2 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] mb-8">
            اصول کاری {settings.exchangeName}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            <div>
              <div className="text-xs font-semibold text-emerald-700 mb-2 tabular-nums">۰۱</div>
              <h3 className="text-base font-bold text-[#0B1F3A] mb-2">
                نرخ‌های واقعی و به‌روزرسانی لحظه‌ای
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                هیچ نرخ آزمایشی یا غیرواقعی در سایت نمایش داده نمی‌شود. هر تغییری که مدیریت ثبت کند در همان لحظه برای تمام کاربران نمایش داده می‌شود.
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold text-emerald-700 mb-2 tabular-nums">۰۲</div>
              <h3 className="text-base font-bold text-[#0B1F3A] mb-2">
                محاسبات دقیق بدون خطای گرد کردن
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                ماشین‌حساب تبدیل ارز با موتور حسابداری دهدهی دقیق کار می‌کند و کارمزد و مبلغ نهایی را در تمام ۱۲ مسیر تبدیل بین IRT، AFN، USD و EUR بدون خطای اعشار محاسبه می‌کند.
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold text-emerald-700 mb-2 tabular-nums">۰۳</div>
              <h3 className="text-base font-bold text-[#0B1F3A] mb-2 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>شفافیت تاریخچه و امنیت بالا</span>
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                تمام تغییرات نرخ‌ها با تاریخ دقیق در بخش تاریخچه ثبت می‌شوند و دسترسی تغییر نرخ‌ها تنها برای مدیر احراز هویت‌شده مجاز است.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Currencies Overview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {(['IRT', 'AFN', 'USD', 'EUR'] as CurrencyCode[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onNavigate('/rates')}
              className="text-right bg-white border border-slate-200 hover:border-emerald-500 rounded-xl p-4 sm:p-5 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <CurrencyFlag code={code} className="w-8 h-8" />
                <span className="text-xs font-mono font-semibold text-slate-500">{code}</span>
              </div>
              <div className="text-sm font-bold text-[#0B1F3A]">{CURRENCIES[code].nameFa}</div>
              <div className="text-xs text-slate-500 mt-1">{CURRENCIES[code].countryFa}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
