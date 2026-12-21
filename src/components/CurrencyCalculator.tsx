import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  Copy,
  MessageCircle,
} from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';
import {
  buildWhatsAppUrl,
  calculateConversion,
  formatDecimalWithSeparators,
  formatPersianDateTime,
  formatRateDisplay,
  normalizeDigitsToEnglish,
} from '../lib/currencyMath';
import {
  CURRENCIES,
  CURRENCY_LIST,
  CurrencyCode,
  makePairId,
  NOT_REGISTERED_MESSAGE,
  type RateSide,
} from '../types/exchange';
import { CurrencyFlag } from './BrandMark';

interface CurrencyCalculatorProps {
  initialFrom?: CurrencyCode;
  initialTo?: CurrencyCode;
  compact?: boolean;
  onNavigateContact?: () => void;
}

export function CurrencyCalculator({
  initialFrom = CurrencyCode.USD,
  initialTo = CurrencyCode.AFN,
  compact = false,
  onNavigateContact,
}: CurrencyCalculatorProps) {
  const { rates, ratesLoading, settings } = useExchange();
  const [fromCurrency, setFromCurrency] = useState<CurrencyCode>(initialFrom);
  const [toCurrency, setToCurrency] = useState<CurrencyCode>(
    initialTo === initialFrom ? CurrencyCode.AFN : initialTo
  );
  const [amountInput, setAmountInput] = useState<string>('100');
  const [rateSide, setRateSide] = useState<RateSide>('buy');
  const [copied, setCopied] = useState(false);

  const pairId = makePairId(fromCurrency, toCurrency);
  const pairRateDoc = rates[pairId];
  const appliedRateStr = pairRateDoc
    ? rateSide === 'buy'
      ? pairRateDoc.buyRate
      : pairRateDoc.sellRate
    : '';

  const calculation = useMemo(() => {
    if (!appliedRateStr) return null;
    return calculateConversion({
      amountRaw: amountInput,
      rateStr: appliedRateStr,
      toCurrency,
      feeEnabled: settings.feeEnabled,
      feePercentStr: settings.feePercent,
    });
  }, [amountInput, appliedRateStr, toCurrency, settings.feeEnabled, settings.feePercent]);

  const handleFromChange = (next: CurrencyCode) => {
    if (next === toCurrency) {
      setToCurrency(fromCurrency);
    }
    setFromCurrency(next);
  };

  const handleToChange = (next: CurrencyCode) => {
    if (next === fromCurrency) {
      setFromCurrency(toCurrency);
    }
    setToCurrency(next);
  };

  const handleSwap = () => {
    const prevFrom = fromCurrency;
    setFromCurrency(toCurrency);
    setToCurrency(prevFrom);
  };

  const cleanNumericInput = (val: string) => {
    // Allow Persian or English digits plus single decimal separator
    const converted = normalizeDigitsToEnglish(val);
    if (converted === '' || /^[0-9]*\.?[0-9]*$/.test(converted)) {
      setAmountInput(converted);
    }
  };

  const whatsappMessage = useMemo(() => {
    const base = settings.whatsappTemplate.trim();
    if (!calculation) {
      return `${base}\nدرخواست استعلام تبدیل ${CURRENCIES[fromCurrency].nameFa} به ${CURRENCIES[toCurrency].nameFa}`;
    }
    const sideLabel = rateSide === 'buy' ? 'خرید' : 'فروش';
    const feeLine = settings.feeEnabled
      ? `کارمزد (${settings.feePercent}%): ${calculation.feeFormatted} ${CURRENCIES[toCurrency].shortNameFa}\n`
      : 'کارمزد: ندارد\n';
    return `${base}\n\nمبلغ مبدأ: ${formatDecimalWithSeparators(calculation.amount, 4)} ${CURRENCIES[fromCurrency].nameFa} (${fromCurrency})\nارز مقصد: ${CURRENCIES[toCurrency].nameFa} (${toCurrency})\nنوع نرخ: ${sideLabel} (${calculation.rateFormatted})\n${feeLine}مبلغ نهایی: ${calculation.netFormatted} ${CURRENCIES[toCurrency].shortNameFa}`;
  }, [calculation, fromCurrency, rateSide, settings.feeEnabled, settings.feePercent, settings.whatsappTemplate, toCurrency]);

  const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, whatsappMessage);

  const handleCopySummary = async () => {
    if (!calculation) return;
    const text = `تبدیل ${formatDecimalWithSeparators(calculation.amount, 4)} ${fromCurrency} به ${toCurrency}\nنرخ تبدیل: 1 ${fromCurrency} = ${calculation.rateFormatted} ${toCurrency}\nمبلغ قبل از کارمزد: ${calculation.grossFormatted} ${toCurrency}\nکارمزد: ${calculation.feeFormatted} ${toCurrency}\nمبلغ نهایی پس از کارمزد: ${calculation.netFormatted} ${toCurrency}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0B1F3A]">
            ماشین‌حساب تبدیل ارز
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            محاسبه فوری و دقیق بر اساس نرخ ثبت‌شده توسط مدیریت
          </p>
        </div>

        {/* Interactive buy/sell segmented control */}
        <div
          role="group"
          aria-label="انتخاب نوع نرخ"
          className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/80"
        >
          <button
            type="button"
            onClick={() => setRateSide('buy')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              rateSide === 'buy'
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            نرخ خرید
          </button>
          <button
            type="button"
            onClick={() => setRateSide('sell')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              rateSide === 'sell'
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            نرخ فروش
          </button>
        </div>
      </div>

      {/* Amount + Currency Selectors */}
      <div className="space-y-4">
        {/* Source Amount & Currency */}
        <div>
          <label
            htmlFor={compact ? 'calc-amount-home' : 'calc-amount-page'}
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            مبلغ و ارز مبدأ
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex-1 relative">
              <input
                id={compact ? 'calc-amount-home' : 'calc-amount-page'}
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={amountInput}
                onChange={(e) => cleanNumericInput(e.target.value)}
                placeholder="مثال: 100"
                className="w-full h-12 px-4 rounded-lg border border-slate-300 bg-slate-50/60 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 outline-none text-base font-bold text-[#0B1F3A] tabular-nums font-mono transition-colors"
              />
            </div>

            <div className="sm:w-56 relative">
              <div className="flex items-center h-12 px-3 rounded-lg border border-slate-300 bg-white focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/15">
                <CurrencyFlag code={fromCurrency} className="w-6 h-6 ml-2" />
                <select
                  aria-label="ارز مبدأ"
                  value={fromCurrency}
                  onChange={(e) => handleFromChange(e.target.value as CurrencyCode)}
                  className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none cursor-pointer"
                >
                  {CURRENCY_LIST.map((code) => (
                    <option key={code} value={code}>
                      {CURRENCIES[code].nameFa} ({code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Preset quick amounts */}
          {!compact && (
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="text-xs text-slate-500">مبالغ پرکاربرد:</span>
              {CURRENCIES[fromCurrency].suggestedAmounts.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmountInput(String(preset))}
                  className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-xs font-medium text-slate-700 tabular-nums font-mono transition-colors cursor-pointer"
                >
                  {formatDecimalWithSeparators(preset, 0)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Swap button centered on hairline divider */}
        <div className="relative flex items-center justify-center py-1">
          <div className="w-full h-px bg-slate-200" />
          <button
            type="button"
            onClick={handleSwap}
            title="جابه‌جایی ارز مبدأ و مقصد"
            aria-label="جابه‌جایی ارز مبدأ و مقصد"
            className="absolute inline-flex items-center justify-center gap-1.5 px-3.5 h-9 rounded-lg border border-slate-300 bg-white hover:bg-emerald-50 hover:border-emerald-500 text-slate-700 hover:text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>جابه‌جایی</span>
          </button>
        </div>

        {/* Target Currency */}
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            ارز مقصد
          </label>
          <div className="flex items-center h-12 px-3 rounded-lg border border-slate-300 bg-white focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/15">
            <CurrencyFlag code={toCurrency} className="w-6 h-6 ml-2" />
            <select
              aria-label="ارز مقصد"
              value={toCurrency}
              onChange={(e) => handleToChange(e.target.value as CurrencyCode)}
              className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none cursor-pointer"
            >
              {CURRENCY_LIST.map((code) => (
                <option key={code} value={code}>
                  {CURRENCIES[code].nameFa} ({code})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results Area */}
      <div className="mt-6 pt-5 border-t border-slate-200">
        {ratesLoading ? (
          <div className="py-6 space-y-2.5 animate-pulse">
            <div className="h-4 bg-slate-200 rounded w-1/3" />
            <div className="h-9 bg-slate-200 rounded w-2/3" />
          </div>
        ) : !pairRateDoc ? (
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">{NOT_REGISTERED_MESSAGE}</p>
              <p className="text-xs text-amber-800/90 mt-1 leading-relaxed">
                مسیر {CURRENCIES[fromCurrency].nameFa} به {CURRENCIES[toCurrency].nameFa} ({pairId.replace('_', ' → ')}) هنوز قیمت‌گذاری نشده است. پس از ثبت نرخ در پنل مدیریت، محاسبه فوری اینجا فعال می‌شود.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Final result highlight */}
            <div className="rounded-lg bg-[#0B1F3A] text-white p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-300 mb-1.5">
                <span>مبلغ نهایی پس از کارمزد</span>
                <span dir="ltr" className="font-mono tabular-nums">
                  1 {fromCurrency} = {formatRateDisplay(appliedRateStr)} {toCurrency}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums font-mono text-white" dir="ltr">
                  {calculation ? calculation.netFormatted : '0'}
                </div>
                <div className="text-sm font-semibold text-emerald-400">
                  {CURRENCIES[toCurrency].nameFa} ({toCurrency})
                </div>
              </div>
            </div>

            {/* Detailed breakdown */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">نرخ تبدیل ({rateSide === 'buy' ? 'خرید' : 'فروش'})</dt>
                <dd dir="ltr" className="font-semibold text-slate-900 tabular-nums font-mono">
                  {formatRateDisplay(appliedRateStr)} {toCurrency}
                </dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">مبلغ اولیه</dt>
                <dd dir="ltr" className="font-semibold text-slate-900 tabular-nums font-mono">
                  {calculation ? calculation.grossFormatted : '0'} {toCurrency}
                </dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">
                  کارمزد {settings.feeEnabled ? `(${settings.feePercent}%)` : '(غیرفعال)'}
                </dt>
                <dd dir="ltr" className="font-semibold text-slate-900 tabular-nums font-mono">
                  {settings.feeEnabled && calculation ? calculation.feeFormatted : '0'} {toCurrency}
                </dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-500">آخرین تغییر نرخ</dt>
                <dd className="text-xs font-medium text-slate-700">
                  {formatPersianDateTime(pairRateDoc.updatedAt)}
                </dd>
              </div>
            </dl>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>هماهنگی تبدیل در واتساپ</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onNavigateContact}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>تماس با صرافی برای تبدیل</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleCopySummary()}
                disabled={!calculation}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-sm font-medium transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>کپی محاسبه</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
