'use client';

import React from 'react';
import { Player } from '@/types/quiz';
import { Sparkles } from 'lucide-react';

interface PlayerLobbyProps {
  player: Player;
}

export const PlayerLobby: React.FC<PlayerLobbyProps> = ({ player }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] text-center px-4">
      <div className="bg-white rounded-3xl p-8 shadow-xl border-4 border-amber-300 max-w-sm w-full animate-pop">
        <div className="text-7xl mb-4 animate-bounce-soft">{player.avatar}</div>
        <h2 className="text-2xl font-black text-slate-800 mb-1">{player.nickname}</h2>
        <span className="inline-block bg-indigo-50 text-indigo-600 text-xs font-bold px-3 py-1 rounded-full border border-indigo-200">
          입장 완료! ✨
        </span>

        <div className="my-6 border-t border-slate-100 pt-6">
          <p className="text-slate-600 font-extrabold text-base flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500 animate-spin" />
            선생님이 시작하기를 기다려요
          </p>
          <p className="text-slate-400 text-xs mt-2">
            선생님 화면에 문제가 나오면 여기 버튼이 나타나요!
          </p>
        </div>
      </div>
    </div>
  );
};

