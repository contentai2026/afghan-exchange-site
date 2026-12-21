import Decimal from 'decimal.js';
import { CURRENCIES, CurrencyCode } from '../types/exchange';

// High precision configuration for exact financial arithmetic (no IEEE-754 float errors)
Decimal.set({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP,
});

export const POSITIVE_DECIMAL_REGEX = /^[0-9]+(\.[0-9]{1,10})?$/;
export const FEE_DECIMAL_REGEX = /^[0-9]+(\.[0-9]{1,4})?$/;
export const WHATSAPP_DIGITS_REGEX = /^[0-9]{0,16}$/;

/**
 * Converts Persian/Arabic digits to Western ASCII digits for reliable parsing.
 */
export function normalizeDigitsToEnglish(input: string): string {
  const persian = '۰۱۲۳۴۵۶۷۸۹';
  const arabic = '٠١٢٣٤٥٦٧٨٩';
  return input
    .replace(/[۰-۹]/g, (d) => String(persian.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(arabic.indexOf(d)))
    .replace(/٬/g, '')
    .replace(/٫/g, '.')
    .replace(/,/g, '')
    .trim();
}

/**
 * Validates and cleans a positive decimal rate string (up to 10 fractional digits).
 */
export function validateRateString(raw: string): { valid: boolean; value: string; error?: string } {
  const normalized = normalizeDigitsToEnglish(raw);
  if (!normalized) {
    return { valid: false, value: '', error: 'لطفاً مقدار نرخ را وارد کنید.' };
  }
  if (!POSITIVE_DECIMAL_REGEX.test(normalized)) {
    return { valid: false, value: '', error: 'فرمت عدد نامعتبر است (حداکثر ۱۰ رقم اعشار).' };
  }
  try {
    const d = new Decimal(normalized);
    if (!d.isFinite() || d.lte(0)) {
      return { valid: false, value: '', error: 'نرخ باید عددی بزرگ‌تر از صفر باشد.' };
    }
    // Strip redundant leading/trailing zeros while keeping exact decimal format
    const fixed = formatExactDecimalString(d, 10);
    if (fixed.length > 24 || !POSITIVE_DECIMAL_REGEX.test(fixed)) {
      return { valid: false, value: '', error: 'مقدار نرخ خارج از محدوده مجاز است.' };
    }
    return { valid: true, value: fixed };
  } catch {
    return { valid: false, value: '', error: 'مقدار عددی نامعتبر است.' };
  }
}

export function validateFeePercent(raw: string): { valid: boolean; value: string; error?: string } {
  const normalized = normalizeDigitsToEnglish(raw);
  if (!normalized) {
    return { valid: false, value: '', error: 'درصد کارمزد را وارد کنید.' };
  }
  if (!FEE_DECIMAL_REGEX.test(normalized)) {
    return { valid: false, value: '', error: 'فرمت کارمزد نامعتبر است (حداکثر ۴ رقم اعشار).' };
  }
  try {
    const d = new Decimal(normalized);
    if (!d.isFinite() || d.lt(0) || d.gt(100)) {
      return { valid: false, value: '', error: 'درصد کارمزد باید بین ۰ تا ۱۰۰ باشد.' };
    }
    const fixed = formatExactDecimalString(d, 4);
    return { valid: true, value: fixed };
  } catch {
    return { valid: false, value: '', error: 'مقدار کارمزد نامعتبر است.' };
  }
}

export function sanitizeWhatsappNumber(raw: string): string {
  return normalizeDigitsToEnglish(raw).replace(/[^0-9]/g, '').slice(0, 16);
}

/**
 * Formats a Decimal to a plain decimal string (never scientific notation) with trailing zeros trimmed.
 */
export function formatExactDecimalString(d: Decimal, maxFractionDigits: number): string {
  const fixed = d.toFixed(maxFractionDigits, Decimal.ROUND_HALF_UP);
  if (!fixed.includes('.')) return fixed;
  return fixed.replace(/\.?0+$/, '');
}

/**
 * Computes the exact inverse rate (1 / rate) for the reverse pair without floating-point errors.
 */
export function computeInverseRate(rateStr: string): string | null {
  const parsed = validateRateString(rateStr);
  if (!parsed.valid) return null;
  try {
    const d = new Decimal(parsed.value);
    const inv = new Decimal(1).div(d);
    if (!inv.isFinite() || inv.lte(0)) return null;
    // Use adaptive precision so tiny values like 1 / 90000 stay accurate
    const maxFrac = inv.lt(0.01) ? 8 : inv.lt(1) ? 6 : inv.lt(100) ? 4 : 2;
    let out = formatExactDecimalString(inv, maxFrac);
    if (out === '0' || !POSITIVE_DECIMAL_REGEX.test(out)) {
      out = formatExactDecimalString(inv, 10);
    }
    if (!POSITIVE_DECIMAL_REGEX.test(out) || new Decimal(out).lte(0)) {
      return null;
    }
    return out;
  } catch {
    return null;
  }
}

export interface ConversionResult {
  amount: Decimal;
  rate: Decimal;
  grossOutput: Decimal;
  feePercent: Decimal;
  feeEnabled: boolean;
  feeAmount: Decimal;
  netOutput: Decimal;
  grossFormatted: string;
  feeFormatted: string;
  netFormatted: string;
  rateFormatted: string;
}

/**
 * Exact currency conversion with fee deduction using Decimal.js.
 * Returns null if input amount or rate is invalid.
 */
export function calculateConversion(params: {
  amountRaw: string;
  rateStr: string;
  toCurrency: CurrencyCode;
  feeEnabled: boolean;
  feePercentStr: string;
}): ConversionResult | null {
  const cleanAmount = normalizeDigitsToEnglish(params.amountRaw);
  if (!cleanAmount || !/^[0-9]+(\.[0-9]+)?$/.test(cleanAmount)) {
    return null;
  }
  try {
    const amount = new Decimal(cleanAmount);
    if (!amount.isFinite() || amount.lte(0)) return null;

    const rate = new Decimal(params.rateStr);
    if (!rate.isFinite() || rate.lte(0)) return null;

    const feePercent = params.feeEnabled ? new Decimal(params.feePercentStr || '0') : new Decimal(0);
    const grossOutput = amount.mul(rate);
    const feeAmount = params.feeEnabled ? grossOutput.mul(feePercent).div(100) : new Decimal(0);
    const netOutput = grossOutput.minus(feeAmount);

    const decimals = CURRENCIES[params.toCurrency].defaultDecimals;
    const outputDecimals = netOutput.gt(0) && netOutput.lt(1) ? Math.max(decimals, 4) : decimals;

    return {
      amount,
      rate,
      grossOutput,
      feePercent,
      feeEnabled: params.feeEnabled,
      feeAmount,
      netOutput,
      grossFormatted: formatDecimalWithSeparators(grossOutput, outputDecimals),
      feeFormatted: formatDecimalWithSeparators(feeAmount, outputDecimals),
      netFormatted: formatDecimalWithSeparators(netOutput, outputDecimals),
      rateFormatted: formatRateDisplay(params.rateStr),
    };
  } catch {
    return null;
  }
}

/**
 * Adds thousands comma separators cleanly to a plain decimal string.
 */
export function formatDecimalWithSeparators(value: Decimal | string | number, maxDecimals = 4): string {
  try {
    const d = value instanceof Decimal ? value : new Decimal(value);
    if (!d.isFinite()) return '0';
    const fixed = formatExactDecimalString(d, maxDecimals);
    const [intPart, fracPart] = fixed.split('.');
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return fracPart ? `${grouped}.${fracPart}` : grouped;
  } catch {
    return String(value);
  }
}

/**
 * Formats an exchange rate string cleanly preserving meaningful decimals for both tiny and large values.
 */
export function formatRateDisplay(rateStr: string): string {
  if (!rateStr) return '—';
  try {
    const d = new Decimal(rateStr);
    if (!d.isFinite() || d.lte(0)) return '—';
    const maxDecimals = d.lt(0.01) ? 8 : d.lt(1) ? 6 : d.lt(100) ? 4 : 2;
    return formatDecimalWithSeparators(d, maxDecimals);
  } catch {
    return rateStr;
  }
}

/**
 * Calculates percentage change between previous and new rate strings.
 */
export function computePercentChange(previousStr: string, newStr: string): string | null {
  if (!previousStr || !newStr) return null;
  try {
    const prev = new Decimal(previousStr);
    const curr = new Decimal(newStr);
    if (prev.lte(0) || curr.lte(0)) return null;
    const diff = curr.minus(prev).div(prev).mul(100);
    return formatExactDecimalString(diff, 2);
  } catch {
    return null;
  }
}

/**
 * Formats a Date in Persian/Dari friendly display using Intl.
 */
export function formatPersianDateTime(date: Date | null): string {
  if (!date) return 'هنوز ثبت نشده است';
  try {
    return new Intl.DateTimeFormat('fa-AF', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleString('fa-IR');
  }
}

export function formatShortPersianDate(date: Date | null): string {
  if (!date) return '—';
  try {
    return new Intl.DateTimeFormat('fa-AF', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleDateString('fa-IR');
  }
}

/**
 * Builds standard wa.me URL without '+' in phone number and with URL-encoded preset message.
 */
export function buildWhatsAppUrl(rawNumber: string, message: string): string | null {
  const digits = sanitizeWhatsappNumber(rawNumber);
  if (!digits || digits.length < 7) return null;
  const encodedText = encodeURIComponent(message.trim());
  return encodedText ? `https://wa.me/${digits}?text=${encodedText}` : `https://wa.me/${digits}`;
}

export function buildPhoneHref(rawPhone: string): string | null {
  const normalized = normalizeDigitsToEnglish(rawPhone);
  const hasLeadingPlus = normalized.trimStart().startsWith('+');
  const digits = normalized.replace(/\D/g, '');
  if (!digits || digits.length < 5) return null;
  return `tel:${hasLeadingPlus ? '+' : ''}${digits}`;
}
