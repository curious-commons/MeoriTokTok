'use client';

import React from 'react';
import { Triangle, Square, Star, Circle } from 'lucide-react';

export interface OptionTheme {
  bg: string;
  hoverBg: string;
  border: string;
  text: string;
  shapeName: string;
}

export const OPTION_THEMES: Record<number, OptionTheme> = {
  0: {
    bg: 'bg-red-500',
    hoverBg: 'hover:bg-red-600 active:bg-red-700',
    border: 'border-red-600',
    text: 'text-white',
    shapeName: '세모',
  },
  1: {
    bg: 'bg-blue-500',
    hoverBg: 'hover:bg-blue-600 active:bg-blue-700',
    border: 'border-blue-600',
    text: 'text-white',
    shapeName: '네모',
  },
  2: {
    bg: 'bg-amber-400',
    hoverBg: 'hover:bg-amber-500 active:bg-amber-600',
    border: 'border-amber-500',
    text: 'text-amber-950',
    shapeName: '별',
  },
  3: {
    bg: 'bg-emerald-500',
    hoverBg: 'hover:bg-emerald-600 active:bg-emerald-700',
    border: 'border-emerald-600',
    text: 'text-white',
    shapeName: '동그라미',
  },
};

export const OptionShapeIcon: React.FC<{ id: number; className?: string }> = ({ id, className = 'w-7 h-7' }) => {
  switch (id) {
    case 0:
      return <Triangle className={`${className} fill-current`} />;
    case 1:
      return <Square className={`${className} fill-current`} />;
    case 2:
      return <Star className={`${className} fill-current`} />;
    case 3:
      return <Circle className={`${className} fill-current`} />;
    default:
      return null;
  }
};

