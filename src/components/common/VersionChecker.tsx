'use client';

import { useEffect } from 'react';

const CURRENT_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || '';
const RELOAD_KEY = 'meori_reloaded_version';

export function VersionChecker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !CURRENT_VERSION) return;

    const basePath = '/MeoriTokTok';
    let cancelled = false;

    const checkVersion = async () => {
      try {
        const res = await fetch(`${basePath}/version.json?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (!res.ok || cancelled) return;

        const data = (await res.json()) as { version?: string };
        if (!data?.version || data.version === CURRENT_VERSION) return;

        const alreadyReloaded = window.sessionStorage.getItem(RELOAD_KEY);
        if (alreadyReloaded === data.version) return;

        window.sessionStorage.setItem(RELOAD_KEY, data.version);

        // 쿼리 파라미터로 브라우저 HTML 캐시를 확실히 우회하여 최신 버전 로드
        const url = new URL(window.location.href);
        url.searchParams.set('_v', data.version.slice(0, 8));
        window.location.replace(url.toString());
      } catch {
        // 오프라인/네트워크 일시 오류 시 조용히 무시
      }
    };

    void checkVersion();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkVersion();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return null;
}
