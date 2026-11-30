import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { Server, Socket } from 'socket.io';
import {
  GameRoom,
  Player,
  ClientToServerEvents,
  ServerToClientEvents,
  QuizQuestion,
} from './src/types/quiz';
import { MOCK_QUESTIONS, PRESET_QUIZ_SETS } from './src/lib/mockData';
import { calculateScore } from './src/lib/score';

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// 메모리 내 룸 저장소: PIN -> GameRoom
const rooms = new Map<string, GameRoom>();
// 타이머 핸들러 저장소: PIN -> NodeJS.Timeout
const roomTimers = new Map<string, NodeJS.Timeout>();

function generatePin(): string {
  let pin: string;
  do {
    pin = Math.floor(100000 + Math.random() * 900000).toString();
  } while (rooms.has(pin));
  return pin;
}

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  // 라운드 종료 처리 헬퍼
  function finishQuestion(pin: string) {
    const room = rooms.get(pin);
    if (!room) return;

    // 타이머 정리
    const timer = roomTimers.get(pin);
    if (timer) {
      clearInterval(timer);
      roomTimers.delete(pin);
    }

    room.status = 'TIME_UP';
    const currentQ = room.questions[room.currentQuestionIndex];

    // 학생별 채점
    const playerList = Object.values(room.players);
    playerList.forEach((player) => {
      if (player.lastAnswer) {
        const isCorrect = player.lastAnswer.optionId === currentQ.correctOptionId;
        const { earnedScore, newStreak } = calculateScore({
          isCorrect,
          responseTimeMs: player.lastAnswer.responseTimeMs,
          timeLimitSec: currentQ.timeLimit,
          currentStreak: player.streak,
        });

        player.lastAnswer.isCorrect = isCorrect;
        player.lastAnswer.earnedScore = earnedScore;
        player.score += earnedScore;
        player.streak = newStreak;
      } else {
        // 미응답 처리
        player.streak = 0;
      }
    });

    // 랭킹 산출
    const sortedPlayers = [...playerList].sort((a, b) => b.score - a.score);

    // 개별 학생에게 결과 통보
    sortedPlayers.forEach((player, idx) => {
      io.to(player.id).emit('my-answer-result', {
        isCorrect: player.lastAnswer?.isCorrect ?? false,
        earnedScore: player.lastAnswer?.earnedScore ?? 0,
        totalScore: player.score,
        streak: player.streak,
        rank: idx + 1,
        totalPlayers: sortedPlayers.length,
      });
    });

    // 방 전체에 라운드 종료 및 분포 전송
    const leaderboard = sortedPlayers.slice(0, 5).map((p) => ({
      id: p.id,
      nickname: p.nickname,
      avatar: p.avatar,
      score: p.score,
      streak: p.streak,
    }));

    io.to(pin).emit('round-ended', {
      correctOptionId: currentQ.correctOptionId,
      distribution: room.answerDistribution,
      leaderboard,
    });

    io.to(pin).emit('room-updated', room);
  }

  // 문제 시작 헬퍼
  function startQuestion(pin: string, questionIndex: number) {
    const room = rooms.get(pin);
    if (!room) return;

    room.status = 'QUESTION_ACTIVE';
    room.currentQuestionIndex = questionIndex;
    room.answerDistribution = [0, 0, 0, 0];
    room.answersCount = 0;

    const currentQ = room.questions[questionIndex];
    room.timeRemaining = currentQ.timeLimit;
    room.questionStartedAt = Date.now();

    // 플레이어의 이전 라운드 답변 초기화
    Object.values(room.players).forEach((p) => {
      p.lastAnswer = null;
    });

    // 안전한 문제 정보 (학생용: 정답 제외)
    const safeQuestion: Omit<QuizQuestion, 'correctOptionId'> = {
      id: currentQ.id,
      question: currentQ.question,
      options: currentQ.options,
      timeLimit: currentQ.timeLimit,
      imageUrl: currentQ.imageUrl,
      category: currentQ.category,
    };

    // 1) 방 전체에 상태 변경 브로드캐스트
    io.to(pin).emit('game-status-changed', {
      status: 'QUESTION_ACTIVE',
      currentQuestionIndex: questionIndex,
      totalQuestions: room.questions.length,
    });

    // 2) 방 전체 학생들에게 문제 브로드캐스트
    io.to(pin).emit('question-active', {
      questionIndex,
      totalQuestions: room.questions.length,
      question: safeQuestion,
      timeLimit: currentQ.timeLimit,
    });

    // 3) 호스트에게만 정답 포함 정보 추가 전송
    io.to(room.hostSocketId).emit('question-active', {
      questionIndex,
      totalQuestions: room.questions.length,
      question: currentQ,
      timeLimit: currentQ.timeLimit,
    });

    io.to(pin).emit('room-updated', room);

    // 1초 단위 타이머 인터벌 시작
    const timer = setInterval(() => {
      const targetRoom = rooms.get(pin);
      if (!targetRoom || targetRoom.status !== 'QUESTION_ACTIVE') {
        clearInterval(timer);
        return;
      }

      targetRoom.timeRemaining -= 1;
      io.to(pin).emit('timer-tick', {
        remaining: targetRoom.timeRemaining,
        total: currentQ.timeLimit,
      });

      if (targetRoom.timeRemaining <= 0) {
        finishQuestion(pin);
      }
    }, 1000);

    roomTimers.set(pin, timer);
  }

  // 3초 카운트다운 후 문제 시작
  function triggerGetReady(pin: string, questionIndex: number) {
    const room = rooms.get(pin);
    if (!room) return;

    room.status = 'GET_READY';
    room.currentQuestionIndex = questionIndex;

    let countdown = 3;
    io.to(pin).emit('game-status-changed', {
      status: 'GET_READY',
      currentQuestionIndex: questionIndex,
      totalQuestions: room.questions.length,
      countdown,
    });
    io.to(pin).emit('room-updated', room);

    const countdownTimer = setInterval(() => {
      countdown -= 1;
      if (countdown > 0) {
        io.to(pin).emit('game-status-changed', {
          status: 'GET_READY',
          currentQuestionIndex: questionIndex,
          totalQuestions: room.questions.length,
          countdown,
        });
      } else {
        clearInterval(countdownTimer);
        startQuestion(pin, questionIndex);
      }
    }, 1000);
  }

  io.on('connection', (socket: Socket) => {
    // 1. 방 생성 (호스트)
    socket.on('create-room', (data, callback) => {
      // callback이 첫 번째 인자로 넘어올 경우 (인자 생략 호출 호환)
      let cb = callback;
      let customQuestions: QuizQuestion[] | undefined;
      let quizTitle = PRESET_QUIZ_SETS[0].title;
      let quizCategory = PRESET_QUIZ_SETS[0].category;

      if (typeof data === 'function') {
        cb = data;
      } else if (data) {
        if (data.questions && Array.isArray(data.questions) && data.questions.length > 0) {
          customQuestions = data.questions;
        }
        if (data.quizTitle) quizTitle = data.quizTitle;
        if (data.quizCategory) quizCategory = data.quizCategory;
      }

      const pin = generatePin();
      const newRoom: GameRoom = {
        pin,
        hostSocketId: socket.id,
        status: 'LOBBY',
        currentQuestionIndex: 0,
        quizTitle,
        quizCategory,
        questions: customQuestions || PRESET_QUIZ_SETS[0].questions,
        players: {},
        questionStartedAt: null,
        timeRemaining: 0,
        answersCount: 0,
        answerDistribution: [0, 0, 0, 0],
      };

      rooms.set(pin, newRoom);
      socket.join(pin);

      console.log(`[Room Created] PIN: ${pin}, Host: ${socket.id}, Quiz: ${quizTitle} (${newRoom.questions.length} questions)`);
      socket.emit('room-updated', newRoom);
      if (cb) cb({ success: true, pin, room: newRoom });
    });

    // 2. 방 입장 (학생)
    socket.on('join-room', ({ pin, nickname, avatar }, callback) => {
      const room = rooms.get(pin);
      if (!room) {
        return callback({ success: false, error: '존재하지 않는 방 번호예요. PIN을 확인해주세요!' });
      }

      if (room.status !== 'LOBBY') {
        return callback({ success: false, error: '이미 게임이 진행 중인 방이에요.' });
      }

      if (room.hostSocketId === socket.id) {
        return callback({
          success: false,
          error: '선생님 화면과 같은 브라우저 탭입니다. 새 시크릿 창 또는 스마트폰 카메라로 QR을 찍어 입장해주세요!',
        });
      }

      const trimmedNickname = nickname.trim();
      if (!trimmedNickname) {
        return callback({ success: false, error: '닉네임을 입력해주세요.' });
      }

      // 이미 동일한 소켓 ID로 등록된 플레이어가 있는 경우 (재접속 또는 StrictMode 리렌더링)
      const existingPlayer = room.players[socket.id];
      if (existingPlayer) {
        existingPlayer.nickname = trimmedNickname;
        if (avatar) existingPlayer.avatar = avatar;
        existingPlayer.isConnected = true;
        socket.join(pin);
        return callback({ success: true, player: existingPlayer, room });
      }

      // 다른 플레이어와의 닉네임 중복 검사 (내 소켓 ID 제외)
      const isDuplicate = Object.values(room.players).some(
        (p) => p.id !== socket.id && p.nickname.toLowerCase() === trimmedNickname.toLowerCase()
      );
      if (isDuplicate) {
        return callback({ success: false, error: '이미 방에 있는 멋진 닉네임이에요! 다른 이름을 골라보세요.' });
      }

      const defaultAvatars = ['🐶', '🐱', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐸'];
      const randomAvatar = defaultAvatars[Math.floor(Math.random() * defaultAvatars.length)];

      const player: Player = {
        id: socket.id,
        pin,
        nickname: trimmedNickname,
        avatar: avatar || randomAvatar,
        score: 0,
        streak: 0,
        lastAnswer: null,
        isConnected: true,
      };

      room.players[socket.id] = player;
      socket.join(pin);

      console.log(`[Player Joined] PIN: ${pin}, Player: ${player.nickname} (${socket.id})`);

      // 방 전체에 새 플레이어 알림
      io.to(pin).emit('player-joined', player);
      io.to(pin).emit('room-updated', room);

      callback({ success: true, player, room });
    });

    // 3. 게임 시작 (호스트)
    socket.on('start-game', ({ pin }) => {
      const room = rooms.get(pin);
      if (!room || room.hostSocketId !== socket.id) return;

      console.log(`[Game Started] PIN: ${pin}`);
      triggerGetReady(pin, 0);
    });

    // 3-1. 퀴즈 세트 변경 (호스트 대기실에서 문제 교체)
    socket.on('change-quiz', ({ pin, questions, quizTitle, quizCategory }, callback) => {
      const room = rooms.get(pin);
      if (!room || room.hostSocketId !== socket.id) {
        if (callback) callback({ success: false, error: '방 권한이 없습니다.' });
        return;
      }

      if (room.status !== 'LOBBY') {
        if (callback) callback({ success: false, error: '게임 시작 전에만 문제를 변경할 수 있습니다.' });
        return;
      }

      if (!questions || !Array.isArray(questions) || questions.length === 0) {
        if (callback) callback({ success: false, error: '최소 1개 이상의 문제가 필요합니다.' });
        return;
      }

      room.questions = questions;
      room.currentQuestionIndex = 0;
      if (quizTitle) room.quizTitle = quizTitle;
      if (quizCategory) room.quizCategory = quizCategory;

      console.log(`[Quiz Changed] PIN: ${pin}, Title: ${room.quizTitle}, Category: ${room.quizCategory}, Questions: ${questions.length}`);
      io.to(pin).emit('room-updated', room);
      if (callback) callback({ success: true, questionsCount: questions.length });
    });

    // 4. 다음 문제 진행 (호스트)
    socket.on('next-question', ({ pin }) => {
      const room = rooms.get(pin);
      if (!room || room.hostSocketId !== socket.id) return;

      const nextIndex = room.currentQuestionIndex + 1;
      if (nextIndex < room.questions.length) {
        triggerGetReady(pin, nextIndex);
      } else {
        // 모든 문제 종료 -> 최종 시상대
        room.status = 'GAME_OVER';
        const sortedPlayers = Object.values(room.players).sort((a, b) => b.score - a.score);
        const podium = sortedPlayers.slice(0, 3).map((p, idx) => ({
          rank: idx + 1,
          nickname: p.nickname,
          avatar: p.avatar,
          score: p.score,
        }));

        io.to(pin).emit('game-over', { podium });
        io.to(pin).emit('room-updated', room);
      }
    });

    // 5. 라운드 결과 보기 (호스트)
    socket.on('show-result', ({ pin }) => {
      const room = rooms.get(pin);
      if (!room || room.hostSocketId !== socket.id) return;

      room.status = 'ROUND_RESULT';
      io.to(pin).emit('game-status-changed', {
        status: 'ROUND_RESULT',
        currentQuestionIndex: room.currentQuestionIndex,
        totalQuestions: room.questions.length,
      });
      io.to(pin).emit('room-updated', room);
    });

    // 6. 게임 강제 종료 (호스트)
    socket.on('end-game', ({ pin }) => {
      const room = rooms.get(pin);
      if (!room || room.hostSocketId !== socket.id) return;

      room.status = 'GAME_OVER';
      const sortedPlayers = Object.values(room.players).sort((a, b) => b.score - a.score);
      const podium = sortedPlayers.slice(0, 3).map((p, idx) => ({
        rank: idx + 1,
        nickname: p.nickname,
        avatar: p.avatar,
        score: p.score,
      }));

      io.to(pin).emit('game-over', { podium });
      io.to(pin).emit('room-updated', room);
    });

    // 7. 답안 제출 (학생)
    socket.on('submit-answer', ({ pin, optionId }, callback) => {
      const room = rooms.get(pin);
      if (!room) {
        return callback({ success: false, message: '방을 찾을 수 없습니다.' });
      }

      if (room.status !== 'QUESTION_ACTIVE') {
        return callback({ success: false, message: '지금은 정답을 제출할 수 있는 시간이 아니에요.' });
      }

      const player = room.players[socket.id];
      if (!player) {
        return callback({ success: false, message: '참가자 정보를 찾을 수 없습니다.' });
      }

      if (player.lastAnswer) {
        return callback({ success: false, message: '이미 정답을 제출했어요!' });
      }

      const responseTimeMs = room.questionStartedAt ? Date.now() - room.questionStartedAt : 0;
      player.lastAnswer = {
        optionId,
        responseTimeMs,
        isCorrect: false,
        earnedScore: 0,
      };

      room.answersCount += 1;
      if (optionId >= 0 && optionId <= 3) {
        room.answerDistribution[optionId] += 1;
      }

      callback({ success: true, message: '답안이 제출되었습니다!' });

      // 호스트 화면에 실시간 응답 수 갱신 통보
      io.to(room.hostSocketId).emit('room-updated', room);

      // 전체 참가자가 모두 제출한 경우 즉시 시간 마감 처리
      const totalConnected = Object.values(room.players).filter((p) => p.isConnected).length;
      if (room.answersCount >= totalConnected && totalConnected > 0) {
        finishQuestion(pin);
      }
    });

    // 8. 연결 해제 처리
    socket.on('disconnect', () => {
      for (const [pin, room] of Array.from(rooms.entries())) {
        if (room.hostSocketId === socket.id) {
          // 호스트가 나간 경우
          console.log(`[Host Disconnected] PIN: ${pin}`);
          const timer = roomTimers.get(pin);
          if (timer) clearInterval(timer);
          roomTimers.delete(pin);

          io.to(pin).emit('error-message', {
            message: '선생님(호스트)과의 연결이 종료되었습니다.',
          });
          rooms.delete(pin);
          break;
        } else if (room.players[socket.id]) {
          // 학생이 나간 경우
          const player = room.players[socket.id];
          console.log(`[Player Disconnected] PIN: ${pin}, Player: ${player.nickname}`);
          delete room.players[socket.id];

          io.to(pin).emit('player-left', socket.id);
          io.to(pin).emit('room-updated', room);
          break;
        }
      }
    });
  });

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
    console.log(`> 머리 톡톡 (Meori TokTok) 퀴즈 서버가 가동되었습니다! 🎈`);
  });
});
