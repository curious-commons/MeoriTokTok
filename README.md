# 머리 톡톡 (Meori TokTok) 🎈

> **"생각주머니를 톡톡 두드려 깨우는 교실 퀴즈 놀이터"**
> 한국 초등 교실 및 유아/어린이 눈높이에 맞춘 카훗(Kahoot!) 스타일의 실시간 다중 참여형 웹 퀴즈 서비스

---

## 🌟 주요 특징 및 기술 스택
- **프론트엔드**: Next.js 14 (App Router), Tailwind CSS, Lucide Icons, Canvas Confetti
- **백엔드 & 실시간 통신**: Node.js + Socket.io 커스텀 통합 서버 (`server.ts`)
- **디자인 & UX**:
  - 알록달록 4색 시그니처 터치 블록 (▲ 빨강 세모, ■ 파랑 네모, ★ 노랑 별, ● 초록 동그라미)
  - 어린이 친화적인 둥글둥글한 UI (`rounded-2xl`, `rounded-3xl`, 3D 누름 버튼 효과)
  - Web Audio API 기반 무의존성 내장 효과음 (째깍 타이머, 딩동댕 정답, 땡 오답, 우승 팡파레)
  - 속도 가산점 알고리즘 (기본 500점 + 남은시간 비례 최대 500점 + 연속 정답 콤보 보너스)

---

## 🚀 빠른 시작 방법

### 의존성 설치 (완료됨)
```bash
npm install
```

### 개발 서버 실행 (Next.js + Socket.io)
```bash
npm run dev
```
브라우저에서 `http://localhost:3000`에 접속합니다.

- **호스트(선생님)**: 메인 화면의 `[방 만들기 (호스트)]` 클릭 또는 `http://localhost:3000/host` 직접 접속
- **참가자(학생)**: 스마트폰/태블릿 또는 새 브라우저 창에서 PIN 6자리와 닉네임 입력 후 `[입장하기!]` 클릭

---

## 🏗️ 프로젝트 디렉토리 구조

```
MeoriTokTok/
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
├── server.ts                       # Next.js + Socket.io 통합 커스텀 서버
├── src/
│   ├── types/
│   │   └── quiz.ts                 # 게임 룸, 플레이어, 문제, WebSocket 이벤트 타입 정의
│   ├── lib/
│   │   ├── mockData.ts             # 3개 Mock 문제 (지리, 동물, 상식)
│   │   ├── score.ts                # 카훗 스타일 속도 기반 점수/콤보 계산기
│   │   ├── socketClient.ts         # 클라이언트 Socket.io 싱글톤 인스턴스
│   │   └── sounds.ts               # Web Audio API 기반 브라우저 내장 효과음
│   ├── components/
│   │   ├── common/
│   │   │   ├── Logo.tsx            # 통통 튀는 머리 톡톡 로고
│   │   │   ├── OptionShape.tsx     # 4색 테마 및 도형(세모, 네모, 별, 동그라미)
│   │   │   └── SoundToggle.tsx     # 사운드 켜기/끄기 토글 버튼
│   │   ├── host/
│   │   │   ├── HostLobby.tsx       # 대기실 (6자리 PIN, 실시간 학생 아바타 목록)
│   │   │   ├── HostGetReady.tsx    # 문제 예고 (3초 카운트다운)
│   │   │   ├── HostQuestion.tsx    # 문제 본문 (원형/바 타이머, 4지선다, 제출수)
│   │   │   ├── HostTimeUp.tsx      # 정답 공개 & 보기별 실시간 응답 분포 막대그래프
│   │   │   ├── HostRoundResult.tsx # 라운드 결과 (상위 TOP 5 랭킹보드, 연속정답 불꽃)
│   │   │   └── HostGameOver.tsx    # 최종 시상대 (1,2,3등 Podium & 축포 효과)
│   │   └── player/
│   │       ├── PlayerLobby.tsx     # 대기 중 ("선생님이 시작하기를 기다려요")
│   │       ├── PlayerGetReady.tsx  # 준비 카운트다운
│   │       ├── PlayerQuestion.tsx  # 2x2 반응형 4색 거대 터치 패드
│   │       ├── PlayerSubmitted.tsx # 제출 완료 ("잠시만 기다려요!")
│   │       ├── PlayerResult.tsx    # 정답/오답 피드백, 획득 점수, 내 현재 등수
│   │       └── PlayerGameOver.tsx  # 최종 결과 및 완주 축하
│   └── app/
│       ├── layout.tsx              # 전역 레이아웃
│       ├── globals.css             # 모바일 최적화 및 3D 버튼 스타일
│       ├── page.tsx                # 메인 홈 (PIN/닉네임/아바타 입력 & 방 개설)
│       ├── host/
│       │   └── page.tsx            # 호스트 전용 컨트롤 타워
│       └── play/
│           └── page.tsx            # 학생 전용 반응형 터치 화면
```

---

## ⚡ 핵심 WebSocket 이벤트 명세 (Client-Server Interface)

### 1. 클라이언트 ➡️ 서버 발신 (`ClientToServerEvents`)
| 이벤트명 | 페이로드 | 응답/콜백 | 설명 |
| :--- | :--- | :--- | :--- |
| `create-room` | 없음 | `{ success, pin, error }` | 호스트가 새 방 개설 (6자리 PIN 발급) |
| `join-room` | `{ pin, nickname, avatar }` | `{ success, player, room, error }` | 학생이 PIN 및 닉네임으로 방 입장 |
| `start-game` | `{ pin }` | 없음 | 호스트가 대기실에서 퀴즈 시작 트리거 |
| `submit-answer` | `{ pin, optionId }` | `{ success, message }` | 학생이 선택한 보기 ID(0~3) 제출 (중복 방지 Lock) |
| `show-result` | `{ pin }` | 없음 | 호스트가 라운드 결과 랭킹 화면으로 전환 |
| `next-question` | `{ pin }` | 없음 | 호스트가 다음 문제로 진행 (마지막 문제 시 최종 시상대로 전환) |
| `end-game` | `{ pin }` | 없음 | 호스트가 퀴즈 강제 종료 |

### 2. 서버 ➡️ 클라이언트 수신 (`ServerToClientEvents`)
| 이벤트명 | 데이터 구조 | 설명 |
| :--- | :--- | :--- |
| `room-updated` | `GameRoom` 객체 | 방의 최신 상태(참가자 목록, 응답자 수 등) 동기화 |
| `player-joined` | `Player` 객체 | 새로운 학생이 방에 입장했을 때 브로드캐스트 |
| `player-left` | `playerId (string)` | 학생이 접속을 종료했을 때 알림 |
| `game-status-changed` | `{ status, currentQuestionIndex, totalQuestions, countdown? }` | 6단계 상태 전환 알림 |
| `timer-tick` | `{ remaining, total }` | 1초마다 남은 시간 브로드캐스트 |
| `question-active` | `{ questionIndex, totalQuestions, question, timeLimit }` | 새 문제 시작 (학생에게는 정답 필드가 제거되어 전송) |
| `my-answer-result` | `{ isCorrect, earnedScore, totalScore, streak, rank, totalPlayers }` | 개별 학생에게만 정답 여부 및 획득 점수 전송 |
| `round-ended` | `{ correctOptionId, distribution, leaderboard }` | 정답 및 4개 보기별 응답 비율, TOP 5 순위 브로드캐스트 |
| `game-over` | `{ podium: [{ rank, nickname, avatar, score }] }` | 최종 1~3위 시상대 결과 브로드캐스트 |
| `error-message` | `{ message }` | 호스트 연결 종료 등 예외 상황 알림 |

