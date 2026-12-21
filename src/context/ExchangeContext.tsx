import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_SITE_SETTINGS,
  type ExchangeRateDoc,
  type SiteSettingsDoc,
} from '../types/exchange';
import {
  checkIsAdmin,
  subscribeToExchangeRates,
  subscribeToSiteSettings,
} from '../lib/exchangeService';
import { auth, testConnection } from '../lib/firebase';

interface ExchangeContextValue {
  rates: Record<string, ExchangeRateDoc>;
  ratesLoading: boolean;
  ratesError: string | null;
  settings: SiteSettingsDoc;
  settingsExists: boolean;
  settingsLoading: boolean;
  lastUpdatedAt: Date | null;
  configuredPairCount: number;
  // Auth state
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminChecking: boolean;
  connectionOk: boolean | null;
  logout: () => Promise<void>;
  recheckConnection: () => Promise<void>;
}

const ExchangeContext = createContext<ExchangeContextValue | null>(null);

export function ExchangeProvider({ children }: { children: ReactNode }) {
  const [rates, setRates] = useState<Record<string, ExchangeRateDoc>>({});
  const [ratesLoading, setRatesLoading] = useState(true);
  const [ratesError, setRatesError] = useState<string | null>(null);

  const [settings, setSettings] = useState<SiteSettingsDoc>({ ...DEFAULT_SITE_SETTINGS });
  const [settingsExists, setSettingsExists] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(true);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminChecking, setAdminChecking] = useState(false);

  const [connectionOk, setConnectionOk] = useState<boolean | null>(null);

  const recheckConnection = useCallback(async () => {
    const res = await testConnection();
    setConnectionOk(res.ok);
  }, []);

  useEffect(() => {
    void recheckConnection();
  }, [recheckConnection]);

  // Monitor Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setAdminChecking(true);
        try {
          const allowed = await checkIsAdmin(
            nextUser.uid,
            nextUser.email,
            nextUser.emailVerified
          );
          setIsAdmin(allowed);
        } finally {
          setAdminChecking(false);
        }
      } else {
        setIsAdmin(false);
        setAdminChecking(false);
      }
    });
    return unsub;
  }, []);

  // Real-time public exchange rates listener
  useEffect(() => {
    const unsubRates = subscribeToExchangeRates(
      (nextRates) => {
        setRates(nextRates);
        setRatesLoading(false);
        setRatesError(null);
      },
      (err) => {
        setRatesLoading(false);
        setRatesError('دریافت نرخ‌ها از پایگاه داده با مشکل مواجه شد.');
        console.error(err);
      }
    );

    const unsubSettings = subscribeToSiteSettings(
      (nextSettings, exists) => {
        setSettings(nextSettings);
        setSettingsExists(exists);
        setSettingsLoading(false);
      },
      (err) => {
        setSettingsLoading(false);
        console.error(err);
      }
    );

    return () => {
      unsubRates();
      unsubSettings();
    };
  }, []);

  // Compute the most recent update timestamp across all registered rates
  const lastUpdatedAt = useMemo(() => {
    let latest: Date | null = null;
    for (const rate of Object.values(rates)) {
      if (rate.updatedAt && (!latest || rate.updatedAt.getTime() > latest.getTime())) {
        latest = rate.updatedAt;
      }
    }
    return latest;
  }, [rates]);

  const configuredPairCount = useMemo(() => Object.keys(rates).length, [rates]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setIsAdmin(false);
  }, []);

  const value = useMemo<ExchangeContextValue>(
    () => ({
      rates,
      ratesLoading,
      ratesError,
      settings,
      settingsExists,
      settingsLoading,
      lastUpdatedAt,
      configuredPairCount,
      user,
      authReady,
      isAdmin,
      adminChecking,
      connectionOk,
      logout,
      recheckConnection,
    }),
    [
      rates,
      ratesLoading,
      ratesError,
      settings,
      settingsExists,
      settingsLoading,
      lastUpdatedAt,
      configuredPairCount,
      user,
      authReady,
      isAdmin,
      adminChecking,
      connectionOk,
      logout,
      recheckConnection,
    ]
  );

  return <ExchangeContext.Provider value={value}>{children}</ExchangeContext.Provider>;
}

export function useExchange() {
  const ctx = useContext(ExchangeContext);
  if (!ctx) {
    throw new Error('useExchange باید داخل ExchangeProvider استفاده شود.');
  }
  return ctx;
}
