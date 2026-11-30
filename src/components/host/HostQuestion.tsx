'use client';

import React, { useEffect } from 'react';
import { QuizQuestion } from '@/types/quiz';
import { OPTION_THEMES, OptionShapeIcon } from '../common/OptionShape';
import { Clock, Users } from 'lucide-react';
import { sounds } from '@/lib/sounds';

interface HostQuestionProps {
  question: QuizQuestion;
  questionIndex: number;
  totalQuestions: number;
  timeRemaining: number;
  answersCount: number;
  totalPlayers: number;
  quizTitle?: string;
  quizCategory?: string;
}

export const HostQuestion: React.FC<HostQuestionProps> = ({
  question,
  questionIndex,
  totalQuestions,
  timeRemaining,
  answersCount,
  totalPlayers,
  quizTitle,
  quizCategory,
}) => {
  useEffect(() => {
    if (timeRemaining <= 5 && timeRemaining > 0) {
      sounds.tick();
    }
  }, [timeRemaining]);

  const progressPercent = (timeRemaining / question.timeLimit) * 100;
  const isUrgent = timeRemaining <= 5;

  return (
    <div className="flex flex-col justify-between min-h-[90vh] py-4 px-4 max-w-6xl mx-auto w-full">
      {/* 상단 정보 바 */}
      <div className="flex items-center justify-between bg-white/80 backdrop-blur-md rounded-2xl p-4 shadow-sm border border-slate-200">
        <div className="flex items-center gap-3">
          <span className="bg-indigo-600 text-white text-sm font-extrabold px-3 py-1.5 rounded-xl">
            Q{questionIndex + 1}
          </span>
          <span className="text-slate-500 font-bold text-sm">
            {questionIndex + 1} / {totalQuestions}
          </span>
          {quizCategory && (
            <span className="bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-black px-2.5 py-1 rounded-lg">
              {quizCategory}
            </span>
          )}
          {question.category && question.category !== quizCategory && (
            <span className="bg-slate-100 text-slate-700 text-xs font-semibold px-2.5 py-1 rounded-lg">
              {question.category}
            </span>
          )}
        </div>

        {/* 타이머 & 응답 수 */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-100 px-3.5 py-1.5 rounded-xl font-bold text-sm text-slate-700">
            <Users className="w-4 h-4 text-indigo-500" />
            <span>응답 {answersCount} / {totalPlayers}명</span>
          </div>

          <div
            className={`flex items-center gap-2 px-4 py-1.5 rounded-xl font-black text-lg transition-colors ${
              isUrgent ? 'bg-red-500 text-white animate-pulse' : 'bg-amber-100 text-amber-900'
            }`}
          >
            <Clock className="w-5 h-5" />
            <span>{timeRemaining}초</span>
          </div>
        </div>
      </div>

      {/* 타이머 프로그레스 바 */}
      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden my-3">
        <div
          className={`h-full transition-all duration-1000 ease-linear ${
            isUrgent ? 'bg-red-500' : 'bg-indigo-600'
          }`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* 중앙 문제 지문 카드 */}
      <div className="my-4 bg-white rounded-3xl p-8 shadow-md border-2 border-slate-100 text-center flex flex-col items-center justify-center min-h-[180px]">
        <h2 className="text-2xl md:text-4xl font-extrabold text-slate-800 leading-snug">
          {question.question}
        </h2>
      </div>

      {/* 하단 4개 보기 카드 그리드 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-2">
        {question.options.map((option) => {
          const theme = OPTION_THEMES[option.id];
          return (
            <div
              key={option.id}
              className={`${theme.bg} ${theme.text} rounded-2xl p-5 md:p-6 shadow-md flex items-center gap-4 border-2 ${theme.border} transition transform hover:scale-[1.01]`}
            >
              <div className="p-3 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                <OptionShapeIcon id={option.id} className="w-8 h-8" />
              </div>
              <span className="text-xl md:text-2xl font-black leading-tight">
                {option.text}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

