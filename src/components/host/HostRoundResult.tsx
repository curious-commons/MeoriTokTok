'use client';

import React from 'react';
import { Trophy, Flame, ChevronRight, Award } from 'lucide-react';

interface LeaderboardItem {
  id: string;
  nickname: string;
  avatar: string;
  score: number;
  streak: number;
}

interface HostRoundResultProps {
  leaderboard: LeaderboardItem[];
  isLastQuestion: boolean;
  onNextQuestion: () => void;
}

export const HostRoundResult: React.FC<HostRoundResultProps> = ({
  leaderboard,
  isLastQuestion,
  onNextQuestion,
}) => {
  return (
    <div className="flex flex-col justify-between min-h-[90vh] py-6 px-4 max-w-4xl mx-auto w-full">
      {/* 헤더 */}
      <div className="text-center">
        <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-900 px-4 py-1.5 rounded-full font-bold text-sm mb-3">
          <Trophy className="w-4 h-4 text-amber-600" />
          <span>실시간 점수 순위</span>
        </div>
        <h2 className="text-3xl md:text-4xl font-black text-slate-800">
          누가 가장 앞서가고 있을까요? 🏆
        </h2>
      </div>

      {/* 리더보드 목록 */}
      <div className="my-6 space-y-3 w-full">
        {leaderboard.length === 0 ? (
          <div className="text-center p-8 text-slate-400 font-bold">참여자가 없습니다.</div>
        ) : (
          leaderboard.map((player, index) => {
            const rank = index + 1;
            const medalColors = [
              'bg-amber-400 text-amber-950 border-amber-300', // 1위
              'bg-slate-300 text-slate-800 border-slate-200',  // 2위
              'bg-amber-600 text-white border-amber-500',      // 3위
            ];
            const rankBadgeColor = medalColors[index] || 'bg-slate-100 text-slate-600 border-slate-200';

            return (
              <div
                key={player.id}
                className="animate-pop flex items-center justify-between bg-white rounded-2xl p-4 shadow-sm border-2 border-slate-100 hover:shadow-md transition"
              >
                <div className="flex items-center gap-4">
                  {/* 순위 배지 */}
                  <div
                    className={`w-10 h-10 rounded-xl font-black flex items-center justify-center text-lg border-2 ${rankBadgeColor}`}
                  >
                    {rank}
                  </div>

                  {/* 아바타 & 닉네임 */}
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{player.avatar}</span>
                    <span className="text-xl font-black text-slate-800">{player.nickname}</span>
                    {player.streak >= 2 && (
                      <span className="inline-flex items-center gap-1 bg-red-100 text-red-600 px-2.5 py-0.5 rounded-full text-xs font-black">
                        <Flame className="w-3.5 h-3.5 fill-red-500" />
                        {player.streak}연속 정답!
                      </span>
                    )}
                  </div>
                </div>

                {/* 점수 */}
                <div className="text-right">
                  <span className="text-2xl font-black text-indigo-600">
                    {player.score.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-400 font-bold ml-1">점</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 하단 버튼 */}
      <div className="flex justify-center pt-4">
        <button
          onClick={onNextQuestion}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xl py-4 px-10 rounded-2xl shadow-lg shadow-emerald-200 btn-3d flex items-center gap-2 transition"
        >
          {isLastQuestion ? (
            <>
              <Award className="w-6 h-6" />
              <span>최종 시상대 발표하기!</span>
            </>
          ) : (
            <>
              <span>다음 문제로 넘어가기</span>
              <ChevronRight className="w-6 h-6" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};

