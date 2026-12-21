import { useMemo, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import Decimal from 'decimal.js';
import { CurrencyFlag } from '../components/BrandMark';
import { useExchange } from '../context/ExchangeContext';
import {
  formatDecimalWithSeparators,
  formatPersianDateTime,
  formatRateDisplay,
} from '../lib/currencyMath';
import {
  ALL_PAIR_DEFINITIONS,
  CURRENCIES,
  CURRENCY_LIST,
  NOT_REGISTERED_MESSAGE,
  type AppRoute,
  type CurrencyCode,
} from '../types/exchange';

interface RatesTablePageProps {
  onNavigate: (route: AppRoute, params?: { from?: CurrencyCode; to?: CurrencyCode }) => void;
}

export function RatesTablePage({ onNavigate }: RatesTablePageProps) {
  const { rates, ratesLoading, lastUpdatedAt, configuredPairCount } = useExchange();
  const [filterCurrency, setFilterCurrency] = useState<CurrencyCode | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredPairs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_PAIR_DEFINITIONS.filter((p) => {
      if (filterCurrency !== 'ALL' && p.from !== filterCurrency && p.to !== filterCurrency) {
        return false;
      }
      if (!q) return true;
      return (
        p.labelFa.includes(q) ||
        p.pairId.toLowerCase().includes(q) ||
        CURRENCIES[p.from].nameFa.includes(q) ||
        CURRENCIES[p.to].nameFa.includes(q)
      );
    });
  }, [filterCurrency, searchQuery]);

  const computeSpread = (buyStr: string, sellStr: string): string => {
    try {
      const diff = new Decimal(sellStr).minus(new Decimal(buyStr));
      const absDiff = diff.abs();
      const maxFrac = absDiff.lt(0.01) ? 8 : absDiff.lt(1) ? 6 : 4;
      return formatDecimalWithSeparators(diff, maxFrac);
    } catch {
      return '—';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
            جدول کامل نرخ ارزها
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            تمام ۱۲ مسیر تبدیل دوطرفه · آخرین به‌روزرسانی: {formatPersianDateTime(lastUpdatedAt)} · {configuredPairCount} از ۱۲ مسیر ثبت شده
          </p>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجوی ارز یا مسیر…"
            className="w-full h-10 pr-9 pl-3 rounded-lg border border-slate-300 bg-white text-sm focus:border-emerald-600 outline-none"
          />
        </div>
      </div>

      {/* Currency Filter Segmented Bar */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <button
          type="button"
          onClick={() => setFilterCurrency('ALL')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            filterCurrency === 'ALL'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          همه مسیرها (۱۲)
        </button>
        {CURRENCY_LIST.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setFilterCurrency(code)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filterCurrency === code
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <CurrencyFlag code={code} className="w-4 h-4" />
            <span>{CURRENCIES[code].shortNameFa}</span>
            <span className="font-mono opacity-75">({code})</span>
          </button>
        ))}
      </div>

      {/* Full Rates Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {ratesLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filteredPairs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            هیچ مسیری با جستجوی شما مطابقت ندارد.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3.5 px-5">جفت ارز</th>
                  <th className="py-3.5 px-4">نرخ خرید</th>
                  <th className="py-3.5 px-4">نرخ فروش</th>
                  <th className="py-3.5 px-4">اختلاف خرید/فروش</th>
                  <th className="py-3.5 px-4">آخرین تغییر</th>
                  <th className="py-3.5 px-5 text-left">اقدام</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredPairs.map((pair) => {
                  const doc = rates[pair.pairId];
                  return (
                    <tr key={pair.pairId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center -space-x-2 space-x-reverse">
                            <CurrencyFlag code={pair.from} className="w-6 h-6" />
                            <CurrencyFlag code={pair.to} className="w-6 h-6" />
                          </div>
                          <div>
                            <div className="font-semibold text-[#0B1F3A]">{pair.labelFa}</div>
                            <div dir="ltr" className="text-xs font-mono text-slate-400 text-right">
                              1 {pair.from} → {pair.to}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        {doc ? (
                          <span dir="ltr" className="font-mono font-semibold text-emerald-700 tabular-nums">
                            {formatRateDisplay(doc.buyRate)}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">{NOT_REGISTERED_MESSAGE}</span>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        {doc ? (
                          <span dir="ltr" className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                            {formatRateDisplay(doc.sellRate)}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">{NOT_REGISTERED_MESSAGE}</span>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        {doc ? (
                          <span dir="ltr" className="font-mono text-xs text-slate-600 tabular-nums">
                            {computeSpread(doc.buyRate, doc.sellRate)}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {doc ? formatPersianDateTime(doc.updatedAt) : '—'}
                      </td>

                      <td className="py-4 px-5 text-left">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate('/calculator', { from: pair.from, to: pair.to })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-xs font-semibold text-[#0B1F3A] hover:text-emerald-800 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <span>تبدیل</span>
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
    </div>
  );
}
