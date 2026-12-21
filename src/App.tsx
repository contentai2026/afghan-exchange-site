import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { ExchangeProvider } from './context/ExchangeContext';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { CalculatorPage } from './pages/CalculatorPage';
import { ContactPage } from './pages/ContactPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { RatesTablePage } from './pages/RatesTablePage';
import { CURRENCY_LIST, CurrencyCode, type AppRoute } from './types/exchange';

interface RouteState {
  route: AppRoute;
  from?: CurrencyCode;
  to?: CurrencyCode;
}

const VALID_ROUTES: AppRoute[] = [
  '/',
  '/calculator',
  '/rates',
  '/history',
  '/about',
  '/contact',
  '/admin/login',
  '/admin',
];

function parseHash(): RouteState {
  const rawHash = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = rawHash.split('?');
  const normalizedPath = (pathPart || '/') as AppRoute;
  const route: AppRoute = VALID_ROUTES.includes(normalizedPath) ? normalizedPath : '/';

  let from: CurrencyCode | undefined;
  let to: CurrencyCode | undefined;

  if (queryPart) {
    const params = new URLSearchParams(queryPart);
    const qFrom = params.get('from') as CurrencyCode | null;
    const qTo = params.get('to') as CurrencyCode | null;
    if (qFrom && CURRENCY_LIST.includes(qFrom)) from = qFrom;
    if (qTo && CURRENCY_LIST.includes(qTo)) to = qTo;
  }

  return { route, from, to };
}

function AppRouter() {
  const [routeState, setRouteState] = useState<RouteState>(() => parseHash());

  useEffect(() => {
    const onHashChange = () => {
      setRouteState(parseHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = useCallback(
    (route: AppRoute, params?: { from?: CurrencyCode; to?: CurrencyCode }) => {
      let hash = `#${route}`;
      if (params?.from && params?.to) {
        hash += `?from=${params.from}&to=${params.to}`;
      }
      if (window.location.hash !== hash) {
        window.location.hash = hash;
      } else {
        setRouteState({ route, from: params?.from, to: params?.to });
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const renderPage = () => {
    switch (routeState.route) {
      case '/':
        return <HomePage onNavigate={handleNavigate} />;
      case '/calculator':
        return (
          <CalculatorPage
            initialFrom={routeState.from ?? CurrencyCode.USD}
            initialTo={routeState.to ?? CurrencyCode.AFN}
            onNavigate={handleNavigate}
          />
        );
      case '/rates':
        return <RatesTablePage onNavigate={handleNavigate} />;
      case '/history':
        return <HistoryPage />;
      case '/about':
        return <AboutPage onNavigate={handleNavigate} />;
      case '/contact':
        return <ContactPage />;
      case '/admin/login':
        return <AdminLoginPage onNavigate={handleNavigate} />;
      case '/admin':
        return <AdminDashboardPage onNavigate={handleNavigate} />;
      default:
        return <HomePage onNavigate={handleNavigate} />;
    }
  };

  return (
    <Layout route={routeState.route} onNavigate={handleNavigate}>
      {renderPage()}
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ExchangeProvider>
        <AppRouter />
      </ExchangeProvider>
    </ErrorBoundary>
  );
}
