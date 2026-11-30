'use client';

import React, { useEffect } from 'react';
import { CheckCircle, XCircle, Flame, Trophy } from 'lucide-react';
import { sounds } from '@/lib/sounds';

interface PlayerResultProps {
  isCorrect: boolean;
  earnedScore: number;
  totalScore: number;
  streak: number;
  rank: number;
  totalPlayers: number;
}

export const PlayerResult: React.FC<PlayerResultProps> = ({
  isCorrect,
  earnedScore,
  totalScore,
  streak,
  rank,
  totalPlayers,
}) => {
  useEffect(() => {
    if (isCorrect) {
      sounds.correct();
    } else {
      sounds.wrong();
    }
  }, [isCorrect]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] text-center px-4">
      <div
        className={`bg-white rounded-3xl p-8 shadow-2xl border-4 max-w-sm w-full animate-pop ${
          isCorrect ? 'border-emerald-400' : 'border-red-400'
        }`}
      >
        {/* 아이콘 */}
        <div className="mb-4">
          {isCorrect ? (
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle className="w-12 h-12" />
            </div>
          ) : (
            <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <XCircle className="w-12 h-12" />
            </div>
          )}
        </div>

        {/* 텍스트 메시지 */}
        <h2 className="text-3xl font-black text-slate-800 mb-1">
          {isCorrect ? '딩동댕! 정답이에요! 🎉' : '아쉬워요! 오답이에요 🥲'}
        </h2>
        <p className="text-slate-500 font-bold text-sm mb-6">
          {isCorrect ? '멋진 집중력이에요!' : '다음 문제에서 다시 도전해봐요!'}
        </p>

        {/* 점수 알림 박스 */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 mb-4">
          <div className="flex justify-between items-center py-1">
            <span className="text-slate-500 font-bold text-sm">이번 문제 점수</span>
            <span className={`font-black text-xl ${isCorrect ? 'text-emerald-600' : 'text-slate-400'}`}>
              +{earnedScore.toLocaleString()}점
            </span>
          </div>

          <div className="flex justify-between items-center py-1 border-t border-slate-200 mt-2 pt-2">
            <span className="text-slate-500 font-bold text-sm">내 누적 점수</span>
            <span className="font-black text-xl text-indigo-600">
              {totalScore.toLocaleString()}점
            </span>
          </div>
        </div>

        {/* 콤보 & 순위 */}
        <div className="flex items-center justify-around bg-indigo-50/70 rounded-2xl p-3 border border-indigo-100 text-indigo-900">
          <div className="flex items-center gap-1.5 font-extrabold text-sm">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>현재 {rank}등 / {totalPlayers}명</span>
          </div>
          {streak >= 2 && (
            <div className="flex items-center gap-1 font-black text-sm text-red-600">
              <Flame className="w-4 h-4 fill-red-500" />
              <span>{streak}연속 정답!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

