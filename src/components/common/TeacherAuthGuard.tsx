'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, ArrowLeft, ShieldCheck, Loader2 } from 'lucide-react';
import { sounds } from '@/lib/sounds';

const TEACHER_PIN = (process.env.NEXT_PUBLIC_TEACHER_PIN || '1234').trim();
const AUTH_SESSION_KEY = 'meori_teacher_authed';

interface TeacherAuthGuardProps {
  children: React.ReactNode;
}

export function TeacherAuthGuard({ children }: TeacherAuthGuardProps) {
  const router = useRouter();
  const [isChecked, setIsChecked] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const authed = window.sessionStorage.getItem(AUTH_SESSION_KEY) === 'true';
      setIsAuthed(authed);
      setIsChecked(true);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (pinInput.trim() === TEACHER_PIN) {
      sounds.tick();
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(AUTH_SESSION_KEY, 'true');
      }
      setIsAuthed(true);
    } else {
      setErrorMsg('비밀번호가 올바르지 않습니다. 다시 확인해주세요.');
      setPinInput('');
    }
  };

  if (!isChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!isAuthed) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border-4 border-indigo-200 max-w-sm w-full animate-pop text-center">
          <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-slate-800 mb-1.5">
            선생님 전용 공간
          </h2>
          <p className="text-slate-500 font-bold text-xs md:text-sm mb-6 leading-relaxed">
            방 만들기 및 퀴즈 대시보드는 선생님만 접근할 수 있습니다.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="선생님 비밀번호 입력"
              className="w-full px-4 py-3.5 text-center text-2xl font-black tracking-widest text-indigo-900 placeholder:text-slate-300 placeholder:text-sm placeholder:tracking-normal rounded-2xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none transition shadow-inner font-mono"
            />

            {errorMsg && (
              <p className="text-xs font-bold text-red-500 bg-red-50 py-2 px-3 rounded-xl">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-base transition btn-3d shadow-indigo-100 flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>확인하고 입장하기</span>
            </button>
          </form>

          <button
            type="button"
            onClick={() => router.push('/')}
            className="w-full mt-4 py-2.5 text-slate-500 hover:text-slate-800 text-xs font-bold transition flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>홈으로 돌아가기</span>
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
