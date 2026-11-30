/**
 * 카훗 스타일 속도 기반 점수 계산기
 */
export function calculateScore({
  isCorrect,
  responseTimeMs,
  timeLimitSec,
  currentStreak,
}: {
  isCorrect: boolean;
  responseTimeMs: number;
  timeLimitSec: number;
  currentStreak: number;
}): { earnedScore: number; newStreak: number } {
  if (!isCorrect) {
    return { earnedScore: 0, newStreak: 0 };
  }

  const baseScore = 500;
  const timeLimitMs = timeLimitSec * 1000;
  const clampedResponseTime = Math.min(Math.max(responseTimeMs, 0), timeLimitMs);
  
  // 속도 비율: 빨리 맞출수록 1에 가까움
  const speedRatio = Math.max(0, (timeLimitMs - clampedResponseTime) / timeLimitMs);
  const speedBonus = Math.round(speedRatio * 500);

  // 연속 정답 콤보 보너스
  const newStreak = currentStreak + 1;
  const streakBonus = newStreak > 1 ? Math.min(newStreak * 50, 200) : 0;

  const earnedScore = baseScore + speedBonus + streakBonus;

  return {
    earnedScore,
    newStreak,
  };
}

