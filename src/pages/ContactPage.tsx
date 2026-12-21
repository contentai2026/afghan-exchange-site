import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import { buildPhoneHref, buildWhatsAppUrl } from '../lib/currencyMath';

export function ContactPage() {
  const { settings } = useExchange();
  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, settings.whatsappTemplate);
  const phoneHref = buildPhoneHref(settings.phoneNumber);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 animate-fade-up">
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-semibold text-emerald-700 mb-2">تماس با ما</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
          ارتباط مستقیم با {settings.exchangeName}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
          برای استعلام نرخ لحظه‌ای، هماهنگی تبدیل ارز یا دریافت راهنمایی، از طریق واتساپ یا تماس مستقیم با ما در ارتباط باشید.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* WhatsApp Primary Card */}
        <div className="lg:col-span-6 bg-[#0B1F3A] text-white rounded-xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-emerald-600 flex items-center justify-center mb-5">
              <MessageCircle className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-bold mb-2">پشتیبانی مستقیم در واتساپ</h2>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              با کلیک روی دکمه زیر، چت واتساپ صرافی همراه با پیام آماده برای شما باز می‌شود.
            </p>

            <div className="rounded-lg bg-white/10 border border-white/15 p-4 text-sm text-slate-100 leading-relaxed mb-6">
              <div className="text-xs text-emerald-300 font-semibold mb-1.5">پیام آماده مشتری:</div>
              {settings.whatsappTemplate}
            </div>

            <div className="flex items-center justify-between text-sm border-t border-white/10 pt-4">
              <span className="text-slate-400">شماره واتساپ صرافی:</span>
              <span dir="ltr" className="font-mono font-semibold text-white tabular-nums">
                {settings.whatsappNumber ? `+${settings.whatsappNumber}` : 'هنوز ثبت نشده است'}
              </span>
            </div>
          </div>

          <div className="mt-6">
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
                <span>باز کردن چت واتساپ</span>
              </a>
            ) : (
              <div className="rounded-lg bg-amber-500/20 border border-amber-400/30 p-3.5 text-xs text-amber-100 leading-relaxed">
                شماره واتساپ هنوز توسط مدیر در پنل مدیریت ثبت نشده است.
              </div>
            )}
          </div>
        </div>

        {/* Phone, Address & Hours */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-6">
            <div className="flex items-start gap-4 pb-5 border-b border-slate-100">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#0B1F3A] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-[#0B1F3A]">شماره تلفن</h3>
                <p dir="ltr" className="text-base font-mono font-semibold text-slate-800 mt-1 text-right tabular-nums">
                  {settings.phoneNumber || 'هنوز ثبت نشده است'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 pb-5 border-b border-slate-100">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#0B1F3A] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-[#0B1F3A]">آدرس صرافی</h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  {settings.address || 'هنوز ثبت نشده است'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#0B1F3A] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-[#0B1F3A]">ساعات کاری</h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  {settings.workingHours || 'هنوز ثبت نشده است'}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4">
            {phoneHref ? (
              <a
                href={phoneHref}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#0B1F3A] hover:bg-[#112B4E] text-white text-sm font-semibold transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>تماس تلفنی مستقیم</span>
              </a>
            ) : (
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-500 text-center">
                شماره تلفن مستقیم پس از ثبت در پنل مدیریت فعال می‌شود.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
