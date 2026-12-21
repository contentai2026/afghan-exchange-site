export enum CurrencyCode {
  IRT = 'IRT',
  AFN = 'AFN',
  USD = 'USD',
  EUR = 'EUR',
}

export interface CurrencyInfo {
  code: CurrencyCode;
  nameFa: string;
  shortNameFa: string;
  symbol: string;
  countryFa: string;
  defaultDecimals: number;
  flagColors: [string, string, string];
  suggestedAmounts: number[];
}

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  [CurrencyCode.IRT]: {
    code: CurrencyCode.IRT,
    nameFa: 'تومان ایران',
    shortNameFa: 'تومان',
    symbol: 'تومان',
    countryFa: 'ایران',
    defaultDecimals: 0,
    flagColors: ['#239f40', '#ffffff', '#da0000'],
    suggestedAmounts: [1000000, 5000000, 10000000, 50000000],
  },
  [CurrencyCode.AFN]: {
    code: CurrencyCode.AFN,
    nameFa: 'افغانی افغانستان',
    shortNameFa: 'افغانی',
    symbol: '؋',
    countryFa: 'افغانستان',
    defaultDecimals: 2,
    flagColors: ['#0f172a', '#b91c1c', '#15803d'],
    suggestedAmounts: [1000, 5000, 10000, 50000],
  },
  [CurrencyCode.USD]: {
    code: CurrencyCode.USD,
    nameFa: 'دلار آمریکا',
    shortNameFa: 'دلار',
    symbol: '$',
    countryFa: 'ایالات متحده',
    defaultDecimals: 2,
    flagColors: ['#1e3a8a', '#ffffff', '#b91c1c'],
    suggestedAmounts: [100, 500, 1000, 5000],
  },
  [CurrencyCode.EUR]: {
    code: CurrencyCode.EUR,
    nameFa: 'یورو اروپا',
    shortNameFa: 'یورو',
    symbol: '€',
    countryFa: 'اتحادیه اروپا',
    defaultDecimals: 2,
    flagColors: ['#1d4ed8', '#eab308', '#1d4ed8'],
    suggestedAmounts: [100, 500, 1000, 5000],
  },
};

export const CURRENCY_LIST: CurrencyCode[] = [
  CurrencyCode.IRT,
  CurrencyCode.AFN,
  CurrencyCode.USD,
  CurrencyCode.EUR,
];

export interface PairDefinition {
  pairId: string;
  from: CurrencyCode;
  to: CurrencyCode;
  isPrimary: boolean;
  labelFa: string;
}

/**
 * The 6 primary exchange pairs highlighted in the admin dashboard,
 * plus their 6 reverse pairs to complete all 12 bidirectional conversion routes.
 */
export const ALL_PAIR_DEFINITIONS: PairDefinition[] = [
  // 6 Primary pairs (explicitly required in admin dashboard)
  { pairId: 'IRT_AFN', from: CurrencyCode.IRT, to: CurrencyCode.AFN, isPrimary: true, labelFa: 'تومان به افغانی' },
  { pairId: 'USD_IRT', from: CurrencyCode.USD, to: CurrencyCode.IRT, isPrimary: true, labelFa: 'دلار به تومان' },
  { pairId: 'EUR_IRT', from: CurrencyCode.EUR, to: CurrencyCode.IRT, isPrimary: true, labelFa: 'یورو به تومان' },
  { pairId: 'AFN_USD', from: CurrencyCode.AFN, to: CurrencyCode.USD, isPrimary: true, labelFa: 'افغانی به دلار' },
  { pairId: 'AFN_EUR', from: CurrencyCode.AFN, to: CurrencyCode.EUR, isPrimary: true, labelFa: 'افغانی به یورو' },
  { pairId: 'USD_EUR', from: CurrencyCode.USD, to: CurrencyCode.EUR, isPrimary: true, labelFa: 'دلار به یورو' },

  // 6 Reverse pairs (complete 12 bidirectional conversion routes)
  { pairId: 'AFN_IRT', from: CurrencyCode.AFN, to: CurrencyCode.IRT, isPrimary: false, labelFa: 'افغانی به تومان' },
  { pairId: 'IRT_USD', from: CurrencyCode.IRT, to: CurrencyCode.USD, isPrimary: false, labelFa: 'تومان به دلار' },
  { pairId: 'IRT_EUR', from: CurrencyCode.IRT, to: CurrencyCode.EUR, isPrimary: false, labelFa: 'تومان به یورو' },
  { pairId: 'USD_AFN', from: CurrencyCode.USD, to: CurrencyCode.AFN, isPrimary: false, labelFa: 'دلار به افغانی' },
  { pairId: 'EUR_AFN', from: CurrencyCode.EUR, to: CurrencyCode.AFN, isPrimary: false, labelFa: 'یورو به افغانی' },
  { pairId: 'EUR_USD', from: CurrencyCode.EUR, to: CurrencyCode.USD, isPrimary: false, labelFa: 'یورو به دلار' },
];

export const PAIR_MAP: Record<string, PairDefinition> = Object.fromEntries(
  ALL_PAIR_DEFINITIONS.map((p) => [p.pairId, p])
);

export function makePairId(from: CurrencyCode, to: CurrencyCode): string {
  return `${from}_${to}`;
}

export function getReversePairId(pairId: string): string | null {
  const def = PAIR_MAP[pairId];
  if (!def) return null;
  return makePairId(def.to, def.from);
}

export interface ExchangeRateDoc {
  pairId: string;
  fromCurrency: CurrencyCode;
  toCurrency: CurrencyCode;
  buyRate: string;
  sellRate: string;
  note?: string;
  updatedAt: Date | null;
  updatedByUid: string;
}

export interface RateHistoryDoc {
  id: string;
  pairId: string;
  fromCurrency: CurrencyCode;
  toCurrency: CurrencyCode;
  previousBuyRate: string;
  newBuyRate: string;
  previousSellRate: string;
  newSellRate: string;
  changedAt: Date | null;
  changedByUid: string;
}

export interface SiteSettingsDoc {
  exchangeName: string;
  whatsappNumber: string; // Digits only, with country code, no '+'
  whatsappTemplate: string;
  phoneNumber: string;
  address: string;
  workingHours: string;
  aboutText: string;
  feeEnabled: boolean;
  feePercent: string; // Decimal string 0..100
  updatedAt: Date | null;
  updatedByUid: string;
}

export const DEFAULT_WHATSAPP_MESSAGE =
  'سلام، از سایت صرافی آنلاین افغانستان تماس می‌گیرم. برای تبدیل ارز راهنمایی می‌خواستم.';

export const DEFAULT_SITE_SETTINGS: SiteSettingsDoc = {
  exchangeName: 'صرافی آنلاین افغانستان',
  whatsappNumber: '',
  whatsappTemplate: DEFAULT_WHATSAPP_MESSAGE,
  phoneNumber: '',
  address: 'کابل، افغانستان (از طریق پنل مدیریت قابل ویرایش است)',
  workingHours: 'شنبه تا پنجشنبه، ۸:۳۰ صبح تا ۷:۰۰ شام',
  aboutText:
    'صرافی آنلاین افغانستان با تمرکز بر شفافیت نرخ‌ها، سرعت در پاسخگویی و دقت در محاسبات مالی، نرخ روز ارزهای تومان ایران، افغانی افغانستان، دلار آمریکا و یورو اروپا را به‌صورت مستقیم در اختیار مشتریان گرامی قرار می‌دهد. تمام نرخ‌ها به‌صورت دستی توسط مدیریت ثبت و بلافاصله برای کاربران به‌روزرسانی می‌شوند.',
  feeEnabled: false,
  feePercent: '0',
  updatedAt: null,
  updatedByUid: '',
};

export type RateSide = 'buy' | 'sell';

export type AppRoute =
  | '/'
  | '/calculator'
  | '/rates'
  | '/history'
  | '/about'
  | '/contact'
  | '/admin/login'
  | '/admin';

export const NOT_REGISTERED_MESSAGE = 'نرخ هنوز توسط مدیر ثبت نشده است';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'fotbil256@gmail.com';
