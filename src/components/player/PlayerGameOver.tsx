'use client';

import React from 'react';
import { Trophy, Award } from 'lucide-react';
import { Player } from '@/types/quiz';

interface PlayerGameOverProps {
  player: Player;
  podium: Array<{ rank: number; nickname: string; avatar: string; score: number }>;
}

export const PlayerGameOver: React.FC<PlayerGameOverProps> = ({ player, podium }) => {
  const myPodium = podium.find((p) => p.nickname === player.nickname);

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] text-center px-4">
      <div className="bg-white rounded-3xl p-8 shadow-2xl border-4 border-amber-300 max-w-sm w-full animate-pop">
        <div className="text-6xl mb-3">
          {myPodium ? '🥇' : '🌟'}
        </div>

        <h2 className="text-3xl font-black text-slate-800 mb-2">게임 종료!</h2>
        <p className="text-slate-500 font-bold text-sm mb-6">모든 문제를 마쳤어요!</p>

        {myPodium ? (
          <div className="bg-amber-100 border-2 border-amber-300 rounded-2xl p-4 mb-6">
            <span className="text-xs font-black text-amber-800 uppercase tracking-wider block mb-1">
              영광의 시상대
            </span>
            <span className="text-3xl font-black text-amber-950">
              축하합니다! {myPodium.rank}등! 🏆
            </span>
          </div>
        ) : (
          <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 mb-6">
            <p className="font-extrabold text-indigo-900 text-lg">
              끝까지 포기하지 않고 멋지게 완주했어요! 👏
            </p>
          </div>
        )}

        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
          <div className="flex justify-between items-center">
            <span className="text-slate-500 font-bold text-sm">최종 획득 점수</span>
            <span className="font-black text-2xl text-indigo-600">
              {player.score.toLocaleString()}점
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

