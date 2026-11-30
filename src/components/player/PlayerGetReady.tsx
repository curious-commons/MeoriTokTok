'use client';

import React from 'react';

interface PlayerGetReadyProps {
  countdown: number;
}

export const PlayerGetReady: React.FC<PlayerGetReadyProps> = ({ countdown }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] text-center px-4">
      <h2 className="text-2xl font-black text-slate-800 mb-6">
        문제가 시작됩니다! 준비하세요! ⚡
      </h2>

      <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-white flex items-center justify-center text-6xl font-black shadow-2xl animate-pop border-4 border-white">
        {countdown}
      </div>

      <p className="mt-8 text-sm font-bold text-slate-500">
        선생님 화면의 문제를 잘 읽고 알맞은 색상을 눌러요!
      </p>
    </div>
  );
};

