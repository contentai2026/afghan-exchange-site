import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function translateAuthError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'ایمیل یا رمز عبور نادرست است.';
    case 'auth/invalid-email':
      return 'فرمت ایمیل واردشده معتبر نیست.';
    case 'auth/too-many-requests':
      return 'تعداد تلاش‌ها بیش از حد مجاز بوده است. لطفاً کمی بعد دوباره امتحان کنید.';
    case 'auth/operation-not-allowed':
      return 'روش ورود با ایمیل و رمز عبور هنوز در پنل Firebase Authentication فعال نشده است. لطفاً با Google وارد شوید یا از کنسول Firebase این گزینه را فعال کنید.';
    case 'auth/popup-closed-by-user':
      return 'پنجره ورود بسته شد. لطفاً دوباره امتحان کنید.';
    case 'auth/popup-blocked':
      return 'پنجره بازشو توسط مرورگر مسدود شد. لطفاً اجازه باز کردن پنجره را فعال کنید.';
    case 'auth/network-request-failed':
      return 'خطا در اتصال به اینترنت. لطفاً اتصال خود را بررسی کنید.';
    case 'auth/user-disabled':
      return 'این حساب کاربری غیرفعال شده است.';
    default:
      return 'خطا در احراز هویت. لطفاً دوباره امتحان کنید.';
  }
}

export async function testConnection(): Promise<{ ok: boolean; offline: boolean; error?: string }> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true, offline: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const offline = message.includes('the client is offline');
    if (offline) {
      console.error('Please check your Firebase configuration.');
    }
    return { ok: false, offline, error: message };
  }
}

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;
