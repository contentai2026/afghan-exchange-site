import { useState } from 'react';
import { Clock, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { buildWhatsAppUrl } from '../lib/currencyMath';
import type { AppRoute } from '../types/exchange';

const ABOUT_IMAGE_PATH = '/src/assets/images/about_trust_office_1797707786844.jpg';

export function AboutPage({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  const { settings } = useExchange();
  const [imgFailed, setImgFailed] = useState(false);
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, settings.whatsappTemplate);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-fade-up">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs font-semibold text-emerald-700 mb-2">درباره ما</p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#0B1F3A] leading-tight">
            {settings.exchangeName}
          </h1>
          <p className="mt-5 text-base text-slate-600 leading-8 whitespace-pre-line">
            {settings.aboutText}
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-slate-200 text-sm">
            <div className="flex items-start gap-2.5 text-slate-700">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-[#0B1F3A]">آدرس</div>
                <div className="text-slate-600 mt-0.5">{settings.address}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-slate-700">
              <Clock className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-[#0B1F3A]">ساعات کاری</div>
                <div className="text-slate-600 mt-0.5">{settings.workingHours}</div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>گفتگو با صرافی در واتساپ</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>تماس با صرافی</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/rates')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>مشاهده نرخ‌های روز</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-[#0B1F3A] h-full min-h-[300px] relative">
            {!imgFailed ? (
              <img
                src={ABOUT_IMAGE_PATH}
                alt="دفتر مشاوره مالی صرافی آنلاین افغانستان"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center text-white">
                <ShieldCheck className="w-12 h-12 text-emerald-400 mb-3" />
                <div className="text-lg font-bold">{settings.exchangeName}</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-16 pt-12 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="text-xs font-semibold text-emerald-700 mb-2">۰۱</div>
          <h2 className="text-base font-bold text-[#0B1F3A] mb-2">شفافیت نرخ خرید و فروش</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            نرخ خرید و فروش هر یک از ۱۲ مسیر تبدیل به‌صورت مجزا ثبت شده و در دسترس تمام مشتریان است.
          </p>
        </div>
        <div>
          <div className="text-xs font-semibold text-emerald-700 mb-2">۰۲</div>
          <h2 className="text-base font-bold text-[#0B1F3A] mb-2">سابقه تغییرات قابل بررسی</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            تمام تغییرات انجام‌شده توسط مدیریت با تاریخ دقیق ذخیره و در نمودار تاریخچه نمایش داده می‌شوند.
          </p>
        </div>
        <div>
          <div className="text-xs font-semibold text-emerald-700 mb-2">۰۳</div>
          <h2 className="text-base font-bold text-[#0B1F3A] mb-2">دسترسی مستقیم و سریع</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            ارتباط مستقیم با واتساپ و شماره تماس صرافی برای هماهنگی مطمئن و بدون واسطه.
          </p>
        </div>
      </div>
    </div>
  );
}
