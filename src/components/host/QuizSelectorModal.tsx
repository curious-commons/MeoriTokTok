'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PRESET_QUIZ_SETS, QuizSet } from '@/lib/mockData';
import { QuizQuestion } from '@/types/quiz';
import { getMyQuizList, generateRandomQuiz, SavedQuizItem } from '@/lib/quizStorage';
import {
  X,
  Check,
  PenSquare,
  BookOpen,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Edit3,
  Copy,
  Layers,
} from 'lucide-react';
import { sounds } from '@/lib/sounds';

interface QuizSelectorModalProps {
  currentTitle?: string;
  currentQuestionsCount: number;
  onSelectQuiz: (questions: QuizQuestion[], title: string, category: string) => void;
  onClose: () => void;
}

export const QuizSelectorModal: React.FC<QuizSelectorModalProps> = ({
  currentTitle,
  currentQuestionsCount,
  onSelectQuiz,
  onClose,
}) => {
  const router = useRouter();
  const [myCustomList, setMyCustomList] = useState<SavedQuizItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'custom' | 'preset'>('all');
  const [previewId, setPreviewId] = useState<string | null>(null);

  useEffect(() => {
    setMyCustomList(getMyQuizList());
  }, []);

  const handleSelect = (questions: QuizQuestion[], title: string, category: string) => {
    sounds.tick();
    onSelectQuiz(questions, title, category);
    onClose();
  };

  const handleGoToDashboard = () => {
    sounds.tick();
    router.push('/dashboard');
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-pop"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl p-6 md:p-8 max-w-2xl w-full relative shadow-2xl border-4 border-indigo-400 max-h-[90vh] flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
        >
          <X className="w-6 h-6" />
        </button>

        {/* 모달 상단 헤더 */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold border border-indigo-200">
              <BookOpen className="w-3.5 h-3.5" />
              <span>선생님 퀴즈 선택 라이브러리</span>
            </span>
          </div>

          <h3 className="text-2xl font-black text-slate-800">
            진행할 퀴즈를 선택하세요! 🎯
          </h3>
          <p className="text-xs font-semibold text-slate-400 mt-0.5">
            원하는 테마 카드를 클릭하면 실시간으로 문제가 즉시 변경됩니다.
          </p>

          {/* 서브 필터 탭 */}
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                filter === 'all'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              전체 보기 ({myCustomList.length + PRESET_QUIZ_SETS.length})
            </button>
            <button
              onClick={() => setFilter('custom')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                filter === 'custom'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              ✏️ 내가 만든 문제 ({myCustomList.length})
            </button>
            <button
              onClick={() => setFilter('preset')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                filter === 'preset'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              📚 추천 10대 카테고리 ({PRESET_QUIZ_SETS.length})
            </button>
            <button
              onClick={() => {
                const randomQuiz = generateRandomQuiz(10);
                handleSelect(randomQuiz.questions, randomQuiz.title, randomQuiz.category);
              }}
              className="px-3 py-1 rounded-xl text-xs font-black transition bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm hover:scale-105 active:scale-95 flex items-center gap-1"
            >
              <span>🎲 무작위 10문제 바로 뽑기</span>
            </button>
          </div>
        </div>

        {/* 퀴즈 목록 스크롤 영역 */}
        <div className="space-y-2.5 overflow-y-auto max-h-[50vh] pr-1.5 py-1">
          {/* 1. 내가 만든 문제들 */}
          {(filter === 'all' || filter === 'custom') &&
            myCustomList.map((quiz) => {
              const isSelected = currentTitle === quiz.title;
              const isPreviewOpen = previewId === quiz.id;

              return (
                <div
                  key={quiz.id}
                  className={`p-3.5 rounded-2xl border-2 transition flex flex-col justify-between shadow-sm hover:shadow ${
                    isSelected
                      ? 'border-amber-500 bg-amber-50/70'
                      : 'border-slate-200 bg-white hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div
                      onClick={() => handleSelect(quiz.questions, quiz.title, quiz.category)}
                      className="flex items-center gap-3 cursor-pointer flex-1"
                    >
                      <span className="text-2xl p-2 bg-amber-100 rounded-xl">✏️</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-slate-800 text-sm md:text-base">
                            {quiz.title}
                          </span>
                          <span className="bg-amber-200 text-amber-900 text-[10px] font-black px-2 py-0.5 rounded-full">
                            내 퀴즈
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-semibold mt-0.5">
                          {quiz.category} • 총 {quiz.questions.length}문제
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPreviewId(isPreviewOpen ? null : quiz.id)}
                        className="text-xs font-bold text-slate-400 hover:text-slate-700 p-1"
                        title="문제 목록 미리보기"
                      >
                        {isPreviewOpen ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>

                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 text-xs font-black text-amber-900 bg-amber-200 px-3 py-1.5 rounded-xl border border-amber-300">
                          <Check className="w-3.5 h-3.5" /> 선택됨
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSelect(quiz.questions, quiz.title, quiz.category)}
                          className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-black transition btn-3d"
                        >
                          선택
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 문제 미리보기 아코디언 */}
                  {isPreviewOpen && (
                    <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-200 max-h-36 overflow-y-auto space-y-1 text-xs animate-pop">
                      {quiz.questions.map((q, idx) => (
                        <div key={q.id} className="flex items-start gap-1 text-slate-600">
                          <span className="font-bold text-amber-600 shrink-0">Q{idx + 1}.</span>
                          <span className="truncate">{q.question}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

          {/* 2. 추천 10대 프리셋 퀴즈들 */}
          {(filter === 'all' || filter === 'preset') &&
            PRESET_QUIZ_SETS.map((quiz, index) => {
              const isSelected = currentTitle === quiz.title;
              const isPreviewOpen = previewId === quiz.id;

              return (
                <div
                  key={quiz.id}
                  className={`p-3.5 rounded-2xl border-2 transition flex flex-col justify-between shadow-sm hover:shadow ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/80'
                      : 'border-slate-200 bg-white hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div
                      onClick={() => handleSelect(quiz.questions, quiz.title, quiz.category)}
                      className="flex items-center gap-3 cursor-pointer flex-1"
                    >
                      <span className="text-2xl p-2 bg-slate-100 rounded-xl">{quiz.icon}</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-indigo-600">
                            #{index + 1}
                          </span>
                          <span className="font-black text-slate-800 text-sm md:text-base">
                            {quiz.title}
                          </span>
                          <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-slate-200">
                            {quiz.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium mt-0.5 line-clamp-1">
                          {quiz.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPreviewId(isPreviewOpen ? null : quiz.id)}
                        className="text-xs font-bold text-slate-400 hover:text-slate-700 p-1"
                        title="문제 목록 미리보기"
                      >
                        {isPreviewOpen ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>

                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 text-xs font-black text-indigo-700 bg-indigo-100 px-3 py-1.5 rounded-xl border border-indigo-200">
                          <Check className="w-3.5 h-3.5" /> 선택됨
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSelect(quiz.questions, quiz.title, quiz.category)}
                          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition btn-3d"
                        >
                          선택
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 문제 미리보기 아코디언 */}
                  {isPreviewOpen && (
                    <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-200 max-h-36 overflow-y-auto space-y-1 text-xs animate-pop">
                      {quiz.questions.map((q, idx) => (
                        <div key={q.id} className="flex items-start gap-1 text-slate-600">
                          <span className="font-bold text-indigo-600 shrink-0">Q{idx + 1}.</span>
                          <span className="truncate">{q.question}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
        </div>

        {/* 하단 대시보드 스튜디오 바로가기 */}
        <div className="pt-3 border-t border-slate-100 mt-3 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-500">
            문제를 직접 수정하거나 새로운 퀴즈를 만들고 싶으신가요?
          </span>
          <button
            onClick={handleGoToDashboard}
            className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 text-white rounded-xl text-xs font-black transition btn-3d shadow-md"
          >
            <PenSquare className="w-3.5 h-3.5" />
            <span>선생님 대시보드로 이동</span>
          </button>
        </div>
      </div>
    </div>
  );
};
