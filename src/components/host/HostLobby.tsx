'use client';

import React, { useState, useEffect } from 'react';
import {
  Users,
  Play,
  Sparkles,
  Copy,
  Check,
  QrCode,
  Maximize2,
  X,
  HelpCircle,
  BookOpen,
  FolderCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { GameRoom, QuizQuestion } from '@/types/quiz';
import { Logo } from '../common/Logo';
import { QuizSelectorModal } from './QuizSelectorModal';

interface HostLobbyProps {
  room: GameRoom;
  onStartGame: () => void;
  onChangeQuiz?: (questions: QuizQuestion[], title: string, category: string) => void;
}

export const HostLobby: React.FC<HostLobbyProps> = ({ room, onStartGame, onChangeQuiz }) => {
  const [copied, setCopied] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [joinUrl, setJoinUrl] = useState('');
  const [entryUrl, setEntryUrl] = useState('');

  const players = Object.values(room.players);
  const canStart = players.length > 0;

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const origin = window.location.origin;
      const basePath = window.location.pathname.replace(/\/host\/?$/, '');
      setEntryUrl(`${origin}${basePath}/`);
      setJoinUrl(`${origin}${basePath}/?pin=${room.pin}`);
    }
  }, [room.pin]);

  const copyPin = () => {
    navigator.clipboard.writeText(room.pin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyLink = () => {
    if (joinUrl) {
      navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const currentQuizTitle = room.quizTitle || '머리 톡톡 기본 상식 퀴즈';
  const currentQuizCategory = room.quizCategory || '기본 상식';

  return (
    <div className="flex flex-col items-center justify-between min-h-[90vh] py-4 px-4 max-w-5xl mx-auto w-full">
      {/* 상단 로고 & 헤더 */}
      <div className="w-full flex flex-wrap items-center justify-between border-b pb-4 border-slate-200 gap-3">
        <Logo size="sm" showSlogan={false} />

        <div className="flex items-center gap-3">
          {/* 현재 선택된 카테고리 표시 & 변경 버튼 */}
          <button
            onClick={() => setShowQuizModal(true)}
            className="bg-amber-100 hover:bg-amber-200 text-amber-950 px-4 py-2 rounded-2xl font-black text-xs md:text-sm flex items-center gap-2 border-2 border-amber-300 transition shadow-sm hover:scale-105 active:scale-95"
          >
            <BookOpen className="w-4 h-4 text-amber-700" />
            <span>문제 변경</span>
            <span className="bg-amber-500 text-white text-[11px] px-2 py-0.5 rounded-full font-bold ml-1">
              {room.questions.length}문제
            </span>
          </button>

          <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 text-indigo-700 px-4 py-2 rounded-2xl font-black text-xs md:text-sm shadow-sm">
            <Users className="w-4 h-4" />
            <span>참가 학생: {players.length}명</span>
          </div>
        </div>
      </div>

      {/* ★ 현재 선택된 카테고리 & 퀴즈 세트 안내 알림 바 ★ */}
      <div className="w-full max-w-5xl my-2 bg-gradient-to-r from-amber-50 via-indigo-50 to-emerald-50 rounded-2xl p-3 border-2 border-indigo-200 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-sm">
            <FolderCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider bg-white px-2 py-0.5 rounded-md border border-indigo-200">
                선택된 카테고리: {currentQuizCategory}
              </span>
              <span className="text-xs font-bold text-slate-500">
                총 {room.questions.length}문제 준비됨
              </span>
            </div>
            <p className="text-sm md:text-base font-black text-slate-800 mt-0.5">
              {currentQuizTitle}
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowQuizModal(true)}
          className="text-xs font-extrabold text-indigo-600 hover:text-indigo-800 bg-white hover:bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-200 transition shadow-sm"
        >
          다른 주제 고르기
        </button>
      </div>

      {/* 중앙 PIN & QR 카드 그리드 */}
      <div className="my-4 w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        {/* PIN 번호 & 접속 주소 카드 (7칸) */}
        <div className="md:col-span-7 bg-white rounded-3xl shadow-xl border-4 border-amber-300 p-6 md:p-8 flex flex-col justify-between gap-4">
          <div>
            <span className="text-slate-500 font-extrabold text-sm md:text-base">
              게임 참가 PIN 번호
            </span>
            <div className="flex items-center gap-4 my-2">
              <span className="text-6xl sm:text-7xl md:text-8xl font-black tracking-widest text-indigo-900 font-mono select-all leading-none">
                {room.pin}
              </span>
              <button
                onClick={copyPin}
                title="PIN 번호 복사"
                className="p-3.5 bg-slate-100 hover:bg-slate-200 rounded-2xl transition active:scale-95 text-slate-600 shrink-0"
              >
                {copied ? <Check className="w-6 h-6 text-emerald-600" /> : <Copy className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* 퀴즈 참가 주소 크게 표시 */}
          <div className="bg-indigo-50 rounded-2xl p-4 border-2 border-indigo-200 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs md:text-sm font-extrabold text-indigo-600">
                🌐 퀴즈 참가 주소 (브라우저에 직접 입력)
              </span>
              <button
                onClick={copyLink}
                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition"
              >
                {copied ? '복사됨!' : '초대 링크 복사'}
              </button>
            </div>
            <p className="text-base sm:text-xl md:text-2xl font-black text-indigo-950 font-mono break-all select-all leading-snug">
              {entryUrl}
            </p>
          </div>
        </div>

        {/* QR 코드 카드 (5칸) */}
        <div className="md:col-span-5 bg-white rounded-3xl shadow-xl border-4 border-indigo-300 p-6 flex flex-col items-center justify-center text-center relative group">
          <div className="flex items-center gap-2 text-indigo-700 font-black text-sm md:text-base mb-3">
            <QrCode className="w-5 h-5" />
            <span>QR 코드로 즉시 입장</span>
          </div>

          <div
            onClick={() => setShowQrModal(true)}
            className="cursor-pointer bg-slate-50 p-4 rounded-3xl border-2 border-indigo-100 hover:border-indigo-400 transition shadow-sm relative group"
            title="클릭하여 QR 코드 크게 보기"
          >
            {joinUrl && (
              <QRCodeSVG
                value={joinUrl}
                size={190}
                level="M"
                includeMargin={false}
              />
            )}
            <div className="absolute inset-0 bg-indigo-950/20 rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
              <Maximize2 className="w-8 h-8 text-white drop-shadow" />
            </div>
          </div>

          <button
            onClick={() => setShowQrModal(true)}
            className="mt-3 text-sm font-extrabold text-indigo-600 hover:underline flex items-center gap-1.5"
          >
            <Maximize2 className="w-4 h-4" />
            <span>더 크게 보기</span>
          </button>
        </div>
      </div>

      {/* 실시간 학생 명단 */}
      <div className="w-full flex-1 flex flex-col items-center justify-center my-3">
        <div className="text-center mb-3">
          <h3 className="text-base font-bold text-slate-700 flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
            대기실 친구들 ({players.length}명)
          </h3>
        </div>

        {players.length === 0 ? (
          <div className="bg-white/60 backdrop-blur-sm rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center max-w-md w-full">
            <p className="text-4xl animate-bounce-soft mb-2">🙋‍♂️</p>
            <p className="font-bold text-slate-600 text-sm">학생들의 입장을 기다리고 있어요...</p>
            <p className="text-xs text-slate-400 mt-1">카메라로 QR을 비추거나 PIN을 입력하면 자동으로 나타나요!</p>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2.5 max-h-40 overflow-y-auto p-2 w-full">
            {players.map((player) => (
              <div
                key={player.id}
                className="animate-pop flex items-center gap-2 bg-white border-2 border-slate-200 px-3.5 py-2 rounded-2xl shadow-sm hover:shadow transition"
              >
                <span className="text-2xl">{player.avatar}</span>
                <span className="font-extrabold text-slate-800 text-sm">{player.nickname}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 하단 시작 버튼 */}
      <div className="w-full max-w-md pt-2">
        <button
          onClick={onStartGame}
          disabled={!canStart}
          className={`w-full py-3.5 px-8 rounded-2xl font-black text-xl flex items-center justify-center gap-3 transition-all ${
            canStart
              ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-200 btn-3d'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Play className="w-6 h-6 fill-current" />
          {canStart ? '퀴즈 시작하기!' : '학생이 입장하면 시작할 수 있어요'}
        </button>
      </div>

      {/* 퀴즈 선택 모달 */}
      {showQuizModal && (
        <QuizSelectorModal
          currentTitle={room.quizTitle}
          currentQuestionsCount={room.questions.length}
          onSelectQuiz={(newQuestions, title, category) => {
            if (onChangeQuiz) {
              onChangeQuiz(newQuestions, title, category);
            }
          }}
          onClose={() => setShowQuizModal(false)}
        />
      )}

      {/* QR 코드 대형 확대 모달 */}
      {showQrModal && (
        <div
          className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-pop"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="bg-white rounded-3xl p-8 max-w-xl w-full text-center relative shadow-2xl border-4 border-indigo-400"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
            >
              <X className="w-6 h-6" />
            </button>

            <h3 className="text-2xl md:text-3xl font-black text-slate-800 mb-1">
              카메라로 찍어서 바로 입장! 📱
            </h3>
            <p className="text-slate-500 text-sm font-bold mb-5">
              휴대폰 기본 카메라 앱으로 비추면 바로 연결돼요!
            </p>

            <div className="bg-slate-50 p-6 rounded-3xl border-4 border-indigo-100 inline-block shadow-inner mb-5">
              {joinUrl && (
                <QRCodeSVG
                  value={joinUrl}
                  size={320}
                  level="Q"
                  includeMargin={true}
                />
              )}
            </div>

            <div className="mb-4">
              <span className="text-xs font-extrabold text-slate-500 block mb-1">게임 참가 PIN</span>
              <span className="text-5xl font-black tracking-widest text-indigo-900 font-mono">
                {room.pin}
              </span>
            </div>

            <div className="bg-indigo-50 rounded-2xl p-3.5 border border-indigo-200 flex items-center justify-between gap-2 text-indigo-900">
              <span className="text-sm md:text-base font-mono font-black break-all text-left">{entryUrl}</span>
              <button
                onClick={copyLink}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shrink-0"
              >
                {copied ? '복사됨!' : '링크 복사'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
