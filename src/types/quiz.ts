/**
 * 머리 톡톡 (Meori TokTok) - 실시간 퀴즈 코어 타입 정의
 */

// 1. 게임 진행 상태 머신 (6단계)
export type GameStatus =
  | 'LOBBY'           // 대기실 (학생 입장 중)
  | 'GET_READY'       // 문제 예고 (3초 카운트다운)
  | 'QUESTION_ACTIVE' // 문제 진행 중 (학생 터치 입력)
  | 'TIME_UP'         // 시간 종료 (정답 및 응답 분포 노출)
  | 'ROUND_RESULT'    // 라운드 결과 (상위 랭킹 노출)
  | 'GAME_OVER';      // 최종 결과 (1~3위 시상대)

// 2. 퀴즈 문항 정의
export interface QuizOption {
  id: number;         // 0: 빨강(세모), 1: 파랑(네모), 2: 노랑(별), 3: 초록(동그라미)
  text: string;       // 보기 텍스트
  shape: 'triangle' | 'square' | 'star' | 'circle';
  color: 'red' | 'blue' | 'yellow' | 'green';
}

export interface QuizQuestion {
  id: number;
  question: string;         // 문제 지문
  options: QuizOption[];    // 4지선다 보기
  correctOptionId: number;  // 정답 보기 ID (0~3)
  timeLimit: number;        // 제한시간(초) - 기본 20초
  imageUrl?: string;        // 문제 힌트/보조 이미지 (선택)
  category?: string;        // 주제 (예: 과학, 상식, 우리말)
}

// 3. 플레이어(학생) 정의
export interface Player {
  id: string;               // Socket ID
  pin: string;              // 소속 방 PIN
  nickname: string;         // 닉네임
  avatar: string;           // 아바타 이모지/키 (예: 🐶, 🐱, 🦁, 🐰 등)
  score: number;            // 누적 점수
  streak: number;           // 연속 정답 횟수
  lastAnswer: {
    optionId: number;
    responseTimeMs: number; // 문제 시작 후 응답까지 걸린 시간 (ms)
    isCorrect: boolean;
    earnedScore: number;
  } | null;
  isConnected: boolean;
}

// 4. 게임 룸(Room) 세션 정의
export interface GameRoom {
  pin: string;              // 6자리 난수 PIN
  hostSocketId: string;     // 호스트 Socket ID
  status: GameStatus;       // 현재 상태
  currentQuestionIndex: number; // 현재 문제 인덱스 (0부터 시작)
  quizTitle?: string;       // 현재 선택된 퀴즈 세트 제목
  quizCategory?: string;    // 현재 선택된 퀴즈 카테고리
  questions: QuizQuestion[];    // 퀴즈 문항 목록
  players: Record<string, Player>; // socketId -> Player
  
  // 현재 라운드 실시간 집계
  questionStartedAt: number | null; // 문제 시작 타임스탬프 (ms)
  timeRemaining: number;            // 남은 시간(초)
  answersCount: number;             // 제출된 답변 수
  answerDistribution: [number, number, number, number]; // 보기 0,1,2,3별 선택 수
}

// 5. 클라이언트 -> 서버 발신 이벤트 (Client-to-Server)
export interface ClientToServerEvents {
  // 방 관리
  'create-room': (
    data: { questions?: QuizQuestion[]; quizTitle?: string; quizCategory?: string } | undefined,
    callback: (response: { success: boolean; pin?: string; room?: GameRoom; error?: string }) => void
  ) => void;
  'join-room': (
    data: { pin: string; nickname: string; avatar?: string },
    callback: (response: { success: boolean; player?: Player; room?: Partial<GameRoom>; error?: string }) => void
  ) => void;

  // 호스트 게임 컨트롤
  'start-game': (data: { pin: string }) => void;
  'change-quiz': (
    data: { pin: string; questions: QuizQuestion[]; quizTitle?: string; quizCategory?: string },
    callback?: (response: { success: boolean; questionsCount?: number; error?: string }) => void
  ) => void;
  'next-question': (data: { pin: string }) => void;
  'show-result': (data: { pin: string }) => void;
  'end-game': (data: { pin: string }) => void;

  // 학생 답안 제출
  'submit-answer': (
    data: { pin: string; optionId: number },
    callback: (response: { success: boolean; message?: string }) => void
  ) => void;
}

// 6. 서버 -> 클라이언트 브로드캐스트 이벤트 (Server-to-Client)
export interface ServerToClientEvents {
  // 방 상태 동기화
  'room-updated': (room: GameRoom) => void;
  'player-joined': (player: Player) => void;
  'player-left': (playerId: string) => void;

  // 게임 흐름 전이 이벤트
  'game-status-changed': (data: {
    status: GameStatus;
    currentQuestionIndex: number;
    totalQuestions: number;
    countdown?: number; // GET_READY 시 3..2..1
  }) => void;

  // 타이머 틱
  'timer-tick': (data: { remaining: number; total: number }) => void;

  // 문제 출제 정보 (보안: 정답 정보 제외하여 학생에게 전송 가능)
  'question-active': (data: {
    questionIndex: number;
    totalQuestions: number;
    question: Omit<QuizQuestion, 'correctOptionId'> & { correctOptionId?: number }; // 호스트만 포함
    timeLimit: number;
  }) => void;

  // 라운드 종료 (정답 및 통계 공개)
  'round-ended': (data: {
    correctOptionId: number;
    distribution: [number, number, number, number];
    leaderboard: Array<{ id: string; nickname: string; avatar: string; score: number; streak: number }>;
  }) => void;

  // 학생 개인별 결과 수신
  'my-answer-result': (data: {
    isCorrect: boolean;
    earnedScore: number;
    totalScore: number;
    streak: number;
    rank: number;
    totalPlayers: number;
  }) => void;

  // 최종 시상식 결과
  'game-over': (data: {
    podium: Array<{ rank: number; nickname: string; avatar: string; score: number }>;
  }) => void;

  // 에러 알림
  'error-message': (data: { message: string }) => void;
}

