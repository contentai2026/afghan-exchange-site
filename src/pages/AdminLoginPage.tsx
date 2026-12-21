import { useEffect, useState, type FormEvent } from 'react';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { AlertCircle, Lock, LogIn, ShieldAlert } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useExchange } from '../context/ExchangeContext';
import { auth, googleProvider, translateAuthError } from '../lib/firebase';
import type { AppRoute } from '../types/exchange';

interface AdminLoginPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function AdminLoginPage({ onNavigate }: AdminLoginPageProps) {
  const { user, authReady, isAdmin, adminChecking, logout, settings } = useExchange();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && !adminChecking && user && isAdmin) {
      onNavigate('/admin');
    }
  }, [authReady, adminChecking, user, isAdmin, onNavigate]);

  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('لطفاً ایمیل و رمز عبور مدیر را وارد کنید.');
      return;
    }
    setSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setErrorMsg(translateAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg(translateAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Signed in, but not an authorized verified admin
  if (authReady && !adminChecking && user && !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 animate-fade-up">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#0B1F3A] mb-2">
            عدم دسترسی مدیریتی
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            حساب <span dir="ltr" className="font-mono text-xs text-slate-900">{user.email}</span> وارد شده است، اما در فهرست مدیران مجاز قرار ندارد {!user.emailVerified ? 'و ایمیل آن نیز تأیید نشده است' : ''}.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
            <button
              type="button"
              onClick={() => void logout()}
              className="px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#112B4E] transition-colors cursor-pointer"
            >
              خروج و ورود با حساب مدیر
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
            >
              بازگشت به صفحه اصلی
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 animate-fade-up">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-7">
          <BrandMark className="w-12 h-12 mb-3" />
          <h1 className="text-xl font-extrabold text-[#0B1F3A]">ورود به پنل مدیریت</h1>
          <p className="text-xs text-slate-500 mt-1.5">
            {settings.exchangeName} · احراز هویت امن با Firebase Authentication
          </p>
        </div>

        {errorMsg && (
          <div className="mb-5 rounded-lg bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-xs text-red-800 leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Primary Google Sign-In (pre-configured by Firebase setup) */}
        <button
          type="button"
          onClick={() => void handleGoogleLogin()}
          disabled={submitting || adminChecking}
          className="w-full h-11 rounded-lg bg-[#0B1F3A] hover:bg-[#112B4E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
        >
          <LogIn className="w-4 h-4 text-emerald-400" />
          <span>ورود مدیر با حساب Google</span>
        </button>

        <div className="relative my-6 flex items-center justify-center">
          <div className="w-full h-px bg-slate-200" />
          <span className="absolute bg-white px-3 text-xs text-slate-400">
            یا ورود با ایمیل و رمز عبور
          </span>
        </div>

        <form onSubmit={(e) => void handleEmailLogin(e)} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-slate-700 mb-1.5">
              ایمیل مدیر
            </label>
            <input
              id="admin-email"
              type="email"
              dir="ltr"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-slate-50/50 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 outline-none text-sm"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-slate-700 mb-1.5">
              رمز عبور
            </label>
            <input
              id="admin-password"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-slate-50/50 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 outline-none text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || adminChecking}
            className="w-full h-11 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1F3A] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>{submitting || adminChecking ? 'در حال بررسی…' : 'ورود با ایمیل و رمز عبور'}</span>
          </button>
        </form>

        <p className="mt-6 text-[11px] text-slate-500 text-center leading-relaxed">
          رمز عبور مدیر هرگز در کد سایت ذخیره نمی‌شود و تمامی بررسی‌های دسترسی در سمت Firebase انجام می‌گیرند.
        </p>
      </div>
    </div>
  );
}
