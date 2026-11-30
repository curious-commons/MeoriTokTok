'use client';

import React, { useEffect } from 'react';
import { QuizQuestion } from '@/types/quiz';
import { OPTION_THEMES, OptionShapeIcon } from '../common/OptionShape';
import { CheckCircle2, ChevronRight, BarChart3 } from 'lucide-react';
import { sounds } from '@/lib/sounds';

interface HostTimeUpProps {
  question: QuizQuestion;
  distribution: [number, number, number, number];
  onNext: () => void;
}

export const HostTimeUp: React.FC<HostTimeUpProps> = ({
  question,
  distribution,
  onNext,
}) => {
  const totalAnswers = distribution.reduce((a, b) => a + b, 0);

  useEffect(() => {
    sounds.correct();
  }, []);

  return (
    <div className="flex flex-col justify-between min-h-[90vh] py-4 px-4 max-w-5xl mx-auto w-full">
      {/* 상단 알림 */}
      <div className="text-center py-2">
        <span className="bg-red-500 text-white font-black text-sm px-4 py-1.5 rounded-full inline-block mb-2 shadow-sm animate-bounce-soft">
          ⏰ 시간 종료!
        </span>
        <h2 className="text-2xl md:text-3xl font-extrabold text-slate-800">
          {question.question}
        </h2>
      </div>

      {/* 중앙 응답 분포 그래프 & 정답 표시 */}
      <div className="my-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {question.options.map((option) => {
          const isCorrect = option.id === question.correctOptionId;
          const theme = OPTION_THEMES[option.id];
          const count = distribution[option.id] || 0;
          const percent = totalAnswers > 0 ? Math.round((count / totalAnswers) * 100) : 0;

          return (
            <div
              key={option.id}
              className={`relative overflow-hidden rounded-2xl p-5 border-4 transition-all ${
                isCorrect
                  ? 'border-emerald-500 bg-white shadow-xl scale-[1.02]'
                  : 'border-slate-200 bg-white/70 opacity-60'
              }`}
            >
              {/* 배경 퍼센트 바 */}
              <div
                className={`absolute left-0 top-0 bottom-0 opacity-15 transition-all duration-700 ease-out ${
                  isCorrect ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
                style={{ width: `${percent}%` }}
              />

              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl ${theme.bg} ${theme.text}`}>
                    <OptionShapeIcon id={option.id} className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-black text-lg md:text-xl text-slate-800">
                      {option.text}
                    </p>
                    {isCorrect && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md mt-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> 정답!
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-2xl font-black text-slate-800">{count}명</span>
                  <span className="text-xs text-slate-400 block font-bold">({percent}%)</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 하단 컨트롤 버튼 */}
      <div className="flex justify-center pt-4">
        <button
          onClick={onNext}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xl py-4 px-10 rounded-2xl shadow-lg shadow-indigo-200 btn-3d flex items-center gap-2 transition"
        >
          <BarChart3 className="w-6 h-6" />
          <span>점수 및 순위 확인하기</span>
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};

