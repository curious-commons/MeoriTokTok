'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Logo } from '@/components/common/Logo';
import { SoundToggle } from '@/components/common/SoundToggle';
import { Sparkles, Gamepad2, Presentation, ArrowRight, PenSquare, Loader2 } from 'lucide-react';
import { sounds } from '@/lib/sounds';

const AVATAR_LIST = ['🐶', '🐱', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐸'];

function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pin, setPin] = useState('');
  const [nickname, setNickname] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_LIST[0]);
  const [errorMsg, setErrorMsg] = useState('');

  // QR 코드 등으로 ?pin=123456 접속 시 자동 입력
  useEffect(() => {
    const urlPin = searchParams.get('pin');
    if (urlPin && urlPin.length === 6) {
      setPin(urlPin);
    }
  }, [searchParams]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanPin = pin.trim().replace(/\s+/g, '');
    const cleanNick = nickname.trim();

    if (!cleanPin || cleanPin.length !== 6) {
      setErrorMsg('6자리 숫자 PIN 번호를 올바르게 입력해주세요.');
      return;
    }

    if (!cleanNick) {
      setErrorMsg('참가할 닉네임을 입력해주세요.');
      return;
    }

    sounds.tick();
    const query = new URLSearchParams({
      pin: cleanPin,
      nickname: cleanNick,
      avatar: selectedAvatar,
    }).toString();

    router.push(`/play?${query}`);
  };

  const handleCreateRoom = () => {
    sounds.tick();
    router.push('/host');
  };

  const handleDashboard = () => {
    sounds.tick();
    router.push('/dashboard');
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-between p-4 md:p-8">
      {/* 상단 우측 바 */}
      <div className="w-full max-w-4xl flex justify-between items-center">
        <button
          onClick={handleDashboard}
          className="flex items-center gap-2 bg-gradient-to-r from-amber-100 to-indigo-100 hover:from-amber-200 hover:to-indigo-200 text-slate-800 px-4 py-2 rounded-2xl border border-indigo-200 shadow-sm font-black text-xs md:text-sm transition hover:scale-105 active:scale-95"
        >
          <PenSquare className="w-4 h-4 text-indigo-600" />
          <span>👑 선생님 퀴즈 대시보드 (문제 관리)</span>
        </button>
        <SoundToggle />
      </div>

      {/* 중앙 메인 콘텐츠 */}
      <div className="w-full max-w-md my-auto flex flex-col items-center">
        <div className="mb-6">
          <Logo size="lg" />
        </div>

        {/* 학생 입장 폼 카드 */}
        <div className="w-full bg-white rounded-3xl p-6 md:p-8 shadow-xl border-4 border-amber-300 transform transition">
          <div className="flex items-center gap-2 mb-4 text-amber-600 font-extrabold text-lg">
            <Gamepad2 className="w-6 h-6" />
            <span>학생 퀴즈 참여하기</span>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            {/* PIN 번호 입력 */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-bold text-slate-500">
                  PIN 번호 6자리
                </label>
                {pin.length === 6 && (
                  <span className="text-xs font-bold text-emerald-600">✓ 자동 입력됨</span>
                )}
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="예: 123456"
                className="w-full px-4 py-3.5 text-center text-3xl font-black tracking-widest text-indigo-900 placeholder:text-slate-300 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none transition shadow-inner font-mono"
              />
            </div>

            {/* 닉네임 입력 */}
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5">
                내 닉네임
              </label>
              <input
                type="text"
                maxLength={10}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="이름이나 별명 입력"
                className="w-full px-4 py-3 text-center text-lg font-bold text-slate-800 placeholder:text-slate-300 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none transition"
              />
            </div>

            {/* 아바타 선택 */}
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5">
                캐릭터 아바타 고르기
              </label>
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {AVATAR_LIST.map((emoji) => (
                  <button
                    type="button"
                    key={emoji}
                    onClick={() => setSelectedAvatar(emoji)}
                    className={`text-2xl p-2 rounded-xl transition border-2 shrink-0 ${
                      selectedAvatar === emoji
                        ? 'border-indigo-500 bg-indigo-50 scale-110 shadow-sm'
                        : 'border-slate-100 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* 에러 메시지 */}
            {errorMsg && (
              <p className="text-xs font-bold text-red-500 text-center animate-bounce-soft">
                {errorMsg}
              </p>
            )}

            {/* 입장 버튼 */}
            <button
              type="submit"
              className="w-full py-4 rounded-2xl font-black text-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-amber-950 shadow-md shadow-amber-200 btn-3d flex items-center justify-center gap-2 transition"
            >
              <span>입장하기!</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        </div>

        {/* 하단 선생님 전용 액션 카드들 */}
        <div className="w-full mt-6 grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* 방 만들기 */}
          <div className="bg-white/70 backdrop-blur-md rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-indigo-100 text-indigo-700 rounded-xl">
                <Presentation className="w-5 h-5" />
              </div>
              <div>
                <p className="font-extrabold text-slate-800 text-xs">전자칠판 / PC</p>
                <p className="text-[11px] text-slate-500">새 퀴즈 방 열기</p>
              </div>
            </div>
            <button
              onClick={handleCreateRoom}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs transition btn-3d"
            >
              방 만들기
            </button>
          </div>

          {/* 퀴즈 문제 만들기/대시보드 */}
          <div className="bg-white/70 backdrop-blur-md rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-amber-100 text-amber-700 rounded-xl">
                <PenSquare className="w-5 h-5" />
              </div>
              <div>
                <p className="font-extrabold text-slate-800 text-xs">퀴즈 대시보드</p>
                <p className="text-[11px] text-slate-500">문제 선택 & 출제 & 편집</p>
              </div>
            </div>
            <button
              onClick={handleDashboard}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs transition btn-3d"
            >
              대시보드
            </button>
          </div>
        </div>
      </div>

      {/* 푸터 */}
      <footer className="text-center text-xs font-semibold text-slate-400 mt-6 flex items-center gap-1">
        <span>머리 톡톡 (Meori TokTok)</span>
        <span>•</span>
        <span>선생님과 아이들이 함께하는 교실 퀴즈 놀이터</span>
      </footer>
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
