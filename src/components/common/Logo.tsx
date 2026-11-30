'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSlogan?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', showSlogan = true }) => {
  const sizeClasses = {
    sm: 'text-2xl',
    md: 'text-4xl',
    lg: 'text-5xl md:text-6xl',
  };

  return (
    <div className="flex flex-col items-center select-none text-center">
      <div className="inline-flex items-center gap-2 font-black tracking-tight drop-shadow-sm">
        <span className="text-3xl md:text-4xl animate-bounce-soft">🎈</span>
        <span className={`${sizeClasses[size]} font-extrabold bg-gradient-to-r from-red-500 via-amber-500 to-blue-600 bg-clip-text text-transparent`}>
          머리 톡톡
        </span>
        <span className="text-sm md:text-base font-bold text-amber-500 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-200 shadow-sm flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" style={{ animationDuration: '4s' }} />
          TokTok
        </span>
      </div>
      {showSlogan && (
        <p className="mt-1.5 text-xs md:text-sm font-semibold text-slate-500">
          생각주머니를 톡톡 두드려 깨우는 교실 퀴즈 놀이터 ✨
        </p>
      )}
    </div>
  );
};

