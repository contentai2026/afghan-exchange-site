import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  History,
  LogOut,
  MessageCircle,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { CurrencyFlag } from '../components/BrandMark';
import { useExchange } from '../context/ExchangeContext';
import {
  buildWhatsAppUrl,
  computeInverseRate,
  formatPersianDateTime,
  formatRateDisplay,
  sanitizeWhatsappNumber,
  validateFeePercent,
  validateRateString,
} from '../lib/currencyMath';
import {
  fetchRateHistory,
  saveExchangeRatesBatch,
  saveSiteSettings,
  type RateUpdateInput,
} from '../lib/exchangeService';
import {
  ALL_PAIR_DEFINITIONS,
  getReversePairId,
  PAIR_MAP,
  type AppRoute,
  type RateHistoryDoc,
} from '../types/exchange';

type AdminTab = 'rates' | 'settings' | 'history' | 'checks';

interface RateDraft {
  buyRate: string;
  sellRate: string;
  note: string;
}

interface AdminDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function AdminDashboardPage({ onNavigate }: AdminDashboardPageProps) {
  const {
    user,
    authReady,
    isAdmin,
    adminChecking,
    rates,
    ratesLoading,
    settings,
    lastUpdatedAt,
    configuredPairCount,
    connectionOk,
    recheckConnection,
    logout,
  } = useExchange();

  const [activeTab, setActiveTab] = useState<AdminTab>('rates');
  const [showAllPairs, setShowAllPairs] = useState(false);

  // Draft state for all 12 pairs (track dirty pairs so live updates never clobber user typing)
  const [rateDrafts, setRateDrafts] = useState<Record<string, RateDraft>>({});
  const dirtyPairsRef = useRef<Set<string>>(new Set());
  const [savingRates, setSavingRates] = useState(false);
  const [savingPairId, setSavingPairId] = useState<string | null>(null);
  const [rateFeedback, setRateFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Draft state for settings
  const [settingsDraft, setSettingsDraft] = useState({
    exchangeName: settings.exchangeName,
    whatsappNumber: settings.whatsappNumber,
    whatsappTemplate: settings.whatsappTemplate,
    phoneNumber: settings.phoneNumber,
    address: settings.address,
    workingHours: settings.workingHours,
    aboutText: settings.aboutText,
    feeEnabled: settings.feeEnabled,
    feePercent: settings.feePercent,
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // History inside admin tab
  const [historyRows, setHistoryRows] = useState<RateHistoryDoc[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Redirect unauthenticated users to login
  useEffect(() => {
    if (authReady && !adminChecking && (!user || !isAdmin)) {
      onNavigate('/admin/login');
    }
  }, [authReady, adminChecking, user, isAdmin, onNavigate]);

  // Hydrate rate drafts from live Firestore rates without clobbering actively edited pairs
  useEffect(() => {
    if (ratesLoading) return;
    setRateDrafts((prev) => {
      const next: Record<string, RateDraft> = { ...prev };
      for (const pair of ALL_PAIR_DEFINITIONS) {
        if (dirtyPairsRef.current.has(pair.pairId)) continue;
        const doc = rates[pair.pairId];
        next[pair.pairId] = {
          buyRate: doc?.buyRate ?? '',
          sellRate: doc?.sellRate ?? '',
          note: doc?.note ?? '',
        };
      }
      return next;
    });
  }, [rates, ratesLoading]);

  // Sync settings draft when settings first load
  useEffect(() => {
    setSettingsDraft({
      exchangeName: settings.exchangeName,
      whatsappNumber: settings.whatsappNumber,
      whatsappTemplate: settings.whatsappTemplate,
      phoneNumber: settings.phoneNumber,
      address: settings.address,
      workingHours: settings.workingHours,
      aboutText: settings.aboutText,
      feeEnabled: settings.feeEnabled,
      feePercent: settings.feePercent,
    });
  }, [
    settings.exchangeName,
    settings.whatsappNumber,
    settings.whatsappTemplate,
    settings.phoneNumber,
    settings.address,
    settings.workingHours,
    settings.aboutText,
    settings.feeEnabled,
    settings.feePercent,
  ]);

  const loadAdminHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const rows = await fetchRateHistory({ maxItems: 100 });
      setHistoryRows(rows);
    } catch (err) {
      console.error(err);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'history' && isAdmin) {
      void loadAdminHistory();
    }
  }, [activeTab, isAdmin, loadAdminHistory]);

  const visiblePairs = useMemo(
    () => (showAllPairs ? ALL_PAIR_DEFINITIONS : ALL_PAIR_DEFINITIONS.filter((p) => p.isPrimary)),
    [showAllPairs]
  );

  const updateDraftField = (pairId: string, field: keyof RateDraft, value: string) => {
    dirtyPairsRef.current.add(pairId);
    setRateDrafts((prev) => ({
      ...prev,
      [pairId]: {
        buyRate: prev[pairId]?.buyRate ?? '',
        sellRate: prev[pairId]?.sellRate ?? '',
        note: prev[pairId]?.note ?? '',
        [field]: value,
      },
    }));
  };

  const handleAutoInverse = (pairId: string) => {
    const revId = getReversePairId(pairId);
    const current = rateDrafts[pairId];
    if (!revId || !current) return;

    const invBuyFromSell = computeInverseRate(current.sellRate || current.buyRate);
    const invSellFromBuy = computeInverseRate(current.buyRate || current.sellRate);

    if (!invBuyFromSell || !invSellFromBuy) {
      setRateFeedback({
        type: 'error',
        text: `ابتدا نرخ خرید و فروش معتبر برای ${PAIR_MAP[pairId]?.labelFa ?? pairId} وارد کنید.`,
      });
      return;
    }

    dirtyPairsRef.current.add(revId);
    setRateDrafts((prev) => ({
      ...prev,
      [revId]: {
        buyRate: invBuyFromSell,
        sellRate: invSellFromBuy,
        note: prev[revId]?.note ?? `محاسبه‌شده معکوس از ${PAIR_MAP[pairId]?.labelFa ?? pairId}`,
      },
    }));
    setShowAllPairs(true);
    setRateFeedback({
      type: 'success',
      text: `نرخ معکوس ${PAIR_MAP[revId]?.labelFa ?? revId} محاسبه شد. برای اعمال نهایی روی دکمه ذخیره کلیک کنید.`,
    });
  };

  const handleSaveSinglePair = async (pairId: string) => {
    const draft = rateDrafts[pairId];
    if (!draft) return;
    setRateFeedback(null);
    setSavingPairId(pairId);
    try {
      await saveExchangeRatesBatch(
        [
          {
            pairId,
            buyRate: draft.buyRate,
            sellRate: draft.sellRate,
            note: draft.note,
          },
        ],
        rates
      );
      dirtyPairsRef.current.delete(pairId);
      setRateFeedback({
        type: 'success',
        text: `نرخ ${PAIR_MAP[pairId]?.labelFa ?? pairId} با موفقیت ذخیره و در تاریخچه ثبت شد.`,
      });
    } catch (err) {
      setRateFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'خطا در ذخیره نرخ.',
      });
    } finally {
      setSavingPairId(null);
    }
  };

  const handleSaveAllChanged = async () => {
    setRateFeedback(null);
    const updates: RateUpdateInput[] = [];
    for (const pair of ALL_PAIR_DEFINITIONS) {
      const draft = rateDrafts[pair.pairId];
      if (!draft) continue;
      const buyVal = draft.buyRate.trim();
      const sellVal = draft.sellRate.trim();
      if (!buyVal && !sellVal) continue;

      const existing = rates[pair.pairId];
      const changed =
        !existing ||
        existing.buyRate !== buyVal ||
        existing.sellRate !== sellVal ||
        (existing.note ?? '') !== draft.note.trim();

      if (changed) {
        updates.push({
          pairId: pair.pairId,
          buyRate: buyVal,
          sellRate: sellVal,
          note: draft.note,
        });
      }
    }

    if (updates.length === 0) {
      setRateFeedback({
        type: 'error',
        text: 'هیچ تغییر جدیدی برای ذخیره وجود ندارد.',
      });
      return;
    }

    setSavingRates(true);
    try {
      const count = await saveExchangeRatesBatch(updates, rates);
      for (const u of updates) {
        dirtyPairsRef.current.delete(u.pairId);
      }
      setRateFeedback({
        type: 'success',
        text: `${count} مسیر تبدیل با موفقیت به‌روزرسانی و در صفحه اصلی منتشر شد.`,
      });
    } catch (err) {
      setRateFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'خطا در ذخیره گروهی نرخ‌ها.',
      });
    } finally {
      setSavingRates(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsFeedback(null);

    const feeCheck = validateFeePercent(settingsDraft.feePercent);
    if (!feeCheck.valid) {
      setSettingsFeedback({ type: 'error', text: feeCheck.error ?? 'درصد کارمزد نامعتبر است.' });
      return;
    }

    setSavingSettings(true);
    try {
      await saveSiteSettings({
        ...settingsDraft,
        whatsappNumber: sanitizeWhatsappNumber(settingsDraft.whatsappNumber),
        feePercent: feeCheck.value,
      });
      setSettingsFeedback({
        type: 'success',
        text: 'تنظیمات صرافی، کارمزد و اطلاعات واتساپ با موفقیت ذخیره شد و بلافاصله در سایت اعمال گردید.',
      });
    } catch (err) {
      setSettingsFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'خطا در ذخیره تنظیمات.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const previewWhatsappUrl = buildWhatsAppUrl(
    settingsDraft.whatsappNumber,
    settingsDraft.whatsappTemplate
  );

  if (!authReady || adminChecking) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-slate-600">
        در حال بررسی احراز هویت مدیر…
      </div>
    );
  }

  if (!user || !isAdmin) {
    return null;
  }

  const tabs: { id: AdminTab; label: string; icon: typeof SlidersHorizontal }[] = [
    { id: 'rates', label: 'مدیریت نرخ‌ها', icon: SlidersHorizontal },
    { id: 'settings', label: 'تنظیمات و کارمزد', icon: Settings },
    { id: 'history', label: 'تاریخچه تغییرات', icon: History },
    { id: 'checks', label: 'بررسی و آزمایش', icon: ClipboardCheck },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 animate-fade-up">
      {/* Admin Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#0B1F3A] text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B1F3A]">
              داشبورد مدیریت {settings.exchangeName}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              <span dir="ltr" className="font-mono">{user.email}</span>
              {' · '}
              آخرین به‌روزرسانی: {formatPersianDateTime(lastUpdatedAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>مشاهده سایت</span>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-200/80 hover:bg-red-50 hover:text-red-700 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Rates Management */}
      {activeTab === 'rates' && (
        <div className="space-y-5">
          {rateFeedback && (
            <div
              className={`rounded-lg p-3.5 border flex items-start gap-2.5 text-sm ${
                rateFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {rateFeedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              )}
              <span>{rateFeedback.text}</span>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAllPairs(false)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    !showAllPairs ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  ۶ مسیر اصلی
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllPairs(true)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    showAllPairs ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  همه ۱۲ مسیر تبدیل
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleSaveAllChanged()}
                disabled={savingRates}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{savingRates ? 'در حال ذخیره…' : 'ذخیره همه تغییرات'}</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {visiblePairs.map((pair) => {
                const draft = rateDrafts[pair.pairId] ?? { buyRate: '', sellRate: '', note: '' };
                const live = rates[pair.pairId];
                const isSaving = savingPairId === pair.pairId;
                const revId = getReversePairId(pair.pairId);
                const buyValidation = draft.buyRate ? validateRateString(draft.buyRate) : { valid: true };
                const sellValidation = draft.sellRate ? validateRateString(draft.sellRate) : { valid: true };

                return (
                  <div key={pair.pairId} className="p-4 sm:p-5 hover:bg-slate-50/60 transition-colors">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                      {/* Pair label */}
                      <div className="lg:col-span-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex items-center -space-x-2 space-x-reverse">
                            <CurrencyFlag code={pair.from} className="w-6 h-6" />
                            <CurrencyFlag code={pair.to} className="w-6 h-6" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-[#0B1F3A]">{pair.labelFa}</div>
                            <div dir="ltr" className="text-xs font-mono text-slate-400 text-right">
                              1 {pair.from} → {pair.to}
                            </div>
                          </div>
                        </div>
                        <div className="mt-1.5 text-[11px] text-slate-500">
                          {live
                            ? `ثبت‌شده: خرید ${formatRateDisplay(live.buyRate)} / فروش ${formatRateDisplay(live.sellRate)}`
                            : 'هنوز ثبت نشده است'}
                        </div>
                      </div>

                      {/* Buy Rate */}
                      <div className="lg:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          نرخ خرید ({pair.to})
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          dir="ltr"
                          value={draft.buyRate}
                          onChange={(e) => updateDraftField(pair.pairId, 'buyRate', e.target.value)}
                          placeholder="مثال: 70.5"
                          className={`w-full h-10 px-3 rounded-lg border text-sm font-mono tabular-nums outline-none transition-colors ${
                            buyValidation.valid
                              ? 'border-slate-300 focus:border-emerald-600 bg-white'
                              : 'border-red-400 bg-red-50'
                          }`}
                        />
                      </div>

                      {/* Sell Rate */}
                      <div className="lg:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          نرخ فروش ({pair.to})
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          dir="ltr"
                          value={draft.sellRate}
                          onChange={(e) => updateDraftField(pair.pairId, 'sellRate', e.target.value)}
                          placeholder="مثال: 71.2"
                          className={`w-full h-10 px-3 rounded-lg border text-sm font-mono tabular-nums outline-none transition-colors ${
                            sellValidation.valid
                              ? 'border-slate-300 focus:border-emerald-600 bg-white'
                              : 'border-red-400 bg-red-50'
                          }`}
                        />
                      </div>

                      {/* Note */}
                      <div className="lg:col-span-2">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          یادداشت (اختیاری)
                        </label>
                        <input
                          type="text"
                          value={draft.note}
                          maxLength={200}
                          onChange={(e) => updateDraftField(pair.pairId, 'note', e.target.value)}
                          placeholder="توضیح کوتاه…"
                          className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-emerald-600 bg-white text-xs outline-none"
                        />
                      </div>

                      {/* Actions */}
                      <div className="lg:col-span-3 flex flex-wrap items-center justify-end gap-2">
                        {revId && (
                          <button
                            type="button"
                            onClick={() => handleAutoInverse(pair.pairId)}
                            title={`محاسبه معکوس برای ${PAIR_MAP[revId]?.labelFa ?? revId}`}
                            className="h-10 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            محاسبه معکوس
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleSaveSinglePair(pair.pairId)}
                          disabled={isSaving || savingRates || !draft.buyRate || !draft.sellRate}
                          className="h-10 px-4 rounded-lg bg-[#0B1F3A] hover:bg-[#112B4E] text-white text-xs font-semibold transition-colors disabled:opacity-45 whitespace-nowrap cursor-pointer"
                        >
                          {isSaving ? 'ذخیره…' : 'ذخیره'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            راهنما: هرگاه نرخ خرید و فروش یک مسیر اصلی (مثلاً دلار به افغانی) را ثبت کنید، با دکمه «محاسبه معکوس» می‌توانید نرخ دقیق مسیر برعکس (افغانی به دلار) را بدون خطای گرد کردن تولید و ذخیره کنید.
          </p>
        </div>
      )}

      {/* TAB 2: Settings, Fees & WhatsApp */}
      {activeTab === 'settings' && (
        <form onSubmit={(e) => void handleSaveSettings(e)} className="space-y-6">
          {settingsFeedback && (
            <div
              className={`rounded-lg p-3.5 border flex items-start gap-2.5 text-sm ${
                settingsFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {settingsFeedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              )}
              <span>{settingsFeedback.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* General & Fee settings */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
              <h2 className="text-base font-bold text-[#0B1F3A] border-b border-slate-100 pb-3">
                نام صرافی و تنظیمات کارمزد
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  نام صرافی
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={settingsDraft.exchangeName}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, exchangeName: e.target.value }))
                  }
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:border-emerald-600 outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <div className="text-sm font-semibold text-[#0B1F3A]">اعمال کارمزد تبدیل</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    در صورت فعال بودن، درصد کارمزد به‌صورت خودکار در ماشین‌حساب کسر می‌شود.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settingsDraft.feeEnabled}
                  onClick={() =>
                    setSettingsDraft((s) => ({ ...s, feeEnabled: !s.feeEnabled }))
                  }
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                    settingsDraft.feeEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-transform ${
                      settingsDraft.feeEnabled ? 'left-1' : 'right-1'
                    }`}
                  />
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  درصد کارمزد (۰ تا ۱۰۰)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  value={settingsDraft.feePercent}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, feePercent: e.target.value }))
                  }
                  placeholder="مثال: 0.5"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 font-mono text-sm focus:border-emerald-600 outline-none tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  متن صفحه درباره ما
                </label>
                <textarea
                  rows={4}
                  maxLength={2000}
                  value={settingsDraft.aboutText}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, aboutText: e.target.value }))
                  }
                  className="w-full p-3.5 rounded-lg border border-slate-300 text-sm leading-relaxed focus:border-emerald-600 outline-none"
                />
              </div>
            </div>

            {/* Contact & WhatsApp settings */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
              <h2 className="text-base font-bold text-[#0B1F3A] border-b border-slate-100 pb-3">
                اطلاعات تماس و اتصال واتساپ
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  شماره واتساپ (با کد کشور و بدون علامت +)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={16}
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      whatsappNumber: sanitizeWhatsappNumber(e.target.value),
                    }))
                  }
                  placeholder="مثال: 93700123456 یا 989121234567"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 font-mono text-sm focus:border-emerald-600 outline-none tabular-nums"
                />
                {previewWhatsappUrl && (
                  <a
                    href={previewWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span dir="ltr">wa.me/{settingsDraft.whatsappNumber}</span>
                    <span>— آزمایش لینک واتساپ</span>
                  </a>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  پیام آماده مشتری در واتساپ
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={settingsDraft.whatsappTemplate}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, whatsappTemplate: e.target.value }))
                  }
                  className="w-full p-3 rounded-lg border border-slate-300 text-sm focus:border-emerald-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  شماره تلفن تماس مستقیم
                </label>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={30}
                  value={settingsDraft.phoneNumber}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, phoneNumber: e.target.value }))
                  }
                  placeholder="مثال: +93 700 123 456"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 font-mono text-sm focus:border-emerald-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  آدرس صرافی
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={settingsDraft.address}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, address: e.target.value }))
                  }
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:border-emerald-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ساعات کاری
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={settingsDraft.workingHours}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, workingHours: e.target.value }))
                  }
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm focus:border-emerald-600 outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'در حال ذخیره تنظیمات…' : 'ذخیره تنظیمات سایت'}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: History Audit Log */}
      {activeTab === 'history' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <h2 className="text-sm font-bold text-[#0B1F3A]">تاریخچه کامل تغییرات ثبت‌شده</h2>
            <button
              type="button"
              onClick={() => void loadAdminHistory()}
              disabled={historyLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${historyLoading ? 'animate-spin' : ''}`} />
              <span>تازه‌سازی</span>
            </button>
          </div>

          {historyLoading ? (
            <div className="p-6 space-y-2.5">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-10 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : historyRows.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              هنوز هیچ تغییری در تاریخچه ثبت نشده است.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse min-w-[680px] text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-5">جفت ارز</th>
                    <th className="py-3 px-4">خرید قبلی → جدید</th>
                    <th className="py-3 px-4">فروش قبلی → جدید</th>
                    <th className="py-3 px-5">تاریخ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historyRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="py-3 px-5 font-semibold text-[#0B1F3A]">
                        {PAIR_MAP[row.pairId]?.labelFa ?? row.pairId}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums" dir="ltr">
                        {row.previousBuyRate ? formatRateDisplay(row.previousBuyRate) : '—'} →{' '}
                        <span className="font-semibold text-emerald-700">
                          {formatRateDisplay(row.newBuyRate)}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums" dir="ltr">
                        {row.previousSellRate ? formatRateDisplay(row.previousSellRate) : '—'} →{' '}
                        <span className="font-semibold text-[#0B1F3A]">
                          {formatRateDisplay(row.newSellRate)}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-500">
                        {formatPersianDateTime(row.changedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Operational Readiness Checklist */}
      {activeTab === 'checks' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0B1F3A]">بررسی وضعیت آماده به انتشار</h2>
              <p className="text-xs text-slate-500 mt-1">
                مرور سریع مسیرهای تبدیل، اتصال Firebase، کارمزد و لینک واتساپ
              </p>
            </div>
            <button
              type="button"
              onClick={() => void recheckConnection()}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              آزمایش مجدد اتصال
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-3.5 flex items-center justify-between gap-3">
              <span>اتصال به Cloud Firestore</span>
              <span className={`font-semibold text-xs ${connectionOk ? 'text-emerald-700' : 'text-amber-700'}`}>
                {connectionOk === null ? 'در حال بررسی…' : connectionOk ? 'متصل و فعال' : 'نیاز به بررسی اتصال'}
              </span>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-3">
              <span>احراز هویت مدیر (ایمیل تأییدشده)</span>
              <span className="font-semibold text-xs text-emerald-700">
                تأییدشده ({user.emailVerified ? 'بله' : 'خیر'})
              </span>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-3">
              <span>تعداد مسیرهای تبدیل ثبت‌شده از ۱۲ مسیر</span>
              <span className={`font-semibold text-xs tabular-nums ${configuredPairCount === 12 ? 'text-emerald-700' : 'text-amber-700'}`}>
                {configuredPairCount} / 12
              </span>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-3">
              <span>تنظیم شماره واتساپ استاندارد (بدون +)</span>
              <span className={`font-semibold text-xs ${previewWhatsappUrl ? 'text-emerald-700' : 'text-amber-700'}`}>
                {previewWhatsappUrl ? `فعال (+${settings.whatsappNumber})` : 'هنوز تنظیم نشده است'}
              </span>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-3">
              <span>تنظیمات کارمزد</span>
              <span className="font-semibold text-xs text-slate-700">
                {settings.feeEnabled ? `فعال (${settings.feePercent}%)` : 'غیرفعال (۰٪)'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
