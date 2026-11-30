'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getDatabase, Database } from 'firebase/database';

export interface FirebaseConfigValues {
  apiKey: string;
  authDomain?: string;
  databaseURL: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

const STORAGE_KEY = 'meori_firebase_config';

export function getFirebaseConfig(): FirebaseConfigValues | null {
  // 1. 환경 변수에서 로드 (GitHub Actions / .env.local 빌드 시 주입)
  const envDbUrl = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || '';
  const envApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '';
  const envProjectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '';

  if (envDbUrl && (envApiKey || envProjectId)) {
    return {
      apiKey: envApiKey,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || undefined,
      databaseURL: envDbUrl,
      projectId: envProjectId,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || undefined,
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || undefined,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || undefined,
    };
  }

  // 2. 브라우저 localStorage fallback (테스트/수동 설정용)
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as FirebaseConfigValues;
        if (parsed.databaseURL) {
          return parsed;
        }
      }
    } catch {
      // ignore parse errors
    }
  }

  return null;
}

export function saveFirebaseConfig(config: FirebaseConfigValues): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }
}

export function clearFirebaseConfig(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

export function isFirebaseConfigured(): boolean {
  const cfg = getFirebaseConfig();
  return Boolean(cfg && cfg.databaseURL);
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Database | null = null;

export function getFirebaseDatabase(): Database | null {
  const cfg = getFirebaseConfig();
  if (!cfg || !cfg.databaseURL) return null;

  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(cfg);
  }
  if (!cachedDb) {
    cachedDb = getDatabase(cachedApp);
  }
  return cachedDb;
}
