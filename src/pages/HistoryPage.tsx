import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CurrencyFlag } from '../components/BrandMark';
import { fetchRateHistory } from '../lib/exchangeService';
import {
  computePercentChange,
  formatPersianDateTime,
  formatRateDisplay,
  formatShortPersianDate,
} from '../lib/currencyMath';
import {
  ALL_PAIR_DEFINITIONS,
  CURRENCIES,
  CURRENCY_LIST,
  NOT_REGISTERED_MESSAGE,
  PAIR_MAP,
  type CurrencyCode,
  type RateHistoryDoc,
} from '../types/exchange';

export function HistoryPage() {
  const [history, setHistory] = useState<RateHistoryDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currencyFilter, setCurrencyFilter] = useState<CurrencyCode | 'ALL'>('ALL');
  const [selectedPairId, setSelectedPairId] = useState<string>('USD_IRT');

  const loadHistory = useCallback(async (autoSelect = false) => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchRateHistory({ maxItems: 200 });
      setHistory(rows);
      if (autoSelect && rows.length > 0) {
        setSelectedPairId((current) =>
          rows.some((r) => r.pairId === current) ? current : rows[0].pairId
        );
      }
    } catch (err) {
      console.error(err);
      setError('بارگذاری تاریخچه نرخ‌ها با خطا مواجه شد.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory(true);
  }, [loadHistory]);

  const filteredHistory = useMemo(() => {
    if (currencyFilter === 'ALL') return history;
    return history.filter(
      (item) => item.fromCurrency === currencyFilter || item.toCurrency === currencyFilter
    );
  }, [history, currencyFilter]);

  const chartData = useMemo(() => {
    const pairRows = history
      .filter((r) => r.pairId === selectedPairId)
      .slice()
      .reverse(); // chronological left-to-right for chart
    return pairRows.map((r, idx) => ({
      index: idx + 1,
      timeLabel: formatShortPersianDate(r.changedAt),
      fullTime: formatPersianDateTime(r.changedAt),
      buy: Number(r.newBuyRate),
      sell: Number(r.newSellRate),
      buyFormatted: formatRateDisplay(r.newBuyRate),
      sellFormatted: formatRateDisplay(r.newSellRate),
    }));
  }, [history, selectedPairId]);

  const renderDelta = (prev: string, curr: string) => {
    const pct = computePercentChange(prev, curr);
    if (pct === null) {
      return <span className="text-xs text-slate-500">ثبت اولیه</span>;
    }
    const n = Number(pct);
    if (n > 0) {
      return (
        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700 tabular-nums" dir="ltr">
          <ArrowUpRight className="w-3.5 h-3.5" />
          +{pct}%
        </span>
      );
    }
    if (n < 0) {
      return (
        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-red-700 tabular-nums" dir="ltr">
          <ArrowDownRight className="w-3.5 h-3.5" />
          {pct}%
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-0.5 text-xs text-slate-500 tabular-nums">
        <Minus className="w-3 h-3" />
        ۰٪
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
            تاریخچه تغییرات نرخ ارز
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            روند تغییرات نرخ خرید و فروش ثبت‌شده توسط مدیریت به همراه مقایسه نرخ قبلی و جدید
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadHistory()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>به‌روزرسانی لیست</span>
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Chart Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-[#0B1F3A] flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0B1F3A]">
                نمودار روند نرخ {PAIR_MAP[selectedPairId]?.labelFa ?? selectedPairId}
              </h2>
              <p className="text-xs text-slate-500">مقایسه نرخ خرید و فروش در طول زمان</p>
            </div>
          </div>

          <div className="sm:w-64">
            <select
              aria-label="انتخاب مسیر برای نمودار"
              value={selectedPairId}
              onChange={(e) => setSelectedPairId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-slate-50 text-sm font-medium text-slate-900 focus:bg-white focus:border-emerald-600 outline-none cursor-pointer"
            >
              {ALL_PAIR_DEFINITIONS.map((p) => (
                <option key={p.pairId} value={p.pairId}>
                  {p.labelFa} ({p.from} → {p.to})
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="h-72 rounded-lg bg-slate-100 animate-pulse" />
        ) : chartData.length === 0 ? (
          <div className="h-64 rounded-lg bg-slate-50 border border-dashed border-slate-300 flex flex-col items-center justify-center p-6 text-center">
            <TrendingUp className="w-8 h-8 text-slate-400 mb-2" />
            <p className="text-sm font-semibold text-slate-700">
              {history.length === 0
                ? NOT_REGISTERED_MESSAGE
                : `هنوز تاریخچه‌ای برای مسیر ${PAIR_MAP[selectedPairId]?.labelFa ?? selectedPairId} ثبت نشده است.`}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              پس از ثبت یا تغییر نرخ توسط مدیر، نمودار تغییرات به‌صورت خودکار اینجا ترسیم می‌شود.
            </p>
          </div>
        ) : (
          <div className="h-72 sm:h-80 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  stroke="#CBD5E1"
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  stroke="#CBD5E1"
                  width={72}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    backgroundColor: '#FFFFFF',
                    fontFamily: 'Vazirmatn, sans-serif',
                    direction: 'rtl',
                    textAlign: 'right',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatRateDisplay(String(value)),
                    name === 'buy' ? 'نرخ خرید' : 'نرخ فروش',
                  ]}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.fullTime ?? ''
                  }
                />
                <Legend
                  formatter={(value) => (value === 'buy' ? 'نرخ خرید' : 'نرخ فروش')}
                />
                <Line
                  type="monotone"
                  dataKey="buy"
                  name="buy"
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#059669' }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="sell"
                  name="sell"
                  stroke="#0B1F3A"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0B1F3A' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Currency Filter for Audit Table */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <button
          type="button"
          onClick={() => setCurrencyFilter('ALL')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            currencyFilter === 'ALL'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          همه ارزها
        </button>
        {CURRENCY_LIST.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setCurrencyFilter(code)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              currencyFilter === code
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <CurrencyFlag code={code} className="w-4 h-4" />
            <span>{CURRENCIES[code].shortNameFa}</span>
          </button>
        ))}
      </div>

      {/* History Log Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            هنوز هیچ تاریخچه تغییری برای نمایش ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3.5 px-5">جفت ارز</th>
                  <th className="py-3.5 px-4">خرید قبلی → جدید</th>
                  <th className="py-3.5 px-4">فروش قبلی → جدید</th>
                  <th className="py-3.5 px-4">درصد تغییر خرید</th>
                  <th className="py-3.5 px-5">تاریخ تغییر</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredHistory.map((item) => {
                  const def = PAIR_MAP[item.pairId];
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedPairId(item.pairId)}
                      className={`hover:bg-slate-50/90 transition-colors cursor-pointer ${
                        selectedPairId === item.pairId ? 'bg-emerald-50/35' : ''
                      }`}
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex items-center -space-x-2 space-x-reverse">
                            <CurrencyFlag code={item.fromCurrency} className="w-5 h-5" />
                            <CurrencyFlag code={item.toCurrency} className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-semibold text-[#0B1F3A]">
                              {def?.labelFa ?? item.pairId}
                            </div>
                            <div dir="ltr" className="text-[11px] font-mono text-slate-400 text-right">
                              {item.fromCurrency} → {item.toCurrency}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs" dir="ltr">
                        <span className="text-slate-400">
                          {item.previousBuyRate ? formatRateDisplay(item.previousBuyRate) : '—'}
                        </span>
                        <span className="mx-1.5 text-slate-400">→</span>
                        <span className="font-semibold text-emerald-700">
                          {formatRateDisplay(item.newBuyRate)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs" dir="ltr">
                        <span className="text-slate-400">
                          {item.previousSellRate ? formatRateDisplay(item.previousSellRate) : '—'}
                        </span>
                        <span className="mx-1.5 text-slate-400">→</span>
                        <span className="font-semibold text-[#0B1F3A]">
                          {formatRateDisplay(item.newSellRate)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {renderDelta(item.previousBuyRate, item.newBuyRate)}
                      </td>

                      <td className="py-3.5 px-5 text-xs text-slate-600 whitespace-nowrap">
                        {formatPersianDateTime(item.changedAt)}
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
