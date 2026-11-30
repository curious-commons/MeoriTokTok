'use client';

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { sounds } from '@/lib/sounds';
import { Sparkles, RotateCcw } from 'lucide-react';

interface PodiumItem {
  rank: number;
  nickname: string;
  avatar: string;
  score: number;
}

interface HostGameOverProps {
  podium: PodiumItem[];
  onRestart: () => void;
}

export const HostGameOver: React.FC<HostGameOverProps> = ({ podium, onRestart }) => {
  useEffect(() => {
    sounds.fanfare();

    // 폭죽 효과
    const duration = 3 * 1000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  }, []);

  const first = podium.find((p) => p.rank === 1);
  const second = podium.find((p) => p.rank === 2);
  const third = podium.find((p) => p.rank === 3);

  return (
    <div className="flex flex-col items-center justify-between min-h-[90vh] py-6 px-4 max-w-4xl mx-auto w-full text-center">
      {/* 헤더 */}
      <div>
        <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-900 px-4 py-1.5 rounded-full font-bold text-sm mb-3">
          <Sparkles className="w-4 h-4 text-amber-600" />
          <span>오늘의 머리 톡톡 챔피언!</span>
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-slate-800">
          모두 정말 잘했어요! 🎉
        </h1>
      </div>

      {/* 3단 시상대 (Podium) */}
      <div className="w-full max-w-2xl my-8 flex items-end justify-center gap-3 md:gap-6">
        {/* 2등 단상 */}
        <div className="flex-1 flex flex-col items-center">
          {second ? (
            <div className="animate-pop mb-2 flex flex-col items-center">
              <span className="text-5xl md:text-6xl">{second.avatar}</span>
              <p className="font-extrabold text-slate-800 text-base md:text-lg mt-1">{second.nickname}</p>
              <p className="font-bold text-indigo-600 text-sm">{second.score.toLocaleString()}점</p>
            </div>
          ) : (
            <div className="h-16" />
          )}
          <div className="w-full bg-slate-200 border-t-4 border-slate-300 h-32 md:h-40 rounded-t-2xl flex flex-col items-center justify-center shadow-md">
            <span className="text-3xl font-black text-slate-600">2등</span>
            <span className="text-xl">🥈</span>
          </div>
        </div>

        {/* 1등 단상 */}
        <div className="flex-1 flex flex-col items-center">
          {first ? (
            <div className="animate-pop mb-2 flex flex-col items-center">
              <span className="text-4xl animate-bounce-soft">👑</span>
              <span className="text-6xl md:text-7xl">{first.avatar}</span>
              <p className="font-extrabold text-slate-800 text-lg md:text-xl mt-1">{first.nickname}</p>
              <p className="font-black text-indigo-600 text-base">{first.score.toLocaleString()}점</p>
            </div>
          ) : (
            <div className="h-24" />
          )}
          <div className="w-full bg-amber-400 border-t-4 border-amber-300 h-44 md:h-56 rounded-t-2xl flex flex-col items-center justify-center shadow-lg">
            <span className="text-4xl font-black text-amber-950">1등</span>
            <span className="text-2xl">🥇</span>
          </div>
        </div>

        {/* 3등 단상 */}
        <div className="flex-1 flex flex-col items-center">
          {third ? (
            <div className="animate-pop mb-2 flex flex-col items-center">
              <span className="text-5xl md:text-6xl">{third.avatar}</span>
              <p className="font-extrabold text-slate-800 text-base md:text-lg mt-1">{third.nickname}</p>
              <p className="font-bold text-indigo-600 text-sm">{third.score.toLocaleString()}점</p>
            </div>
          ) : (
            <div className="h-12" />
          )}
          <div className="w-full bg-amber-700/80 border-t-4 border-amber-600 h-24 md:h-32 rounded-t-2xl flex flex-col items-center justify-center shadow-md text-white">
            <span className="text-2xl font-black">3등</span>
            <span className="text-lg">🥉</span>
          </div>
        </div>
      </div>

      {/* 하단 다시 하기 버튼 */}
      <div className="pt-4">
        <button
          onClick={onRestart}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xl py-4 px-10 rounded-2xl shadow-lg shadow-indigo-200 btn-3d flex items-center gap-2 transition"
        >
          <RotateCcw className="w-6 h-6" />
          <span>새 게임 시작하기</span>
        </button>
      </div>
    </div>
  );
};

