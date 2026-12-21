import { ArrowLeft } from 'lucide-react';
import { CurrencyCalculator } from '../components/CurrencyCalculator';
import { CurrencyFlag } from '../components/BrandMark';
import { useExchange } from '../context/ExchangeContext';
import { formatRateDisplay } from '../lib/currencyMath';
import {
  ALL_PAIR_DEFINITIONS,
  CurrencyCode,
  NOT_REGISTERED_MESSAGE,
  type AppRoute,
} from '../types/exchange';

interface CalculatorPageProps {
  initialFrom?: CurrencyCode;
  initialTo?: CurrencyCode;
  onNavigate: (route: AppRoute, params?: { from?: CurrencyCode; to?: CurrencyCode }) => void;
}

export function CalculatorPage({
  initialFrom = CurrencyCode.USD,
  initialTo = CurrencyCode.AFN,
  onNavigate,
}: CalculatorPageProps) {
  const { rates, settings } = useExchange();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 animate-fade-up">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
          ماشین‌حساب تبدیل ارز
        </h1>
        <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
          تمامی ۱۲ مسیر تبدیل دوطرفه بین تومان ایران (IRT)، افغانی افغانستان (AFN)، دلار آمریکا (USD) و یورو اروپا (EUR) با دقت کامل و لحاظ کردن درصد کارمزد محاسبه می‌شوند.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <CurrencyCalculator
            key={`${initialFrom}_${initialTo}`}
            initialFrom={initialFrom}
            initialTo={initialTo}
            onNavigateContact={() => onNavigate('/contact')}
          />

          <div className="mt-5 text-xs text-slate-500 leading-relaxed flex flex-wrap items-center justify-between gap-2 px-1">
            <span>
              وضعیت کارمزد فعلی:{' '}
              <strong className="text-slate-700">
                {settings.feeEnabled ? `${settings.feePercent}% فعال` : 'غیرفعال (۰٪)'}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('/history')}
              className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline cursor-pointer"
            >
              <span>مشاهده تاریخچه نرخ‌ها</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50">
            <h2 className="text-sm font-bold text-[#0B1F3A]">انتخاب سریع از ۱۲ مسیر تبدیل</h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {ALL_PAIR_DEFINITIONS.map((pair) => {
              const doc = rates[pair.pairId];
              return (
                <button
                  key={pair.pairId}
                  type="button"
                  onClick={() =>
                    onNavigate('/calculator', { from: pair.from, to: pair.to })
                  }
                  className="w-full px-5 py-3 flex items-center justify-between gap-3 hover:bg-emerald-50/50 transition-colors text-right cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center -space-x-2 space-x-reverse">
                      <CurrencyFlag code={pair.from} className="w-5 h-5" />
                      <CurrencyFlag code={pair.to} className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-[#0B1F3A]">{pair.labelFa}</div>
                      <div dir="ltr" className="text-[11px] font-mono text-slate-400 text-right">
                        {pair.from} → {pair.to}
                      </div>
                    </div>
                  </div>
                  <div className="text-left">
                    {doc ? (
                      <div dir="ltr" className="text-xs font-mono font-semibold text-emerald-700 tabular-nums">
                        {formatRateDisplay(doc.buyRate)}
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400">{NOT_REGISTERED_MESSAGE.split(' ').slice(0, 3).join(' ')}…</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
