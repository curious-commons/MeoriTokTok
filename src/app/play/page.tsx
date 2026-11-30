'use client';

import React, { useEffect, useState, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getSocket } from '@/lib/socketClient';
import { GameStatus, Player } from '@/types/quiz';
import { PlayerLobby } from '@/components/player/PlayerLobby';
import { PlayerGetReady } from '@/components/player/PlayerGetReady';
import { PlayerQuestion } from '@/components/player/PlayerQuestion';
import { PlayerSubmitted } from '@/components/player/PlayerSubmitted';
import { PlayerResult } from '@/components/player/PlayerResult';
import { PlayerGameOver } from '@/components/player/PlayerGameOver';
import { SoundToggle } from '@/components/common/SoundToggle';
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react';

function PlayContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const socketRef = useRef(getSocket());

  const pin = searchParams.get('pin') || '';
  const nickname = searchParams.get('nickname') || '';
  const avatar = searchParams.get('avatar') || '🐶';

  const [player, setPlayer] = useState<Player | null>(null);
  const [gameStatus, setGameStatus] = useState<GameStatus>('LOBBY');
  const [countdown, setCountdown] = useState(3);
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(3);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 라운드 결과 상태
  const [roundResult, setRoundResult] = useState<{
    isCorrect: boolean;
    earnedScore: number;
    totalScore: number;
    streak: number;
    rank: number;
    totalPlayers: number;
  } | null>(null);

  // 최종 게임 결과
  const [podium, setPodium] = useState<Array<{
    rank: number;
    nickname: string;
    avatar: string;
    score: number;
  }>>([]);
  const isJoiningRef = useRef(false);

  useEffect(() => {
    if (!pin || !nickname) {
      setErrorMsg('참가 정보(PIN, 닉네임)가 올바르지 않습니다.');
      setIsLoading(false);
      return;
    }

    const socket = socketRef.current;

    // 1. 방 입장 요청 (중복 방지 플래그 적용)
    const emitJoin = () => {
      if (isJoiningRef.current) return;
      isJoiningRef.current = true;

      socket.emit('join-room', { pin, nickname, avatar }, (res) => {
        setIsLoading(false);
        if (res.success && res.player) {
          setPlayer(res.player);
          setErrorMsg(null);
          // 룸 정보가 있으면 즉시 초기 상태 동기화
          if (res.room) {
            if (res.room.status) {
              setGameStatus(res.room.status);
            }
            if (res.room.currentQuestionIndex !== undefined) {
              setQuestionIndex(res.room.currentQuestionIndex);
            }
            if (res.room.questions && res.room.currentQuestionIndex !== undefined) {
              setTotalQuestions(res.room.questions.length);
              const q = res.room.questions[res.room.currentQuestionIndex];
              if (q) setCurrentQuestion(q);
            }
          }
        } else {
          setErrorMsg(res.error || '방에 입장할 수 없습니다.');
          isJoiningRef.current = false;
        }
      });
    };

    if (socket.connected) {
      emitJoin();
    } else {
      socket.once('connect', () => {
        emitJoin();
      });
    }

    // 2. 룸 상태 실시간 2중 동기화 (Fail-safe)
    const handleRoomUpdated = (updatedRoom: any) => {
      if (!updatedRoom) return;
      if (updatedRoom.status) {
        setGameStatus(updatedRoom.status);
      }
      if (updatedRoom.currentQuestionIndex !== undefined) {
        setQuestionIndex(updatedRoom.currentQuestionIndex);
      }
      if (updatedRoom.questions) {
        setTotalQuestions(updatedRoom.questions.length);
        const q = updatedRoom.questions[updatedRoom.currentQuestionIndex];
        if (q) setCurrentQuestion(q);
      }
    };

    socket.on('room-updated', handleRoomUpdated);

    // 3. 상태 변경 이벤트
    socket.on('game-status-changed', ({ status, countdown: count, currentQuestionIndex: qIdx, totalQuestions: totalQ }) => {
      setGameStatus(status);
      if (count !== undefined) {
        setCountdown(count);
      }
      if (qIdx !== undefined) {
        setQuestionIndex(qIdx);
      }
      if (totalQ !== undefined) {
        setTotalQuestions(totalQ);
      }
      if (status === 'QUESTION_ACTIVE') {
        setIsSubmitted(false);
        setSelectedOptionId(null);
        setRoundResult(null);
      }
    });

    // 4. 문제 시작 (데이터 수신)
    socket.on('question-active', (data: any) => {
      setGameStatus('QUESTION_ACTIVE');
      setSelectedOptionId(null);
      setIsSubmitted(false);
      setRoundResult(null);
      if (data) {
        if (data.question) setCurrentQuestion(data.question);
        if (data.questionIndex !== undefined) setQuestionIndex(data.questionIndex);
        if (data.totalQuestions !== undefined) setTotalQuestions(data.totalQuestions);
      }
    });

    // 4. 내 결과 수신
    socket.on('my-answer-result', (result) => {
      setRoundResult(result);
      setPlayer((prev) => (prev ? { ...prev, score: result.totalScore, streak: result.streak } : null));
    });

    // 5. 라운드 종료
    socket.on('round-ended', () => {
      setGameStatus('TIME_UP');
    });

    // 6. 게임 종료
    socket.on('game-over', ({ podium: podiumList }) => {
      setPodium(podiumList);
      setGameStatus('GAME_OVER');
    });

    // 7. 에러 메시지
    socket.on('error-message', ({ message }) => {
      alert(message);
      router.push('/');
    });

    return () => {
      socket.off('room-updated', handleRoomUpdated);
      socket.off('game-status-changed');
      socket.off('question-active');
      socket.off('my-answer-result');
      socket.off('round-ended');
      socket.off('game-over');
      socket.off('error-message');
    };
  }, [pin, nickname, avatar, router]);

  // 답안 제출 핸들러
  const handleSelectOption = (optionId: number) => {
    if (isSubmitted || !player) return;

    setSelectedOptionId(optionId);
    setIsSubmitted(true);

    socketRef.current.emit('submit-answer', { pin, optionId }, (res) => {
      if (!res.success) {
        console.warn(res.message);
      }
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <Loader2 className="w-12 h-12 text-amber-500 animate-spin mb-4" />
        <p className="text-xl font-bold text-slate-700">교실 방에 연결 중이에요...</p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
        <div className="bg-white rounded-3xl p-8 shadow-xl border-4 border-red-200 max-w-sm w-full animate-pop">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-black text-slate-800 mb-2">입장 실패</h2>
          <p className="text-slate-600 font-bold text-sm mb-6">{errorMsg}</p>
          <button
            onClick={() => router.push('/')}
            className="w-full py-3.5 bg-slate-800 hover:bg-slate-900 text-white rounded-2xl font-bold text-base transition flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>홈으로 돌아가기</span>
          </button>
        </div>
      </div>
    );
  }

  if (!player) return null;

  return (
    <div className="min-h-screen flex flex-col justify-between p-3 select-none">
      {/* 상단 미니 바 (게임 중에는 방해되지 않도록 최소화) */}
      <header className="w-full flex items-center justify-between px-2 py-1 z-10">
        <div className="flex items-center gap-2 bg-white/80 backdrop-blur-md px-3 py-1 rounded-full border border-slate-200 text-xs font-black text-slate-700 shadow-sm">
          <span>{player.avatar}</span>
          <span>{player.nickname}</span>
          <span className="text-indigo-600 ml-1">({player.score.toLocaleString()}점)</span>
        </div>
        <SoundToggle />
      </header>

      {/* 상태별 화면 */}
      <main className="flex-1 flex flex-col justify-center">
        {gameStatus === 'LOBBY' && <PlayerLobby player={player} />}

        {gameStatus === 'GET_READY' && <PlayerGetReady countdown={countdown} />}

        {gameStatus === 'QUESTION_ACTIVE' && !isSubmitted && (
          <PlayerQuestion
            question={currentQuestion}
            questionIndex={questionIndex}
            totalQuestions={totalQuestions}
            onSelectOption={handleSelectOption}
            disabled={isSubmitted}
            selectedOptionId={selectedOptionId}
          />
        )}

        {gameStatus === 'QUESTION_ACTIVE' && isSubmitted && selectedOptionId !== null && (
          <PlayerSubmitted
            selectedOptionId={selectedOptionId}
            selectedOptionText={currentQuestion?.options?.find((o: any) => o.id === selectedOptionId)?.text}
          />
        )}

        {(gameStatus === 'TIME_UP' || gameStatus === 'ROUND_RESULT') && roundResult && (
          <PlayerResult
            isCorrect={roundResult.isCorrect}
            earnedScore={roundResult.earnedScore}
            totalScore={roundResult.totalScore}
            streak={roundResult.streak}
            rank={roundResult.rank}
            totalPlayers={roundResult.totalPlayers}
          />
        )}

        {gameStatus === 'GAME_OVER' && (
          <PlayerGameOver player={player} podium={podium} />
        )}
      </main>
    </div>
  );
}

export default function PlayPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-10 h-10 text-amber-500 animate-spin" />
        </div>
      }
    >
      <PlayContent />
    </Suspense>
  );
}

