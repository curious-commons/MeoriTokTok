'use client';

import React from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { OPTION_THEMES, OptionShapeIcon } from '../common/OptionShape';

interface PlayerSubmittedProps {
  selectedOptionId: number;
  selectedOptionText?: string;
}

export const PlayerSubmitted: React.FC<PlayerSubmittedProps> = ({
  selectedOptionId,
  selectedOptionText,
}) => {
  const theme = OPTION_THEMES[selectedOptionId];

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] text-center px-4">
      <div className="bg-white rounded-3xl p-8 shadow-xl border-4 border-slate-100 max-w-sm w-full animate-pop">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <h2 className="text-2xl font-black text-slate-800 mb-2">답안 제출 완료!</h2>
        <p className="text-slate-500 font-bold text-sm mb-4">내가 선택한 답안</p>

        {theme && (
          <div className={`${theme.bg} ${theme.text} rounded-2xl p-4 flex flex-col items-center justify-center gap-2 shadow-md mb-6`}>
            <div className="flex items-center gap-2">
              <OptionShapeIcon id={selectedOptionId} className="w-6 h-6" />
              <span className="text-xs font-bold opacity-80">{theme.shapeName}</span>
            </div>
            {selectedOptionText && (
              <span className="text-xl font-black">{selectedOptionText}</span>
            )}
          </div>
        )}

        <div className="flex items-center justify-center gap-2 text-slate-400 font-semibold text-xs">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
          <span>다른 친구들의 답변을 기다리고 있어요...</span>
        </div>
      </div>
    </div>
  );
};
