'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket, resetSocket } from '@/lib/socketClient';
import { saveFirebaseConfig } from '@/lib/firebaseConfig';
import { GameRoom, GameStatus, QuizQuestion } from '@/types/quiz';
import { HostLobby } from '@/components/host/HostLobby';
import { HostGetReady } from '@/components/host/HostGetReady';
import { HostQuestion } from '@/components/host/HostQuestion';
import { HostTimeUp } from '@/components/host/HostTimeUp';
import { HostRoundResult } from '@/components/host/HostRoundResult';
import { HostGameOver } from '@/components/host/HostGameOver';
import { SoundToggle } from '@/components/common/SoundToggle';
import { TeacherAuthGuard } from '@/components/common/TeacherAuthGuard';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { getActiveQuiz, setActiveQuiz } from '@/lib/quizStorage';

function HostContent() {
  const router = useRouter();
  const socketRef = useRef(getSocket());
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [countdown, setCountdown] = useState(3);
  const [leaderboard, setLeaderboard] = useState<Array<{
    id: string;
    nickname: string;
    avatar: string;
    score: number;
    streak: number;
  }>>([]);
  const [podium, setPodium] = useState<Array<{
    rank: number;
    nickname: string;
    avatar: string;
    score: number;
  }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsFirebaseSetup, setNeedsFirebaseSetup] = useState(false);
  const [fbDbUrl, setFbDbUrl] = useState('');
  const [fbApiKey, setFbApiKey] = useState('');
  const [fbProjectId, setFbProjectId] = useState('');
  const isCreatingRef = useRef(false);

  // 방 생성 함수
  const initRoom = () => {
    if (isCreatingRef.current) return;
    isCreatingRef.current = true;
    setIsLoading(true);
    setErrorMsg(null);
    setNeedsFirebaseSetup(false);

    const socket = socketRef.current;

    const emitCreate = () => {
      // 1순위: 현재 활성화된 퀴즈 정보 가져오기
      const active = getActiveQuiz();

      socket.emit(
        'create-room',
        {
          questions: active.questions,
          quizTitle: active.title,
          quizCategory: active.category,
        },
        (res) => {
          if (res.success && res.room) {
            console.log('Room created with PIN:', res.pin, 'Quiz:', res.room.quizTitle);
            setRoom(res.room);
            setErrorMsg(null);
          } else if (res.error === 'FIREBASE_NOT_CONFIGURED') {
            setNeedsFirebaseSetup(true);
            setErrorMsg('Firebase 실시간 데이터베이스 설정이 필요합니다.');
            isCreatingRef.current = false;
          } else {
            setErrorMsg(res.error || '방을 생성할 수 없습니다.');
            isCreatingRef.current = false;
          }
          setIsLoading(false);
        }
      );
    };

    if (socket.connected) {
      emitCreate();
    } else {
      socket.once('connect', () => {
        emitCreate();
      });
    }
  };

  useEffect(() => {
    const socket = socketRef.current;
    initRoom();

    // 룸 동기화 이벤트
    socket.on('room-updated', (updatedRoom: GameRoom) => {
      setRoom({ ...updatedRoom });
    });

    // 게임 상태 전환 이벤트
    socket.on('game-status-changed', ({ status, countdown: count }) => {
      if (count !== undefined) {
        setCountdown(count);
      }
      setRoom((prev) => (prev ? { ...prev, status } : null));
    });

    // 타이머 틱
    socket.on('timer-tick', ({ remaining }) => {
      setRoom((prev) => (prev ? { ...prev, timeRemaining: remaining } : null));
    });

    // 라운드 종료
    socket.on('round-ended', ({ distribution, leaderboard: board }) => {
      setLeaderboard(board);
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              status: 'TIME_UP',
              answerDistribution: distribution,
            }
          : null
      );
    });

    // 최종 게임 종료
    socket.on('game-over', ({ podium: podiumList }) => {
      setPodium(podiumList);
      setRoom((prev) => (prev ? { ...prev, status: 'GAME_OVER' } : null));
    });

    return () => {
      socket.off('room-updated');
      socket.off('game-status-changed');
      socket.off('timer-tick');
      socket.off('round-ended');
      socket.off('game-over');
    };
  }, []);

  // 호스트 액션 핸들러
  const handleStartGame = () => {
    if (!room) return;
    socketRef.current.emit('start-game', { pin: room.pin });
  };

  const handleChangeQuiz = (newQuestions: QuizQuestion[], title: string, category: string) => {
    if (!room) return;
    // 활성 퀴즈 설정 보존
    setActiveQuiz({ title, category, questions: newQuestions });

    socketRef.current.emit(
      'change-quiz',
      { pin: room.pin, questions: newQuestions, quizTitle: title, quizCategory: category },
      (res) => {
        if (res && !res.success) {
          alert(res.error || '문제 변경에 실패했습니다.');
        }
      }
    );
  };

  const handleShowResult = () => {
    if (!room) return;
    socketRef.current.emit('show-result', { pin: room.pin });
  };

  const handleNextQuestion = () => {
    if (!room) return;
    socketRef.current.emit('next-question', { pin: room.pin });
  };

  const handleRestart = () => {
    if (room) {
      // 현재 사용했던 문제를 그대로 활성 퀴즈로 저장하고 재시작
      setActiveQuiz({
        title: room.quizTitle || '머리 톡톡 퀴즈',
        category: room.quizCategory || '학급 맞춤',
        questions: room.questions,
      });
    }
    window.location.reload();
  };

  const handleSaveFirebaseSetup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbDbUrl.trim()) return;
    saveFirebaseConfig({
      databaseURL: fbDbUrl.trim(),
      apiKey: fbApiKey.trim() || 'demo-key',
      projectId: fbProjectId.trim() || 'meori-toktok',
    });
    resetSocket();
    socketRef.current = getSocket();
    window.location.reload();
  };

  if (needsFirebaseSetup) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border-4 border-amber-300 max-w-lg w-full animate-pop">
          <p className="text-4xl mb-2 text-center">🔥</p>
          <h2 className="text-2xl font-black text-slate-800 mb-2 text-center">
            Firebase 서버리스 연동 필요
          </h2>
          <p className="text-slate-600 font-medium text-sm mb-5 text-center leading-relaxed">
            GitHub Pages에서 실시간 퀴즈를 진행하려면 무료 <strong>Firebase Realtime Database</strong> 주소가 필요합니다.
            <br />
            <span className="text-xs text-slate-500">
              (학생 기기에서도 자동 접속되게 하려면 GitHub 저장소 Variables에 등록해주세요)
            </span>
          </p>
          <form onSubmit={handleSaveFirebaseSetup} className="space-y-3 text-left">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Database URL (필수)
              </label>
              <input
                type="url"
                required
                value={fbDbUrl}
                onChange={(e) => setFbDbUrl(e.target.value)}
                placeholder="https://your-project-default-rtdb.firebaseio.com"
                className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none text-sm font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Project ID (선택)
                </label>
                <input
                  type="text"
                  value={fbProjectId}
                  onChange={(e) => setFbProjectId(e.target.value)}
                  placeholder="your-project-id"
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  API Key (선택)
                </label>
                <input
                  type="text"
                  value={fbApiKey}
                  onChange={(e) => setFbApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none text-sm font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-base transition btn-3d shadow-indigo-100 mt-2"
            >
              저장하고 방 만들기
            </button>
          </form>
          <button
            onClick={() => router.push('/')}
            className="w-full mt-3 py-2.5 text-slate-500 hover:text-slate-800 text-xs font-bold transition"
          >
            홈으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
        <div className="bg-white rounded-3xl p-8 shadow-xl border-4 border-red-200 max-w-sm w-full animate-pop">
          <p className="text-4xl mb-3">⚠️</p>
          <h2 className="text-2xl font-black text-slate-800 mb-2">방 생성 실패</h2>
          <p className="text-slate-600 font-bold text-sm mb-6">{errorMsg}</p>
          <button
            onClick={() => {
              isCreatingRef.current = false;
              initRoom();
            }}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-base transition btn-3d shadow-indigo-100"
          >
            다시 시도하기
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || !room) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mb-4" />
        <p className="text-xl font-bold text-slate-700">새 퀴즈 방을 준비하고 있어요...</p>
      </div>
    );
  }

  const currentQuestion = room.questions[room.currentQuestionIndex];
  const isLastQuestion = room.currentQuestionIndex >= room.questions.length - 1;
  const totalPlayers = Object.keys(room.players).length;

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 md:p-6">
      {/* 상단 컨트롤 바 */}
      <header className="w-full flex items-center justify-between max-w-6xl mx-auto mb-2">
        <button
          onClick={() => router.push('/')}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 bg-white/70 px-3 py-1.5 rounded-full border border-slate-200 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>나가기</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="bg-white/80 border border-slate-200 px-3 py-1 rounded-full text-xs font-bold text-slate-600 shadow-sm">
            방 번호: <span className="font-mono text-indigo-600 font-extrabold">{room.pin}</span>
          </div>
          <SoundToggle />
        </div>
      </header>

      {/* 상태별 화면 렌더링 */}
      <main className="flex-1 flex flex-col justify-center">
        {room.status === 'LOBBY' && (
          <HostLobby
            room={room}
            onStartGame={handleStartGame}
            onChangeQuiz={handleChangeQuiz}
          />
        )}

        {room.status === 'GET_READY' && (
          <HostGetReady
            questionIndex={room.currentQuestionIndex}
            totalQuestions={room.questions.length}
            countdown={countdown}
          />
        )}

        {room.status === 'QUESTION_ACTIVE' && currentQuestion && (
          <HostQuestion
            question={currentQuestion}
            questionIndex={room.currentQuestionIndex}
            totalQuestions={room.questions.length}
            timeRemaining={room.timeRemaining}
            answersCount={room.answersCount}
            totalPlayers={totalPlayers}
            quizTitle={room.quizTitle}
            quizCategory={room.quizCategory}
          />
        )}

        {room.status === 'TIME_UP' && currentQuestion && (
          <HostTimeUp
            question={currentQuestion}
            distribution={room.answerDistribution}
            onNext={handleShowResult}
          />
        )}

        {room.status === 'ROUND_RESULT' && (
          <HostRoundResult
            leaderboard={leaderboard}
            isLastQuestion={isLastQuestion}
            onNextQuestion={handleNextQuestion}
          />
        )}

        {room.status === 'GAME_OVER' && (
          <HostGameOver podium={podium} onRestart={handleRestart} />
        )}
      </main>
    </div>
  );
}

export default function HostPage() {
  return (
    <TeacherAuthGuard>
      <HostContent />
    </TeacherAuthGuard>
  );
}

