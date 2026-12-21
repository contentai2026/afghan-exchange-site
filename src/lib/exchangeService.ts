import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  CURRENCY_LIST,
  CurrencyCode,
  DEFAULT_SITE_SETTINGS,
  PAIR_MAP,
  type ExchangeRateDoc,
  type RateHistoryDoc,
  type SiteSettingsDoc,
} from '../types/exchange';
import {
  sanitizeWhatsappNumber,
  validateFeePercent,
  validateRateString,
} from './currencyMath';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const RATES_COLLECTION = 'exchange_rates';
const HISTORY_COLLECTION = 'rate_history';
const SETTINGS_COLLECTION = 'site_settings';
const SETTINGS_DOC_ID = 'general';
const ADMINS_COLLECTION = 'admins';

function toDateOrNull(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  return null;
}

function mapRateDoc(id: string, data: Record<string, unknown>): ExchangeRateDoc | null {
  const from = data.fromCurrency as CurrencyCode;
  const to = data.toCurrency as CurrencyCode;
  if (!CURRENCY_LIST.includes(from) || !CURRENCY_LIST.includes(to)) return null;
  if (typeof data.buyRate !== 'string' || typeof data.sellRate !== 'string') return null;
  return {
    pairId: typeof data.pairId === 'string' ? data.pairId : id,
    fromCurrency: from,
    toCurrency: to,
    buyRate: data.buyRate,
    sellRate: data.sellRate,
    note: typeof data.note === 'string' ? data.note : '',
    updatedAt: toDateOrNull(data.updatedAt),
    updatedByUid: typeof data.updatedByUid === 'string' ? data.updatedByUid : '',
  };
}

function mapHistoryDoc(id: string, data: Record<string, unknown>): RateHistoryDoc | null {
  const from = data.fromCurrency as CurrencyCode;
  const to = data.toCurrency as CurrencyCode;
  if (!CURRENCY_LIST.includes(from) || !CURRENCY_LIST.includes(to)) return null;
  return {
    id,
    pairId: typeof data.pairId === 'string' ? data.pairId : `${from}_${to}`,
    fromCurrency: from,
    toCurrency: to,
    previousBuyRate: typeof data.previousBuyRate === 'string' ? data.previousBuyRate : '',
    newBuyRate: typeof data.newBuyRate === 'string' ? data.newBuyRate : '',
    previousSellRate: typeof data.previousSellRate === 'string' ? data.previousSellRate : '',
    newSellRate: typeof data.newSellRate === 'string' ? data.newSellRate : '',
    changedAt: toDateOrNull(data.changedAt),
    changedByUid: typeof data.changedByUid === 'string' ? data.changedByUid : '',
  };
}

function mapSettingsDoc(data: Record<string, unknown> | undefined): SiteSettingsDoc {
  if (!data) return { ...DEFAULT_SITE_SETTINGS };
  return {
    exchangeName:
      typeof data.exchangeName === 'string' && data.exchangeName.trim().length >= 2
        ? data.exchangeName.trim()
        : DEFAULT_SITE_SETTINGS.exchangeName,
    whatsappNumber: typeof data.whatsappNumber === 'string' ? sanitizeWhatsappNumber(data.whatsappNumber) : '',
    whatsappTemplate:
      typeof data.whatsappTemplate === 'string' && data.whatsappTemplate.trim().length > 0
        ? data.whatsappTemplate
        : DEFAULT_SITE_SETTINGS.whatsappTemplate,
    phoneNumber: typeof data.phoneNumber === 'string' ? data.phoneNumber : '',
    address: typeof data.address === 'string' ? data.address : DEFAULT_SITE_SETTINGS.address,
    workingHours: typeof data.workingHours === 'string' ? data.workingHours : DEFAULT_SITE_SETTINGS.workingHours,
    aboutText: typeof data.aboutText === 'string' ? data.aboutText : DEFAULT_SITE_SETTINGS.aboutText,
    feeEnabled: Boolean(data.feeEnabled),
    feePercent: typeof data.feePercent === 'string' ? data.feePercent : '0',
    updatedAt: toDateOrNull(data.updatedAt),
    updatedByUid: typeof data.updatedByUid === 'string' ? data.updatedByUid : '',
  };
}

/**
 * Checks whether the currently signed-in verified user is an authorized admin.
 */
export async function checkIsAdmin(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `${ADMINS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, uid));
    return snap.exists();
  } catch (error) {
    // Non-admins may receive permission-denied on other users' docs, treat safely as false
    console.warn('Admin check returned non-admin:', path, error);
    return false;
  }
}

/**
 * Live listener for all exchange rates (bounded to 12 documents and scoped with `in` to satisfy security rules).
 */
export function subscribeToExchangeRates(
  onUpdate: (rates: Record<string, ExchangeRateDoc>) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, RATES_COLLECTION),
    where('fromCurrency', 'in', CURRENCY_LIST),
    limit(12)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const next: Record<string, ExchangeRateDoc> = {};
      snapshot.forEach((docSnap) => {
        const mapped = mapRateDoc(docSnap.id, docSnap.data());
        if (mapped) {
          next[mapped.pairId] = mapped;
        }
      });
      onUpdate(next);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, RATES_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Live listener for public site settings (`site_settings/general`).
 */
export function subscribeToSiteSettings(
  onUpdate: (settings: SiteSettingsDoc, exists: boolean) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.exists()) {
        onUpdate(mapSettingsDoc(snapshot.data()), true);
      } else {
        onUpdate({ ...DEFAULT_SITE_SETTINGS }, false);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Fetches rate change history (one-time bounded read to optimize quota).
 * Optionally filters by `fromCurrency` directly on the server.
 */
export async function fetchRateHistory(options?: {
  fromCurrency?: CurrencyCode;
  maxItems?: number;
}): Promise<RateHistoryDoc[]> {
  const maxItems = Math.min(options?.maxItems ?? 150, 250);
  const q = options?.fromCurrency
    ? query(
        collection(db, HISTORY_COLLECTION),
        where('fromCurrency', '==', options.fromCurrency),
        limit(maxItems)
      )
    : query(
        collection(db, HISTORY_COLLECTION),
        where('fromCurrency', 'in', CURRENCY_LIST),
        limit(maxItems)
      );

  try {
    const snap = await getDocs(q);
    const items: RateHistoryDoc[] = [];
    snap.forEach((docSnap) => {
      const mapped = mapHistoryDoc(docSnap.id, docSnap.data());
      if (mapped) items.push(mapped);
    });
    // Sort newest first in client so no composite index is required
    items.sort((a, b) => (b.changedAt?.getTime() ?? 0) - (a.changedAt?.getTime() ?? 0));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, HISTORY_COLLECTION);
  }
}

export interface RateUpdateInput {
  pairId: string;
  buyRate: string;
  sellRate: string;
  note?: string;
}

/**
 * Generates a reverse-chronological safe document ID matching ^[a-zA-Z0-9_-]+$.
 */
function generateHistoryId(pairId: string): string {
  const invertedTs = String(9999999999999 - Date.now()).padStart(13, '0');
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${invertedTs}_${pairId}_${randomPart}`;
}

/**
 * Atomically saves one or more exchange rate pairs and appends immutable audit entries
 * to `rate_history` in a single Firestore batch.
 */
export async function saveExchangeRatesBatch(
  updates: RateUpdateInput[],
  existingRates: Record<string, ExchangeRateDoc>
): Promise<number> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('ابتدا باید به‌عنوان مدیر وارد حساب خود شوید.');
  }
  if (!updates.length) return 0;

  const batch = writeBatch(db);
  let validCount = 0;

  for (const item of updates) {
    const def = PAIR_MAP[item.pairId];
    if (!def) {
      throw new Error(`شناسه جفت ارز نامعتبر است: ${item.pairId}`);
    }
    const buyCheck = validateRateString(item.buyRate);
    if (!buyCheck.valid) {
      throw new Error(`نرخ خرید ${def.labelFa}: ${buyCheck.error}`);
    }
    const sellCheck = validateRateString(item.sellRate);
    if (!sellCheck.valid) {
      throw new Error(`نرخ فروش ${def.labelFa}: ${sellCheck.error}`);
    }

    const prev = existingRates[item.pairId];
    const cleanNote = (item.note ?? '').trim().slice(0, 200);

    const rateRef = doc(db, RATES_COLLECTION, def.pairId);
    const ratePayload: Record<string, unknown> = {
      pairId: def.pairId,
      fromCurrency: def.from,
      toCurrency: def.to,
      buyRate: buyCheck.value,
      sellRate: sellCheck.value,
      updatedAt: serverTimestamp(),
      updatedByUid: user.uid,
    };
    if (cleanNote.length > 0 || (prev && prev.note !== undefined)) {
      ratePayload.note = cleanNote;
    }

    batch.set(rateRef, ratePayload);

    // Append immutable history entry
    const historyId = generateHistoryId(def.pairId);
    const historyRef = doc(db, HISTORY_COLLECTION, historyId);
    batch.set(historyRef, {
      pairId: def.pairId,
      fromCurrency: def.from,
      toCurrency: def.to,
      previousBuyRate: prev?.buyRate ?? '',
      newBuyRate: buyCheck.value,
      previousSellRate: prev?.sellRate ?? '',
      newSellRate: sellCheck.value,
      changedAt: serverTimestamp(),
      changedByUid: user.uid,
    });
    validCount += 1;
  }

  try {
    await batch.commit();
    return validCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${RATES_COLLECTION} + ${HISTORY_COLLECTION}`);
  }
}

/**
 * Saves site settings (`site_settings/general`) with full schema sanitization matching firestore.rules.
 */
export async function saveSiteSettings(input: {
  exchangeName: string;
  whatsappNumber: string;
  whatsappTemplate: string;
  phoneNumber: string;
  address: string;
  workingHours: string;
  aboutText: string;
  feeEnabled: boolean;
  feePercent: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('ابتدا باید به‌عنوان مدیر وارد حساب خود شوید.');
  }

  const exchangeName = input.exchangeName.trim().slice(0, 100);
  if (exchangeName.length < 2) {
    throw new Error('نام صرافی باید حداقل ۲ حرف داشته باشد.');
  }

  const feeCheck = validateFeePercent(input.feePercent);
  if (!feeCheck.valid) {
    throw new Error(feeCheck.error);
  }

  const whatsappNumber = sanitizeWhatsappNumber(input.whatsappNumber);
  const payload = {
    exchangeName,
    whatsappNumber,
    whatsappTemplate: input.whatsappTemplate.trim().slice(0, 500),
    phoneNumber: input.phoneNumber.trim().slice(0, 30),
    address: input.address.trim().slice(0, 300),
    workingHours: input.workingHours.trim().slice(0, 160),
    aboutText: input.aboutText.trim().slice(0, 2000),
    feeEnabled: Boolean(input.feeEnabled),
    feePercent: feeCheck.value,
    updatedAt: serverTimestamp(),
    updatedByUid: user.uid,
  };

  try {
    await setDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`);
  }
}
