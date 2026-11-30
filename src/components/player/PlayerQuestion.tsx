'use client';

import React from 'react';
import { QuizQuestion } from '@/types/quiz';
import { OPTION_THEMES, OptionShapeIcon } from '../common/OptionShape';

interface PlayerQuestionProps {
  question: Omit<QuizQuestion, 'correctOptionId'> | null;
  questionIndex: number;
  totalQuestions: number;
  onSelectOption: (optionId: number) => void;
  disabled: boolean;
  selectedOptionId: number | null;
}

export const PlayerQuestion: React.FC<PlayerQuestionProps> = ({
  question,
  questionIndex,
  totalQuestions,
  onSelectOption,
  disabled,
  selectedOptionId,
}) => {
  const handleSelect = (id: number) => {
    if (disabled) return;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(50);
    }
    onSelectOption(id);
  };

  return (
    <div className="fixed inset-0 p-3 pt-14 pb-4 flex flex-col justify-between bg-slate-900 select-none z-0">
      {/* 상단 미니 진행 바 */}
      <div className="flex items-center justify-between bg-slate-800/90 text-white px-4 py-2 rounded-2xl border border-slate-700 shadow-md mb-2">
        <span className="text-xs font-black text-amber-400">
          제 {questionIndex + 1} / {totalQuestions} 번 문제
        </span>
        <span className="text-xs font-bold text-slate-300">
          알맞은 정답 블록을 터치하세요! 👆
        </span>
      </div>

      {/* 2x2 반응형 4색 실제 정답 텍스트 터치 패드 */}
      <div className="grid grid-cols-2 grid-rows-2 gap-3 flex-1 w-full h-full">
        {[0, 1, 2, 3].map((id) => {
          const theme = OPTION_THEMES[id];
          const isSelected = selectedOptionId === id;
          const optionData = question?.options?.find((o) => o.id === id);
          const optionText = optionData?.text;
          const isHidden = optionText === '-';

          if (isHidden) return null;

          return (
            <button
              key={id}
              disabled={disabled}
              onClick={() => handleSelect(id)}
              className={`${theme.bg} ${theme.hoverBg} ${theme.text} rounded-3xl p-4 flex flex-col items-center justify-center text-center transition-all duration-100 transform active:scale-95 shadow-xl border-4 ${theme.border} ${
                disabled && !isSelected ? 'opacity-30' : ''
              } ${isSelected ? 'ring-8 ring-white scale-95 shadow-2xl' : ''}`}
            >
              {/* 상단 미니 도형 아이콘 */}
              <div className="bg-white/20 p-2.5 md:p-3.5 rounded-2xl mb-2 flex items-center justify-center shadow-inner shrink-0">
                <OptionShapeIcon id={id} className="w-8 h-8 md:w-11 md:h-11 drop-shadow" />
              </div>

              {/* 실제 보기 정답 텍스트 */}
              <span className="text-lg md:text-2xl font-black leading-snug drop-shadow-sm px-2 line-clamp-3">
                {optionText || theme.shapeName}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
