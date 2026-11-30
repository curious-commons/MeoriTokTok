'use client';

import React, { useEffect } from 'react';
import { sounds } from '@/lib/sounds';

interface HostGetReadyProps {
  questionIndex: number;
  totalQuestions: number;
  countdown: number;
}

export const HostGetReady: React.FC<HostGetReadyProps> = ({
  questionIndex,
  totalQuestions,
  countdown,
}) => {
  useEffect(() => {
    sounds.tick();
  }, [countdown]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] text-center px-4">
      <div className="bg-amber-100 text-amber-800 font-extrabold text-lg px-6 py-2 rounded-full border border-amber-300 mb-6 animate-pulse">
        제 {questionIndex + 1} / {totalQuestions} 번 문제
      </div>

      <h1 className="text-4xl md:text-5xl font-black text-slate-800 mb-8">
        모두 화면을 주목해주세요! 👀
      </h1>

      <div className="relative flex items-center justify-center w-40 h-40">
        <div className="absolute inset-0 rounded-full bg-indigo-500/10 animate-ping" />
        <div className="w-32 h-32 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-white flex items-center justify-center text-7xl font-black shadow-2xl animate-pop border-4 border-white">
          {countdown}
        </div>
      </div>

      <p className="mt-8 text-slate-500 font-bold text-lg">
        잠시 후 문제가 공개됩니다!
      </p>
    </div>
  );
};

