import { QuizQuestion } from '../types/quiz';
import { PRESET_QUIZ_SETS, QuizSet } from './mockData';

export interface SavedQuizItem {
  id: string;
  title: string;
  category: string;
  description?: string;
  updatedAt: number;
  questions: QuizQuestion[];
  isCustom: boolean; // 내가 만든 퀴즈 여부
}

const STORAGE_KEY_CUSTOM_LIST = 'MEORI_CUSTOM_QUIZ_LIST_V2';
const STORAGE_KEY_ACTIVE = 'MEORI_ACTIVE_QUIZ_V2';

// 1. 내 퀴즈 목록 조회
export function getMyQuizList(): SavedQuizItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CUSTOM_LIST);
    if (!raw) {
      // 최초 사용 시 기본 샘플 퀴즈 1개 초기화
      const initialSample: SavedQuizItem = {
        id: 'my-sample-1',
        title: '🌟 우리 반 톡톡 첫걸음 퀴즈',
        category: '학급 맞춤',
        description: '선생님이 만든 첫 번째 맞춤 퀴즈입니다.',
        updatedAt: Date.now(),
        isCustom: true,
        questions: [
          {
            id: 1,
            question: '우리나라의 국화(나라꽃)는 무엇일까요? 🌸',
            category: '상식',
            timeLimit: 15,
            correctOptionId: 0,
            options: [
              { id: 0, text: '무궁화', shape: 'triangle', color: 'red' },
              { id: 1, text: '진달래', shape: 'square', color: 'blue' },
              { id: 2, text: '해바라기', shape: 'star', color: 'yellow' },
              { id: 3, text: '장미', shape: 'circle', color: 'green' },
            ],
          },
          {
            id: 2,
            question: '지구는 태양 주위를 1년에 한 바퀴씩 돈다. (O / X) 🌍',
            category: '과학',
            timeLimit: 15,
            correctOptionId: 0,
            options: [
              { id: 0, text: 'O (그렇다)', shape: 'triangle', color: 'red' },
              { id: 1, text: 'X (아니다)', shape: 'square', color: 'blue' },
              { id: 2, text: '-', shape: 'star', color: 'yellow' },
              { id: 3, text: '-', shape: 'circle', color: 'green' },
            ],
          },
        ],
      };
      localStorage.setItem(STORAGE_KEY_CUSTOM_LIST, JSON.stringify([initialSample]));
      return [initialSample];
    }
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch (e) {
    console.warn('퀴즈 목록 로드 실패', e);
    return [];
  }
}

// 2. 내 퀴즈 저장 / 수정
export function saveMyQuiz(item: {
  id?: string;
  title: string;
  category?: string;
  description?: string;
  questions: QuizQuestion[];
}): SavedQuizItem {
  const currentList = getMyQuizList();
  const id = item.id || `quiz_${Date.now()}`;
  const now = Date.now();

  const savedItem: SavedQuizItem = {
    id,
    title: item.title.trim() || '우리 반 맞춤 퀴즈 🎈',
    category: item.category?.trim() || '학급 맞춤',
    description: item.description || `총 ${item.questions.length}문항으로 구성된 퀴즈입니다.`,
    updatedAt: now,
    questions: item.questions,
    isCustom: true,
  };

  const existingIdx = currentList.findIndex((q) => q.id === id);
  let updatedList: SavedQuizItem[];

  if (existingIdx >= 0) {
    updatedList = [...currentList];
    updatedList[existingIdx] = savedItem;
  } else {
    updatedList = [savedItem, ...currentList];
  }

  localStorage.setItem(STORAGE_KEY_CUSTOM_LIST, JSON.stringify(updatedList));
  setActiveQuiz(savedItem);
  return savedItem;
}

// 3. 내 퀴즈 삭제
export function deleteMyQuiz(id: string): SavedQuizItem[] {
  const currentList = getMyQuizList();
  const filtered = currentList.filter((q) => q.id !== id);
  localStorage.setItem(STORAGE_KEY_CUSTOM_LIST, JSON.stringify(filtered));
  return filtered;
}

// 4. 추천 프리셋 퀴즈를 내 퀴즈로 복제 (커스터마이징용)
export function clonePresetToMyQuiz(presetId: string): SavedQuizItem | null {
  const preset = PRESET_QUIZ_SETS.find((p) => p.id === presetId);
  if (!preset) return null;

  return saveMyQuiz({
    title: `[복사본] ${preset.title}`,
    category: preset.category,
    description: `${preset.description} (선생님 맞춤 복사본)`,
    questions: JSON.parse(JSON.stringify(preset.questions)),
  });
}

// 5. ★ 무작위(랜덤) 퀴즈 세트 생성 (신규 요구사항) ★
export function generateRandomQuiz(count: number = 10): SavedQuizItem {
  // 1) 전체 10개 프리셋 퀴즈의 모든 100문제 수집
  let allQuestionsPool: QuizQuestion[] = [];
  PRESET_QUIZ_SETS.forEach((set) => {
    allQuestionsPool = allQuestionsPool.concat(set.questions);
  });

  // 2) 선생님이 만든 퀴즈 문항도 수집
  const customQuizzes = getMyQuizList();
  customQuizzes.forEach((set) => {
    allQuestionsPool = allQuestionsPool.concat(set.questions);
  });

  // 3) 중복 제거 (ID 기준)
  const uniquePoolMap = new Map<number, QuizQuestion>();
  allQuestionsPool.forEach((q) => {
    if (!uniquePoolMap.has(q.id)) {
      uniquePoolMap.set(q.id, q);
    }
  });
  const uniquePool = Array.from(uniquePoolMap.values());

  // 4) Fisher-Yates 알고리즘으로 무작위 셔플
  const shuffled = [...uniquePool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  // 5) 원하는 개수만큼 추출 (기본 10문제)
  const selected = shuffled.slice(0, Math.min(count, shuffled.length)).map((q, idx) => ({
    ...q,
    id: Date.now() + idx, // 고유 id 부여
  }));

  const randomQuiz: SavedQuizItem = {
    id: `random_${Date.now()}`,
    title: `🎲 깜짝 무작위 퀴즈 (${selected.length}문제)`,
    category: '무작위 추첨',
    description: `전체 ${uniquePool.length}개 문제 은행에서 무작위로 추출된 퀴즈입니다!`,
    updatedAt: Date.now(),
    questions: selected,
    isCustom: true,
  };

  // 활성 퀴즈로 바로 지정
  setActiveQuiz(randomQuiz);
  return randomQuiz;
}

// 6. 현재 수업에 사용할 활성 퀴즈 지정
export function setActiveQuiz(item: {
  title: string;
  category?: string;
  questions: QuizQuestion[];
}) {
  if (typeof window === 'undefined') return;
  try {
    const payload = {
      title: item.title,
      category: item.category || '기본 상식',
      questions: item.questions,
      setAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY_ACTIVE, JSON.stringify(payload));
  } catch (e) {
    console.warn('활성 퀴즈 저장 실패', e);
  }
}

// 7. 현재 활성 퀴즈 조회
export function getActiveQuiz(): {
  title: string;
  category: string;
  questions: QuizQuestion[];
} {
  if (typeof window === 'undefined') {
    return {
      title: PRESET_QUIZ_SETS[0].title,
      category: PRESET_QUIZ_SETS[0].category,
      questions: PRESET_QUIZ_SETS[0].questions,
    };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY_ACTIVE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.questions && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        return {
          title: parsed.title || PRESET_QUIZ_SETS[0].title,
          category: parsed.category || PRESET_QUIZ_SETS[0].category,
          questions: parsed.questions,
        };
      }
    }
  } catch (e) {}

  return {
    title: PRESET_QUIZ_SETS[0].title,
    category: PRESET_QUIZ_SETS[0].category,
    questions: PRESET_QUIZ_SETS[0].questions,
  };
}
