'use client';

import {
  ref,
  set,
  get,
  update,
  remove,
  onValue,
  onDisconnect,
  Unsubscribe,
} from 'firebase/database';
import {
  GameRoom,
  GameStatus,
  Player,
  QuizQuestion,
} from '../types/quiz';
import { PRESET_QUIZ_SETS } from './mockData';
import { calculateScore } from './score';
import { getFirebaseDatabase, isFirebaseConfigured } from './firebaseConfig';

type EventHandler = (...args: any[]) => void;

interface PublicQuestion extends Omit<QuizQuestion, 'correctOptionId'> {
  correctOptionId?: number;
}

interface RoundResultEntry {
  isCorrect: boolean;
  earnedScore: number;
  totalScore: number;
  streak: number;
  rank: number;
  totalPlayers: number;
}

interface FirebaseRoomMeta {
  pin: string;
  hostId: string;
  status: GameStatus;
  currentQuestionIndex: number;
  quizTitle: string;
  quizCategory: string;
  questions: PublicQuestion[];
  countdown?: number;
  questionStartedAt: number | null;
  timeRemaining: number;
  answersCount: number;
  answerDistribution: [number, number, number, number];
  leaderboard?: Array<{
    id: string;
    nickname: string;
    avatar: string;
    score: number;
    streak: number;
  }>;
  podium?: Array<{
    rank: number;
    nickname: string;
    avatar: string;
    score: number;
  }>;
  roundResults?: Record<string, RoundResultEntry> | null;
}

interface AnswerSubmission {
  optionId: number;
  responseTimeMs: number;
}

function getClientId(): string {
  if (typeof window === 'undefined') return 'ssr-client';
  const key = 'meori_tab_client_id';
  let id = window.sessionStorage.getItem(key);
  if (!id) {
    id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `client_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(key, id);
  }
  return id;
}

function stripCorrectAnswers(questions: QuizQuestion[]): PublicQuestion[] {
  return questions.map((q) => {
    const clean: PublicQuestion = {
      id: q.id,
      question: q.question,
      options: q.options,
      timeLimit: q.timeLimit,
    };
    if (q.imageUrl) clean.imageUrl = q.imageUrl;
    if (q.category) clean.category = q.category;
    return clean;
  });
}

export class FirebaseGameSocket {
  public connected = true;
  private clientId: string;
  private listeners = new Map<string, Set<EventHandler>>();

  // 호스트 상태
  private hostRoom: GameRoom | null = null;
  private hostFullQuestions: QuizQuestion[] = [];
  private hostTimer: ReturnType<typeof setInterval> | null = null;
  private hostCountdownTimer: ReturnType<typeof setInterval> | null = null;
  private hostPlayersUnsub: Unsubscribe | null = null;
  private hostAnswersUnsub: Unsubscribe | null = null;
  private latestAnswers: Record<string, AnswerSubmission> = {};

  // 학생(플레이어) 상태
  private playerPin: string | null = null;
  private playerUnsub: Unsubscribe | null = null;
  private playerCurrentQuestionIndex = 0;
  private questionLocalStartAt = 0;
  private prevPlayerStatus: GameStatus | null = null;
  private prevPlayerCountdown: number | undefined = undefined;
  private prevPlayerQuestionIndex = -1;

  constructor() {
    this.clientId = getClientId();
  }

  public on(event: string, handler: EventHandler): this {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
    return this;
  }

  public once(event: string, handler: EventHandler): this {
    if (event === 'connect') {
      handler();
      return this;
    }
    const wrapper: EventHandler = (...args) => {
      this.off(event, wrapper);
      handler(...args);
    };
    return this.on(event, wrapper);
  }

  public off(event: string, handler?: EventHandler): this {
    if (!handler) {
      this.listeners.delete(event);
    } else {
      this.listeners.get(event)?.delete(handler);
    }
    return this;
  }

  private dispatch(event: string, ...args: any[]): void {
    const handlers = this.listeners.get(event);
    if (!handlers) return;
    handlers.forEach((h) => {
      try {
        h(...args);
      } catch (err) {
        console.error(`[FirebaseSocket] handler error for ${event}:`, err);
      }
    });
  }

  public emit(event: string, ...args: any[]): this {
    const data = typeof args[0] === 'function' ? undefined : args[0];
    const callback =
      typeof args[0] === 'function'
        ? args[0]
        : typeof args[1] === 'function'
          ? args[1]
          : undefined;

    switch (event) {
      case 'create-room':
        void this.handleCreateRoom(data, callback);
        break;
      case 'change-quiz':
        void this.handleChangeQuiz(data, callback);
        break;
      case 'start-game':
        void this.handleStartGame(data);
        break;
      case 'next-question':
        void this.handleNextQuestion(data);
        break;
      case 'show-result':
        void this.handleShowResult(data);
        break;
      case 'end-game':
        void this.handleEndGame(data);
        break;
      case 'join-room':
        void this.handleJoinRoom(data, callback);
        break;
      case 'submit-answer':
        void this.handleSubmitAnswer(data, callback);
        break;
      default:
        console.warn(`[FirebaseSocket] Unhandled event: ${event}`);
    }

    return this;
  }

  // ==================== 호스트 로직 ====================

  private clearHostTimers(): void {
    if (this.hostTimer) {
      clearInterval(this.hostTimer);
      this.hostTimer = null;
    }
    if (this.hostCountdownTimer) {
      clearInterval(this.hostCountdownTimer);
      this.hostCountdownTimer = null;
    }
    if (this.hostAnswersUnsub) {
      this.hostAnswersUnsub();
      this.hostAnswersUnsub = null;
    }
  }

  private async generateUniquePin(): Promise<string> {
    const db = getFirebaseDatabase()!;
    for (let attempt = 0; attempt < 10; attempt++) {
      const pin = Math.floor(100000 + Math.random() * 900000).toString();
      const snap = await get(ref(db, `rooms/${pin}/meta`));
      if (!snap.exists()) {
        return pin;
      }
    }
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private async handleCreateRoom(
    data: { questions?: QuizQuestion[]; quizTitle?: string; quizCategory?: string } | undefined,
    callback?: (res: { success: boolean; pin?: string; room?: GameRoom; error?: string }) => void
  ): Promise<void> {
    if (!isFirebaseConfigured()) {
      callback?.({
        success: false,
        error: 'FIREBASE_NOT_CONFIGURED',
      });
      return;
    }

    const db = getFirebaseDatabase();
    if (!db) {
      callback?.({ success: false, error: 'Firebase 데이터베이스 초기화에 실패했습니다.' });
      return;
    }

    try {
      this.clearHostTimers();
      if (this.hostPlayersUnsub) {
        this.hostPlayersUnsub();
        this.hostPlayersUnsub = null;
      }

      const questions =
        data?.questions && Array.isArray(data.questions) && data.questions.length > 0
          ? data.questions
          : PRESET_QUIZ_SETS[0].questions;
      const quizTitle = data?.quizTitle || PRESET_QUIZ_SETS[0].title;
      const quizCategory = data?.quizCategory || PRESET_QUIZ_SETS[0].category;

      const pin = await this.generateUniquePin();
      this.hostFullQuestions = questions;

      const meta: FirebaseRoomMeta = {
        pin,
        hostId: this.clientId,
        status: 'LOBBY',
        currentQuestionIndex: 0,
        quizTitle,
        quizCategory,
        questions: stripCorrectAnswers(questions),
        questionStartedAt: null,
        timeRemaining: 0,
        answersCount: 0,
        answerDistribution: [0, 0, 0, 0],
      };

      await set(ref(db, `rooms/${pin}`), { meta });
      await onDisconnect(ref(db, `rooms/${pin}`)).remove();

      const newRoom: GameRoom = {
        pin,
        hostSocketId: this.clientId,
        status: 'LOBBY',
        currentQuestionIndex: 0,
        quizTitle,
        quizCategory,
        questions: this.hostFullQuestions,
        players: {},
        questionStartedAt: null,
        timeRemaining: 0,
        answersCount: 0,
        answerDistribution: [0, 0, 0, 0],
      };

      this.hostRoom = newRoom;

      // 학생 입장/퇴장 실시간 구독
      this.hostPlayersUnsub = onValue(ref(db, `rooms/${pin}/players`), (snapshot) => {
        if (!this.hostRoom || this.hostRoom.pin !== pin) return;
        const rawPlayers = (snapshot.val() as Record<string, Player> | null) || {};
        // 호스트 로컬 점수/연속정답 상태와 병합 (LOBBY에서는 그대로, 진행중엔 최신 유지)
        const mergedPlayers: Record<string, Player> = {};
        Object.entries(rawPlayers).forEach(([pid, p]) => {
          const existing = this.hostRoom?.players[pid];
          mergedPlayers[pid] = existing
            ? {
                ...p,
                score: existing.score,
                streak: existing.streak,
                lastAnswer: existing.lastAnswer,
              }
            : {
                ...p,
                lastAnswer: null,
              };
        });
        this.hostRoom.players = mergedPlayers;
        this.dispatch('room-updated', { ...this.hostRoom });
      });

      this.dispatch('room-updated', { ...newRoom });
      callback?.({ success: true, pin, room: { ...newRoom } });
    } catch (err: any) {
      console.error('[FirebaseSocket] create-room failed:', err);
      callback?.({
        success: false,
        error: err?.message || '방 생성 중 오류가 발생했습니다. Firebase 권한 규칙을 확인해주세요.',
      });
    }
  }

  private async handleChangeQuiz(
    data: { pin: string; questions: QuizQuestion[]; quizTitle?: string; quizCategory?: string },
    callback?: (res: { success: boolean; questionsCount?: number; error?: string }) => void
  ): Promise<void> {
    if (!this.hostRoom || this.hostRoom.pin !== data.pin) {
      callback?.({ success: false, error: '방 권한이 없습니다.' });
      return;
    }
    if (this.hostRoom.status !== 'LOBBY') {
      callback?.({ success: false, error: '게임 시작 전에만 문제를 변경할 수 있습니다.' });
      return;
    }
    if (!data.questions || data.questions.length === 0) {
      callback?.({ success: false, error: '최소 1개 이상의 문제가 필요합니다.' });
      return;
    }

    const db = getFirebaseDatabase();
    if (!db) return;

    this.hostFullQuestions = data.questions;
    this.hostRoom.questions = data.questions;
    this.hostRoom.currentQuestionIndex = 0;
    if (data.quizTitle) this.hostRoom.quizTitle = data.quizTitle;
    if (data.quizCategory) this.hostRoom.quizCategory = data.quizCategory;

    await update(ref(db, `rooms/${data.pin}/meta`), {
      questions: stripCorrectAnswers(data.questions),
      currentQuestionIndex: 0,
      quizTitle: this.hostRoom.quizTitle || '머리 톡톡 퀴즈',
      quizCategory: this.hostRoom.quizCategory || '학급 맞춤',
    });

    this.dispatch('room-updated', { ...this.hostRoom });
    callback?.({ success: true, questionsCount: data.questions.length });
  }

  private async handleStartGame(data: { pin: string }): Promise<void> {
    if (!this.hostRoom || this.hostRoom.pin !== data.pin) return;
    await this.triggerGetReady(data.pin, 0);
  }

  private async triggerGetReady(pin: string, questionIndex: number): Promise<void> {
    const db = getFirebaseDatabase();
    if (!db || !this.hostRoom) return;

    this.clearHostTimers();
    this.hostRoom.status = 'GET_READY';
    this.hostRoom.currentQuestionIndex = questionIndex;

    let countdown = 3;
    await update(ref(db, `rooms/${pin}/meta`), {
      status: 'GET_READY',
      currentQuestionIndex: questionIndex,
      countdown,
      roundResults: null,
    });

    this.dispatch('game-status-changed', {
      status: 'GET_READY',
      currentQuestionIndex: questionIndex,
      totalQuestions: this.hostFullQuestions.length,
      countdown,
    });
    this.dispatch('room-updated', { ...this.hostRoom });

    this.hostCountdownTimer = setInterval(async () => {
      countdown -= 1;
      if (!this.hostRoom || this.hostRoom.pin !== pin) {
        if (this.hostCountdownTimer) clearInterval(this.hostCountdownTimer);
        return;
      }

      if (countdown > 0) {
        await update(ref(db, `rooms/${pin}/meta`), { countdown });
        this.dispatch('game-status-changed', {
          status: 'GET_READY',
          currentQuestionIndex: questionIndex,
          totalQuestions: this.hostFullQuestions.length,
          countdown,
        });
      } else {
        if (this.hostCountdownTimer) {
          clearInterval(this.hostCountdownTimer);
          this.hostCountdownTimer = null;
        }
        await this.startQuestion(pin, questionIndex);
      }
    }, 1000);
  }

  private async startQuestion(pin: string, questionIndex: number): Promise<void> {
    const db = getFirebaseDatabase();
    if (!db || !this.hostRoom) return;

    const currentQ = this.hostFullQuestions[questionIndex];
    if (!currentQ) return;

    this.hostRoom.status = 'QUESTION_ACTIVE';
    this.hostRoom.currentQuestionIndex = questionIndex;
    this.hostRoom.answerDistribution = [0, 0, 0, 0];
    this.hostRoom.answersCount = 0;
    this.hostRoom.timeRemaining = currentQ.timeLimit;
    this.hostRoom.questionStartedAt = Date.now();
    this.latestAnswers = {};

    Object.values(this.hostRoom.players).forEach((p) => {
      p.lastAnswer = null;
    });

    // 이전 답안 노드 초기화 후 문제 시작 상태 기록
    await remove(ref(db, `rooms/${pin}/answers/${questionIndex}`));
    await update(ref(db, `rooms/${pin}/meta`), {
      status: 'QUESTION_ACTIVE',
      currentQuestionIndex: questionIndex,
      answerDistribution: [0, 0, 0, 0],
      answersCount: 0,
      timeRemaining: currentQ.timeLimit,
      questionStartedAt: this.hostRoom.questionStartedAt,
      roundResults: null,
    });

    this.dispatch('game-status-changed', {
      status: 'QUESTION_ACTIVE',
      currentQuestionIndex: questionIndex,
      totalQuestions: this.hostFullQuestions.length,
    });
    this.dispatch('question-active', {
      questionIndex,
      totalQuestions: this.hostFullQuestions.length,
      question: currentQ,
      timeLimit: currentQ.timeLimit,
    });
    this.dispatch('room-updated', { ...this.hostRoom });

    // 학생 답안 실시간 구독
    this.hostAnswersUnsub = onValue(
      ref(db, `rooms/${pin}/answers/${questionIndex}`),
      (snapshot) => {
        if (!this.hostRoom || this.hostRoom.status !== 'QUESTION_ACTIVE') return;
        const answers = (snapshot.val() as Record<string, AnswerSubmission> | null) || {};
        this.latestAnswers = answers;

        const dist: [number, number, number, number] = [0, 0, 0, 0];
        let count = 0;
        Object.values(answers).forEach((ans) => {
          count += 1;
          if (ans.optionId >= 0 && ans.optionId <= 3) {
            dist[ans.optionId] += 1;
          }
        });

        this.hostRoom.answersCount = count;
        this.hostRoom.answerDistribution = dist;
        this.dispatch('room-updated', { ...this.hostRoom });

        const totalConnected = Object.values(this.hostRoom.players).filter(
          (p) => p.isConnected
        ).length;
        if (count >= totalConnected && totalConnected > 0) {
          void this.finishQuestion(pin);
        }
      }
    );

    // 1초 타이머 시작
    this.hostTimer = setInterval(() => {
      if (!this.hostRoom || this.hostRoom.status !== 'QUESTION_ACTIVE') {
        if (this.hostTimer) clearInterval(this.hostTimer);
        return;
      }
      this.hostRoom.timeRemaining -= 1;
      this.dispatch('timer-tick', {
        remaining: this.hostRoom.timeRemaining,
        total: currentQ.timeLimit,
      });

      if (this.hostRoom.timeRemaining <= 0) {
        void this.finishQuestion(pin);
      }
    }, 1000);
  }

  private async finishQuestion(pin: string): Promise<void> {
    const db = getFirebaseDatabase();
    if (!db || !this.hostRoom || this.hostRoom.status !== 'QUESTION_ACTIVE') return;

    this.clearHostTimers();
    this.hostRoom.status = 'TIME_UP';

    const currentQ = this.hostFullQuestions[this.hostRoom.currentQuestionIndex];
    const playerList = Object.values(this.hostRoom.players);

    playerList.forEach((player) => {
      const submission = this.latestAnswers[player.id];
      if (submission) {
        const isCorrect = submission.optionId === currentQ.correctOptionId;
        const { earnedScore, newStreak } = calculateScore({
          isCorrect,
          responseTimeMs: submission.responseTimeMs,
          timeLimitSec: currentQ.timeLimit,
          currentStreak: player.streak,
        });

        player.lastAnswer = {
          optionId: submission.optionId,
          responseTimeMs: submission.responseTimeMs,
          isCorrect,
          earnedScore,
        };
        player.score += earnedScore;
        player.streak = newStreak;
      } else {
        player.lastAnswer = null;
        player.streak = 0;
      }
    });

    const sortedPlayers = [...playerList].sort((a, b) => b.score - a.score);
    const roundResults: Record<string, RoundResultEntry> = {};

    sortedPlayers.forEach((player, idx) => {
      roundResults[player.id] = {
        isCorrect: player.lastAnswer?.isCorrect ?? false,
        earnedScore: player.lastAnswer?.earnedScore ?? 0,
        totalScore: player.score,
        streak: player.streak,
        rank: idx + 1,
        totalPlayers: sortedPlayers.length,
      };
    });

    const leaderboard = sortedPlayers.slice(0, 5).map((p) => ({
      id: p.id,
      nickname: p.nickname,
      avatar: p.avatar,
      score: p.score,
      streak: p.streak,
    }));

    // DB에 점수 및 라운드 결과 동기화
    const updates: Record<string, any> = {
      [`rooms/${pin}/meta/status`]: 'TIME_UP',
      [`rooms/${pin}/meta/answerDistribution`]: this.hostRoom.answerDistribution,
      [`rooms/${pin}/meta/answersCount`]: this.hostRoom.answersCount,
      [`rooms/${pin}/meta/leaderboard`]: leaderboard,
      [`rooms/${pin}/meta/roundResults`]: roundResults,
    };
    sortedPlayers.forEach((p) => {
      updates[`rooms/${pin}/players/${p.id}/score`] = p.score;
      updates[`rooms/${pin}/players/${p.id}/streak`] = p.streak;
    });

    await update(ref(db), updates);

    this.dispatch('round-ended', {
      correctOptionId: currentQ.correctOptionId,
      distribution: this.hostRoom.answerDistribution,
      leaderboard,
    });
    this.dispatch('room-updated', { ...this.hostRoom });
  }

  private async handleShowResult(data: { pin: string }): Promise<void> {
    const db = getFirebaseDatabase();
    if (!db || !this.hostRoom || this.hostRoom.pin !== data.pin) return;

    this.hostRoom.status = 'ROUND_RESULT';
    await update(ref(db, `rooms/${data.pin}/meta`), {
      status: 'ROUND_RESULT',
    });

    this.dispatch('game-status-changed', {
      status: 'ROUND_RESULT',
      currentQuestionIndex: this.hostRoom.currentQuestionIndex,
      totalQuestions: this.hostFullQuestions.length,
    });
    this.dispatch('room-updated', { ...this.hostRoom });
  }

  private async handleNextQuestion(data: { pin: string }): Promise<void> {
    if (!this.hostRoom || this.hostRoom.pin !== data.pin) return;

    const nextIndex = this.hostRoom.currentQuestionIndex + 1;
    if (nextIndex < this.hostFullQuestions.length) {
      await this.triggerGetReady(data.pin, nextIndex);
    } else {
      await this.handleEndGame(data);
    }
  }

  private async handleEndGame(data: { pin: string }): Promise<void> {
    const db = getFirebaseDatabase();
    if (!db || !this.hostRoom || this.hostRoom.pin !== data.pin) return;

    this.clearHostTimers();
    this.hostRoom.status = 'GAME_OVER';

    const sortedPlayers = Object.values(this.hostRoom.players).sort(
      (a, b) => b.score - a.score
    );
    const podium = sortedPlayers.slice(0, 3).map((p, idx) => ({
      rank: idx + 1,
      nickname: p.nickname,
      avatar: p.avatar,
      score: p.score,
    }));

    await update(ref(db, `rooms/${data.pin}/meta`), {
      status: 'GAME_OVER',
      podium,
    });

    this.dispatch('game-over', { podium });
    this.dispatch('room-updated', { ...this.hostRoom });
  }

  // ==================== 학생(플레이어) 로직 ====================

  private async handleJoinRoom(
    data: { pin: string; nickname: string; avatar?: string },
    callback?: (res: {
      success: boolean;
      player?: Player;
      room?: Partial<GameRoom>;
      error?: string;
    }) => void
  ): Promise<void> {
    if (!isFirebaseConfigured()) {
      callback?.({
        success: false,
        error: 'FIREBASE_NOT_CONFIGURED',
      });
      return;
    }

    const db = getFirebaseDatabase();
    if (!db) {
      callback?.({ success: false, error: 'Firebase 데이터베이스 초기화에 실패했습니다.' });
      return;
    }

    try {
      const { pin, nickname, avatar } = data;
      const metaSnap = await get(ref(db, `rooms/${pin}/meta`));
      if (!metaSnap.exists()) {
        callback?.({
          success: false,
          error: '존재하지 않는 방 번호예요. PIN을 확인해주세요!',
        });
        return;
      }

      const meta = metaSnap.val() as FirebaseRoomMeta;
      if (meta.status !== 'LOBBY') {
        callback?.({
          success: false,
          error: '이미 게임이 진행 중인 방이에요.',
        });
        return;
      }

      if (meta.hostId === this.clientId) {
        callback?.({
          success: false,
          error:
            '선생님 화면과 같은 브라우저 탭입니다. 새 창(또는 시크릿 창)이나 스마트폰으로 입장해주세요!',
        });
        return;
      }

      const trimmedNickname = nickname.trim();
      if (!trimmedNickname) {
        callback?.({ success: false, error: '닉네임을 입력해주세요.' });
        return;
      }

      const playersSnap = await get(ref(db, `rooms/${pin}/players`));
      const existingPlayers = (playersSnap.val() as Record<string, Player> | null) || {};

      const isDuplicate = Object.values(existingPlayers).some(
        (p) =>
          p.id !== this.clientId &&
          p.nickname.toLowerCase() === trimmedNickname.toLowerCase()
      );
      if (isDuplicate) {
        callback?.({
          success: false,
          error: '이미 방에 있는 멋진 닉네임이에요! 다른 이름을 골라보세요.',
        });
        return;
      }

      const defaultAvatars = ['🐶', '🐱', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐸'];
      const randomAvatar =
        defaultAvatars[Math.floor(Math.random() * defaultAvatars.length)];

      const player: Player = {
        id: this.clientId,
        pin,
        nickname: trimmedNickname,
        avatar: avatar || randomAvatar,
        score: existingPlayers[this.clientId]?.score ?? 0,
        streak: existingPlayers[this.clientId]?.streak ?? 0,
        lastAnswer: null,
        isConnected: true,
      };

      const playerRef = ref(db, `rooms/${pin}/players/${this.clientId}`);
      await set(playerRef, player);
      await onDisconnect(playerRef).remove();

      if (this.playerUnsub) {
        this.playerUnsub();
        this.playerUnsub = null;
      }

      this.playerPin = pin;
      this.prevPlayerStatus = meta.status;
      this.prevPlayerCountdown = meta.countdown;
      this.prevPlayerQuestionIndex = meta.currentQuestionIndex;
      this.playerCurrentQuestionIndex = meta.currentQuestionIndex;

      // 방 메타 상태 실시간 구독
      this.playerUnsub = onValue(ref(db, `rooms/${pin}/meta`), (snapshot) => {
        const updatedMeta = snapshot.val() as FirebaseRoomMeta | null;
        if (!updatedMeta) {
          this.playerUnsub?.();
          this.playerUnsub = null;
          this.dispatch('error-message', {
            message: '선생님(호스트)과의 연결이 종료되었습니다.',
          });
          return;
        }

        const totalQuestions = updatedMeta.questions?.length || 0;
        this.playerCurrentQuestionIndex = updatedMeta.currentQuestionIndex;

        this.dispatch('room-updated', {
          pin: updatedMeta.pin,
          hostSocketId: updatedMeta.hostId,
          status: updatedMeta.status,
          currentQuestionIndex: updatedMeta.currentQuestionIndex,
          quizTitle: updatedMeta.quizTitle,
          quizCategory: updatedMeta.quizCategory,
          questions: updatedMeta.questions || [],
          players: {},
          questionStartedAt: updatedMeta.questionStartedAt,
          timeRemaining: updatedMeta.timeRemaining,
          answersCount: updatedMeta.answersCount,
          answerDistribution: updatedMeta.answerDistribution || [0, 0, 0, 0],
        });

        const statusChanged = updatedMeta.status !== this.prevPlayerStatus;
        const countdownChanged = updatedMeta.countdown !== this.prevPlayerCountdown;
        const qIndexChanged =
          updatedMeta.currentQuestionIndex !== this.prevPlayerQuestionIndex;

        if (
          updatedMeta.status === 'GET_READY' &&
          (statusChanged || countdownChanged)
        ) {
          this.dispatch('game-status-changed', {
            status: 'GET_READY',
            currentQuestionIndex: updatedMeta.currentQuestionIndex,
            totalQuestions,
            countdown: updatedMeta.countdown ?? 3,
          });
        }

        if (
          updatedMeta.status === 'QUESTION_ACTIVE' &&
          (statusChanged || qIndexChanged)
        ) {
          this.questionLocalStartAt = Date.now();
          const currentQ = updatedMeta.questions?.[updatedMeta.currentQuestionIndex];
          this.dispatch('game-status-changed', {
            status: 'QUESTION_ACTIVE',
            currentQuestionIndex: updatedMeta.currentQuestionIndex,
            totalQuestions,
          });
          if (currentQ) {
            this.dispatch('question-active', {
              questionIndex: updatedMeta.currentQuestionIndex,
              totalQuestions,
              question: currentQ,
              timeLimit: currentQ.timeLimit,
            });
          }
        }

        if (updatedMeta.status === 'TIME_UP' && statusChanged) {
          const myResult = updatedMeta.roundResults?.[this.clientId];
          if (myResult) {
            this.dispatch('my-answer-result', myResult);
          }
          this.dispatch('round-ended', {
            correctOptionId: 0,
            distribution: updatedMeta.answerDistribution || [0, 0, 0, 0],
            leaderboard: updatedMeta.leaderboard || [],
          });
        }

        if (updatedMeta.status === 'ROUND_RESULT' && statusChanged) {
          this.dispatch('game-status-changed', {
            status: 'ROUND_RESULT',
            currentQuestionIndex: updatedMeta.currentQuestionIndex,
            totalQuestions,
          });
        }

        if (updatedMeta.status === 'GAME_OVER' && statusChanged) {
          this.dispatch('game-over', {
            podium: updatedMeta.podium || [],
          });
        }

        this.prevPlayerStatus = updatedMeta.status;
        this.prevPlayerCountdown = updatedMeta.countdown;
        this.prevPlayerQuestionIndex = updatedMeta.currentQuestionIndex;
      });

      callback?.({
        success: true,
        player,
        room: {
          pin: meta.pin,
          status: meta.status,
          currentQuestionIndex: meta.currentQuestionIndex,
          questions: meta.questions as QuizQuestion[],
        },
      });
    } catch (err: any) {
      console.error('[FirebaseSocket] join-room failed:', err);
      callback?.({
        success: false,
        error: err?.message || '방 입장 중 오류가 발생했습니다.',
      });
    }
  }

  private async handleSubmitAnswer(
    data: { pin: string; optionId: number },
    callback?: (res: { success: boolean; message?: string }) => void
  ): Promise<void> {
    const db = getFirebaseDatabase();
    if (!db) {
      callback?.({ success: false, message: '데이터베이스 연결이 없습니다.' });
      return;
    }

    try {
      const responseTimeMs = this.questionLocalStartAt
        ? Math.max(0, Date.now() - this.questionLocalStartAt)
        : 0;

      await set(
        ref(
          db,
          `rooms/${data.pin}/answers/${this.playerCurrentQuestionIndex}/${this.clientId}`
        ),
        {
          optionId: data.optionId,
          responseTimeMs,
        }
      );

      callback?.({ success: true, message: '답안이 제출되었습니다!' });
    } catch (err: any) {
      console.error('[FirebaseSocket] submit-answer failed:', err);
      callback?.({
        success: false,
        message: err?.message || '답안 제출에 실패했습니다.',
      });
    }
  }
}
