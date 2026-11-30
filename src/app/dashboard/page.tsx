'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { QuizQuestion, QuizOption } from '@/types/quiz';
import { PRESET_QUIZ_SETS, QuizSet } from '@/lib/mockData';
import {
  getMyQuizList,
  saveMyQuiz,
  deleteMyQuiz,
  clonePresetToMyQuiz,
  generateRandomQuiz,
  setActiveQuiz,
  getActiveQuiz,
  SavedQuizItem,
} from '@/lib/quizStorage';
import { OPTION_THEMES, OptionShapeIcon } from '@/components/common/OptionShape';
import { Logo } from '@/components/common/Logo';
import { SoundToggle } from '@/components/common/SoundToggle';
import { TeacherAuthGuard } from '@/components/common/TeacherAuthGuard';
import {
  Plus,
  Trash2,
  Play,
  ArrowLeft,
  CheckCircle,
  Copy,
  Edit3,
  BookOpen,
  Sparkles,
  Clock,
  Layers,
  Save,
  Check,
  ChevronDown,
  ChevronUp,
  FolderCheck,
  Dices,
  Search,
  PenSquare,
  Wand2,
} from 'lucide-react';
import { sounds } from '@/lib/sounds';

function TeacherDashboardContent() {
  const router = useRouter();

  // 대시보드 뷰 모드: 'hub' (간단 선택 허브) vs 'editor' (편집 스튜디오)
  const [activeTab, setActiveTab] = useState<'hub' | 'editor'>('hub');

  // 4대 선택 모드: 'all' (전체) | 'custom' (내가 만든 퀴즈) | 'preset' (추천 테마) | 'random' (무작위)
  const [hubMode, setHubMode] = useState<'all' | 'custom' | 'preset' | 'random'>('all');

  // 검색어 필터
  const [searchQuery, setSearchQuery] = useState('');

  // 내 퀴즈 목록
  const [myQuizList, setMyQuizList] = useState<SavedQuizItem[]>([]);
  const [previewQuizId, setPreviewQuizId] = useState<string | null>(null);

  // 현재 수업 활성 퀴즈
  const [currentActiveQuiz, setCurrentActiveQuiz] = useState(getActiveQuiz());

  // 편집기(Editor) 상태
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [editorTitle, setEditorTitle] = useState('우리 반 머리 톡톡 퀴즈 🎈');
  const [editorCategory, setEditorCategory] = useState('학급 맞춤');
  const [editorQuestions, setEditorQuestions] = useState<QuizQuestion[]>([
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
  ]);
  const [selectedQuestionIndex, setSelectedQuestionIndex] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  useEffect(() => {
    loadLibrary();
    setCurrentActiveQuiz(getActiveQuiz());
  }, []);

  const loadLibrary = () => {
    const list = getMyQuizList();
    setMyQuizList(list);
  };

  // 1. 특정 퀴즈로 바로 방 열기
  const handleStartGameWithQuiz = (item: {
    title: string;
    category?: string;
    questions: QuizQuestion[];
  }) => {
    sounds.tick();
    setActiveQuiz(item);
    setCurrentActiveQuiz(getActiveQuiz());
    router.push('/host?start=1');
  };

  // 2. ★ 무작위(랜덤) 퀴즈 원클릭 생성 & 바로 방 열기 ★
  const handleStartRandomQuiz = (count: number = 10) => {
    sounds.tick();
    const randomQuiz = generateRandomQuiz(count);
    showToast(`전체 문제 은행에서 무작위 ${randomQuiz.questions.length}문제를 추첨했습니다! 🎲`);
    setTimeout(() => {
      router.push('/host?random=1');
    }, 400);
  };

  // 3. 새 퀴즈 만들기 시작
  const handleStartNewQuiz = () => {
    sounds.tick();
    setEditingQuizId(null);
    setEditorTitle('새로운 우리 반 퀴즈 🎈');
    setEditorCategory('학급 맞춤');
    setEditorQuestions([
      {
        id: Date.now(),
        question: '',
        category: '일반',
        timeLimit: 15,
        correctOptionId: 0,
        options: [
          { id: 0, text: '', shape: 'triangle', color: 'red' },
          { id: 1, text: '', shape: 'square', color: 'blue' },
          { id: 2, text: '', shape: 'star', color: 'yellow' },
          { id: 3, text: '', shape: 'circle', color: 'green' },
        ],
      },
    ]);
    setSelectedQuestionIndex(0);
    setActiveTab('editor');
  };

  // 4. 기존 퀴즈를 편집기로 불러와서 수정
  const handleEditQuiz = (quiz: {
    id?: string;
    title: string;
    category?: string;
    questions: QuizQuestion[];
  }) => {
    sounds.tick();
    setEditingQuizId(quiz.id || null);
    setEditorTitle(quiz.title);
    setEditorCategory(quiz.category || '학급 맞춤');
    setEditorQuestions(JSON.parse(JSON.stringify(quiz.questions)));
    setSelectedQuestionIndex(0);
    setActiveTab('editor');
    showToast(`'${quiz.title}' 편집 모드로 전환되었습니다.`);
  };

  // 5. 추천 퀴즈를 내 퀴즈로 복제하여 편집
  const handleClonePreset = (presetId: string) => {
    sounds.tick();
    const cloned = clonePresetToMyQuiz(presetId);
    if (cloned) {
      loadLibrary();
      showToast(`'${cloned.title}'이(가) 내 퀴즈 보관함에 복사되었습니다!`);
    }
  };

  // 6. 내 퀴즈 삭제
  const handleDeleteQuiz = (id: string, title: string) => {
    if (confirm(`'${title}' 퀴즈를 정말 삭제하시겠습니까?`)) {
      sounds.tick();
      deleteMyQuiz(id);
      loadLibrary();
      showToast('퀴즈가 삭제되었습니다.');
    }
  };

  // 7. 편집기 저장
  const handleSaveEditor = (startImmediately: boolean = false) => {
    const emptyQ = editorQuestions.find((q) => !q.question.trim());
    if (emptyQ) {
      alert('비어 있는 문제 질문이 있습니다. 모든 문제를 작성해주세요.');
      return;
    }

    sounds.tick();
    const saved = saveMyQuiz({
      id: editingQuizId || undefined,
      title: editorTitle,
      category: editorCategory,
      questions: editorQuestions,
    });

    loadLibrary();
    setCurrentActiveQuiz(getActiveQuiz());
    showToast(`'${saved.title}' 저장이 완료되었습니다!`);

    if (startImmediately) {
      handleStartGameWithQuiz(saved);
    } else {
      setActiveTab('hub');
    }
  };

  // 편집기 문항 업데이트 헬퍼
  const currentEditingQ = editorQuestions[selectedQuestionIndex];
  const updateCurrentQ = (updater: (prev: QuizQuestion) => QuizQuestion) => {
    setEditorQuestions((prev) =>
      prev.map((q, i) => (i === selectedQuestionIndex ? updater(q) : q))
    );
  };

  // 필터링된 퀴즈 목록 계산
  const filteredMyQuizList = myQuizList.filter(
    (q) =>
      q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredPresetList = PRESET_QUIZ_SETS.filter(
    (q) =>
      q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/70">
      {/* 알림 토스트 */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white px-5 py-2.5 rounded-2xl shadow-2xl z-50 animate-pop flex items-center gap-2 text-sm font-bold border border-slate-700">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 상단 간결 헤더 바 */}
      <header className="bg-white border-b border-slate-200 px-4 md:px-8 py-3.5 shadow-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/')}
              className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl transition text-slate-600"
              title="홈으로 돌아가기"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <Logo size="sm" showSlogan={false} />
            <span className="hidden md:inline-block bg-indigo-100 text-indigo-800 text-xs font-black px-2.5 py-1 rounded-full border border-indigo-200">
              선생님 퀴즈 허브 👑
            </span>
          </div>

          {/* 중앙 모드 스위처: 허브 vs 편집 스튜디오 */}
          <div className="flex bg-slate-100 p-1 rounded-2xl text-xs md:text-sm font-black border border-slate-200">
            <button
              onClick={() => setActiveTab('hub')}
              className={`px-4 py-2 rounded-xl transition flex items-center gap-2 ${
                activeTab === 'hub'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>간편 선택 허브</span>
            </button>
            <button
              onClick={() => setActiveTab('editor')}
              className={`px-4 py-2 rounded-xl transition flex items-center gap-2 ${
                activeTab === 'editor'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Edit3 className="w-4 h-4" />
              <span>문제 만들기 & 편집</span>
            </button>
          </div>

          {/* 우측 퀵 방 열기 & 사운드 */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/host')}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs md:text-sm rounded-xl shadow-md shadow-emerald-100 btn-3d transition"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>수업 방 열기</span>
            </button>
            <SoundToggle />
          </div>
        </div>
      </header>

      {/* 메인 콘텐츠 영역 */}
      <main className="flex-1 max-w-6xl mx-auto w-full p-4 md:p-8">
        {/* ======================================================== */}
        {/* TAB 1: 간편 선택 허브 (4대 모드: 전체 / 내 퀴즈 / 추천 / 무작위) */}
        {/* ======================================================== */}
        {activeTab === 'hub' && (
          <div className="space-y-6 animate-pop">
            {/* ★ 4대 메인 선택 대형 카드 (한눈에 고르는 심플한 선택 화면) ★ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. 무작위 깜짝 퀴즈 (신규 원클릭 시작) */}
              <div
                onClick={() => handleStartRandomQuiz(10)}
                className="bg-gradient-to-br from-violet-500 to-indigo-600 text-white rounded-3xl p-5 shadow-lg border-2 border-indigo-400 cursor-pointer transform transition hover:scale-[1.03] active:scale-95 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="p-3 bg-white/20 rounded-2xl text-2xl group-hover:rotate-12 transition">
                      🎲
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                      원클릭 즉시 시작
                    </span>
                  </div>
                  <h3 className="text-xl font-black">무작위 깜짝 퀴즈</h3>
                  <p className="text-xs text-indigo-100 font-medium mt-1">
                    전체 100+ 문제 중 무작위 10문제를 쏙쏙 뽑아 바로 수업 시작!
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-white/20 flex items-center justify-between text-xs font-black">
                  <span>10문제 자동 추첨</span>
                  <span className="bg-white text-indigo-900 px-3 py-1 rounded-xl shadow flex items-center gap-1">
                    <Play className="w-3.5 h-3.5 fill-current" /> 바로 시작
                  </span>
                </div>
              </div>

              {/* 2. 내가 만든 퀴즈 */}
              <div
                onClick={() => setHubMode('custom')}
                className={`rounded-3xl p-5 shadow-sm border-3 cursor-pointer transition flex flex-col justify-between ${
                  hubMode === 'custom'
                    ? 'border-amber-400 bg-amber-50/70 ring-4 ring-amber-100'
                    : 'bg-white border-slate-200 hover:border-amber-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="p-3 bg-amber-100 rounded-2xl text-2xl">✏️</span>
                    <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                      선생님 맞춤
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-slate-800">내가 만든 퀴즈</h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">
                    직접 출제하고 수정한 맞춤 퀴즈 모음 ({myQuizList.length}세트)
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-700">목록 보기</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStartNewQuiz();
                    }}
                    className="p-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold"
                    title="새 퀴즈 만들기"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 3. 추천 10대 테마 */}
              <div
                onClick={() => setHubMode('preset')}
                className={`rounded-3xl p-5 shadow-sm border-3 cursor-pointer transition flex flex-col justify-between ${
                  hubMode === 'preset'
                    ? 'border-indigo-500 bg-indigo-50/70 ring-4 ring-indigo-100'
                    : 'bg-white border-slate-200 hover:border-indigo-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="p-3 bg-indigo-100 rounded-2xl text-2xl">📚</span>
                    <span className="text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-900 px-2 py-0.5 rounded-full">
                      교과 & 상식
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-slate-800">추천 10대 테마</h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">
                    과학, 속담, 수학, 역사 등 완성형 100문제 (10세트)
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-indigo-600">
                  <span>테마별 선택</span>
                  <span>10개 카테고리 →</span>
                </div>
              </div>

              {/* 4. 전체 검색 & 둘러보기 */}
              <div
                onClick={() => setHubMode('all')}
                className={`rounded-3xl p-5 shadow-sm border-3 cursor-pointer transition flex flex-col justify-between ${
                  hubMode === 'all'
                    ? 'border-slate-800 bg-slate-50 ring-4 ring-slate-200'
                    : 'bg-white border-slate-200 hover:border-slate-400'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="p-3 bg-slate-100 rounded-2xl text-2xl">🔍</span>
                    <span className="text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                      통합 검색
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-slate-800">전체 문제 은행</h3>
                  <p className="text-xs text-slate-500 font-medium mt-1">
                    키워드로 원하는 문제를 한 번에 검색 ({myQuizList.length + PRESET_QUIZ_SETS.length}세트)
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600">
                  <span>전체 목록</span>
                  <span>검색 & 필터 →</span>
                </div>
              </div>
            </div>

            {/* 현재 활성 퀴즈 바 */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-600 text-white rounded-xl">
                  <FolderCheck className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-indigo-600">
                    현재 선택된 퀴즈: {currentActiveQuiz.category}
                  </span>
                  <p className="text-base font-black text-slate-800">
                    {currentActiveQuiz.title} ({currentActiveQuiz.questions.length}문제)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleStartGameWithQuiz(currentActiveQuiz)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs md:text-sm font-black btn-3d shadow-sm flex items-center gap-1.5"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>이 퀴즈로 바로 방 열기</span>
                </button>
              </div>
            </div>

            {/* 검색창 & 모드 인디케이터 바 */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-slate-800">
                  {hubMode === 'all' && '🔍 전체 퀴즈 목록'}
                  {hubMode === 'custom' && '✏️ 내가 만든 퀴즈 목록'}
                  {hubMode === 'preset' && '📚 추천 10대 테마 퀴즈'}
                  {hubMode === 'random' && '🎲 무작위 퀴즈'}
                </h2>
                <span className="text-xs font-bold text-slate-400">
                  (총 {hubMode === 'custom' ? filteredMyQuizList.length : hubMode === 'preset' ? filteredPresetList.length : filteredMyQuizList.length + filteredPresetList.length}개)
                </span>
              </div>

              {/* 키워드 검색 인풋 */}
              <div className="relative min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="제목, 카테고리 검색..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-white focus:border-indigo-500 focus:outline-none transition"
                />
              </div>
            </div>

            {/* 간결한 퀴즈 카드 목록 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. 내가 만든 퀴즈 목록 노출 */}
              {(hubMode === 'all' || hubMode === 'custom') &&
                filteredMyQuizList.map((quiz) => {
                  const isCurrent = currentActiveQuiz.title === quiz.title;
                  const isPreviewOpen = previewQuizId === quiz.id;

                  return (
                    <div
                      key={quiz.id}
                      className={`bg-white rounded-2xl p-4 border-2 transition shadow-sm hover:shadow flex flex-col justify-between ${
                        isCurrent
                          ? 'border-amber-400 bg-amber-50/20'
                          : 'border-slate-200 hover:border-amber-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="bg-amber-100 text-amber-900 text-[10px] font-black px-2 py-0.5 rounded-full border border-amber-200">
                            ✏️ 내 맞춤 퀴즈
                          </span>
                          <span className="text-[11px] font-bold text-slate-400">
                            {quiz.questions.length}문제
                          </span>
                        </div>

                        <h3 className="font-black text-slate-800 text-base line-clamp-1">
                          {quiz.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          {quiz.description || `${quiz.category} • 맞춤 출제`}
                        </p>

                        {/* 미리보기 토글 */}
                        <button
                          onClick={() => setPreviewQuizId(isPreviewOpen ? null : quiz.id)}
                          className="mt-2 text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
                        >
                          <span>{isPreviewOpen ? '문제 닫기' : '문제 미리보기'}</span>
                          {isPreviewOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>

                        {isPreviewOpen && (
                          <div className="mt-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 max-h-36 overflow-y-auto space-y-1 text-xs animate-pop">
                            {quiz.questions.map((q, idx) => (
                              <div key={q.id} className="flex items-start gap-1 text-slate-700">
                                <span className="font-black text-amber-600 shrink-0">Q{idx + 1}.</span>
                                <span className="truncate">{q.question}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 액션 버튼 */}
                      <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleEditQuiz(quiz)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition flex items-center gap-1"
                            title="수정하기"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>수정</span>
                          </button>
                          <button
                            onClick={() => handleDeleteQuiz(quiz.id, quiz.title)}
                            className="p-1.5 bg-slate-100 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg text-xs font-bold transition"
                            title="삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          onClick={() => handleStartGameWithQuiz(quiz)}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-black transition btn-3d shadow-sm flex items-center gap-1"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>이 퀴즈로 방 열기</span>
                        </button>
                      </div>
                    </div>
                  );
                })}

              {/* 2. 추천 10대 프리셋 퀴즈 목록 노출 */}
              {(hubMode === 'all' || hubMode === 'preset') &&
                filteredPresetList.map((preset, index) => {
                  const isCurrent = currentActiveQuiz.title === preset.title;
                  const isPreviewOpen = previewQuizId === preset.id;

                  return (
                    <div
                      key={preset.id}
                      className={`bg-white rounded-2xl p-4 border-2 transition shadow-sm hover:shadow flex flex-col justify-between ${
                        isCurrent
                          ? 'border-indigo-500 bg-indigo-50/20'
                          : 'border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="bg-indigo-50 text-indigo-700 text-[10px] font-black px-2 py-0.5 rounded-full border border-indigo-200 flex items-center gap-1">
                            <span>{preset.icon}</span>
                            <span>{preset.category}</span>
                          </span>
                          <span className="text-[11px] font-bold text-slate-400">
                            {preset.questions.length}문제
                          </span>
                        </div>

                        <h3 className="font-black text-slate-800 text-base line-clamp-1">
                          {preset.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          {preset.description}
                        </p>

                        {/* 미리보기 토글 */}
                        <button
                          onClick={() => setPreviewQuizId(isPreviewOpen ? null : preset.id)}
                          className="mt-2 text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
                        >
                          <span>{isPreviewOpen ? '문제 닫기' : '문제 미리보기'}</span>
                          {isPreviewOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>

                        {isPreviewOpen && (
                          <div className="mt-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 max-h-36 overflow-y-auto space-y-1 text-xs animate-pop">
                            {preset.questions.map((q, idx) => (
                              <div key={q.id} className="flex items-start gap-1 text-slate-700">
                                <span className="font-black text-indigo-600 shrink-0">Q{idx + 1}.</span>
                                <span className="truncate">{q.question}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 액션 버튼 */}
                      <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          onClick={() => handleClonePreset(preset.id)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 rounded-lg text-xs font-bold transition flex items-center gap-1"
                          title="내 퀴즈로 복사하여 문제 수정"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>복제 편집</span>
                        </button>

                        <button
                          onClick={() => handleStartGameWithQuiz(preset)}
                          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-black transition btn-3d shadow-sm flex items-center gap-1"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>이 퀴즈로 방 열기</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: 문제 만들기 & 편집 스튜디오 */}
        {/* ======================================================== */}
        {activeTab === 'editor' && (
          <div className="space-y-6 animate-pop">
            {/* 편집기 상단 툴바 */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex-1 min-w-[280px]">
                <span className="text-[11px] font-black text-indigo-600 uppercase tracking-wider block mb-1">
                  퀴즈 세트 제목 & 카테고리
                </span>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={editorTitle}
                    onChange={(e) => setEditorTitle(e.target.value)}
                    className="text-xl md:text-2xl font-black bg-slate-50 hover:bg-white focus:bg-white border-2 border-slate-200 focus:border-indigo-600 rounded-2xl px-3.5 py-1.5 text-slate-800 transition flex-1"
                    placeholder="퀴즈 세트 제목 입력"
                  />
                  <input
                    type="text"
                    value={editorCategory}
                    onChange={(e) => setEditorCategory(e.target.value)}
                    className="text-xs md:text-sm font-bold bg-slate-50 border-2 border-slate-200 focus:border-indigo-600 rounded-2xl px-3 py-2 text-slate-700 w-32"
                    placeholder="카테고리"
                  />
                </div>
              </div>

              {/* 저장 및 완료 액션 */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSaveEditor(false)}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-2xl text-xs md:text-sm font-black border border-indigo-200 transition"
                >
                  <Save className="w-4 h-4" />
                  <span>보관함에 저장</span>
                </button>
                <button
                  onClick={() => handleSaveEditor(true)}
                  className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs md:text-sm font-black btn-3d shadow-md shadow-emerald-100 transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>저장하고 바로 방 열기</span>
                </button>
              </div>
            </div>

            {/* 2열 편집 레이아웃 (좌: 문항 리스트 / 우: 상세 문제 편집) */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {/* 좌측 사이드바: 문제 목록 */}
              <div className="md:col-span-1 bg-white rounded-3xl p-4 shadow-sm border border-slate-200 flex flex-col justify-between max-h-[75vh]">
                <div>
                  <div className="flex items-center justify-between mb-3 px-1">
                    <span className="font-extrabold text-sm text-slate-700 flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      문제 목록 ({editorQuestions.length})
                    </span>
                  </div>

                  <div className="space-y-2 overflow-y-auto max-h-[55vh] pr-1">
                    {editorQuestions.map((q, idx) => (
                      <div
                        key={q.id}
                        onClick={() => setSelectedQuestionIndex(idx)}
                        className={`p-3 rounded-2xl cursor-pointer border-2 transition flex items-center justify-between group ${
                          selectedQuestionIndex === idx
                            ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                            : 'border-slate-100 bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span
                            className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                              selectedQuestionIndex === idx
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-700 truncate">
                            {q.question || '(지문 없음)'}
                          </span>
                        </div>

                        {editorQuestions.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const filtered = editorQuestions.filter((_, i) => i !== idx);
                              setEditorQuestions(filtered);
                              if (selectedQuestionIndex >= filtered.length) {
                                setSelectedQuestionIndex(filtered.length - 1);
                              }
                            }}
                            title="문제 삭제"
                            className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 text-slate-400 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => {
                    const newQ: QuizQuestion = {
                      id: Date.now(),
                      question: '',
                      category: editorCategory || '일반',
                      timeLimit: 15,
                      correctOptionId: 0,
                      options: [
                        { id: 0, text: '', shape: 'triangle', color: 'red' },
                        { id: 1, text: '', shape: 'square', color: 'blue' },
                        { id: 2, text: '', shape: 'star', color: 'yellow' },
                        { id: 3, text: '', shape: 'circle', color: 'green' },
                      ],
                    };
                    setEditorQuestions([...editorQuestions, newQ]);
                    setSelectedQuestionIndex(editorQuestions.length);
                  }}
                  className="w-full mt-3 py-3 rounded-2xl border-2 border-dashed border-indigo-300 text-indigo-700 hover:bg-indigo-50 font-extrabold text-sm flex items-center justify-center gap-2 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>새 문제 추가</span>
                </button>
              </div>

              {/* 우측 메인: 선택된 문제 상세 편집 카드 */}
              {currentEditingQ && (
                <div className="md:col-span-3 bg-white rounded-3xl p-6 shadow-md border-2 border-slate-100 flex flex-col justify-between">
                  <div>
                    {/* 문제 헤더 설정 (문항 번호, 시간 제한, 유형) */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="bg-indigo-600 text-white text-xs font-black px-3 py-1.5 rounded-xl">
                          문제 {selectedQuestionIndex + 1}
                        </span>
                        <input
                          type="text"
                          value={currentEditingQ.category || ''}
                          onChange={(e) =>
                            updateCurrentQ((q) => ({ ...q, category: e.target.value }))
                          }
                          placeholder="소주제/태그"
                          className="text-xs font-bold px-3 py-1.5 bg-slate-100 rounded-xl border border-slate-200 focus:outline-none w-28"
                        />
                      </div>

                      <div className="flex items-center gap-3">
                        {/* 4지선다 vs OX 전환 */}
                        <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => {
                              updateCurrentQ((q) => ({
                                ...q,
                                options: [
                                  { id: 0, text: q.options[0]?.text || '', shape: 'triangle', color: 'red' },
                                  { id: 1, text: q.options[1]?.text || '', shape: 'square', color: 'blue' },
                                  { id: 2, text: q.options[2]?.text === '-' ? '' : q.options[2]?.text || '', shape: 'star', color: 'yellow' },
                                  { id: 3, text: q.options[3]?.text === '-' ? '' : q.options[3]?.text || '', shape: 'circle', color: 'green' },
                                ],
                              }));
                            }}
                            className={`px-3 py-1 rounded-lg transition ${
                              currentEditingQ.options[2]?.text !== '-'
                                ? 'bg-white shadow text-indigo-700 font-black'
                                : 'text-slate-500'
                            }`}
                          >
                            4지선다
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateCurrentQ((q) => ({
                                ...q,
                                options: [
                                  { id: 0, text: 'O (그렇다)', shape: 'triangle', color: 'red' },
                                  { id: 1, text: 'X (아니다)', shape: 'square', color: 'blue' },
                                  { id: 2, text: '-', shape: 'star', color: 'yellow' },
                                  { id: 3, text: '-', shape: 'circle', color: 'green' },
                                ],
                                correctOptionId: 0,
                              }));
                            }}
                            className={`px-3 py-1 rounded-lg transition ${
                              currentEditingQ.options[2]?.text === '-'
                                ? 'bg-white shadow text-indigo-700 font-black'
                                : 'text-slate-500'
                            }`}
                          >
                            OX 퀴즈
                          </button>
                        </div>

                        {/* 제한 시간 설정 */}
                        <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>시간:</span>
                          <select
                            value={currentEditingQ.timeLimit}
                            onChange={(e) =>
                              updateCurrentQ((q) => ({
                                ...q,
                                timeLimit: parseInt(e.target.value, 10),
                              }))
                            }
                            className="bg-transparent font-extrabold focus:outline-none"
                          >
                            <option value={10}>10초</option>
                            <option value={15}>15초</option>
                            <option value={20}>20초</option>
                            <option value={30}>30초</option>
                            <option value={60}>60초</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* 지문 입력창 */}
                    <div className="mb-6">
                      <label className="block text-xs font-bold text-slate-500 mb-2">
                        문제 지문 (질문 내용 입력)
                      </label>
                      <textarea
                        rows={3}
                        value={currentEditingQ.question}
                        onChange={(e) =>
                          updateCurrentQ((q) => ({ ...q, question: e.target.value }))
                        }
                        placeholder="예: 대한민국의 수도는 어디일까요? 🏛️"
                        className="w-full p-4 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 focus:outline-none text-base md:text-lg font-bold text-slate-800 placeholder:text-slate-300 resize-none transition"
                      />
                    </div>

                    {/* 4개 보기 입력 그리드 */}
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-2">
                        보기 내용 입력 & 정답 선택 (체크된 보기가 정답입니다)
                      </label>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {currentEditingQ.options.map((opt) => {
                          const theme = OPTION_THEMES[opt.id];
                          const isCorrect = currentEditingQ.correctOptionId === opt.id;
                          const isHiddenOx = currentEditingQ.options[2]?.text === '-' && opt.id >= 2;

                          if (isHiddenOx) return null;

                          return (
                            <div
                              key={opt.id}
                              className={`rounded-2xl p-3 border-2 transition flex items-center gap-3 ${
                                isCorrect
                                  ? 'border-emerald-500 bg-emerald-50/50 shadow-sm'
                                  : 'border-slate-200 bg-white'
                              }`}
                            >
                              <div
                                className={`p-2.5 rounded-xl ${theme.bg} ${theme.text} shrink-0`}
                              >
                                <OptionShapeIcon id={opt.id} className="w-5 h-5" />
                              </div>

                              <input
                                type="text"
                                value={opt.text}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateCurrentQ((q) => ({
                                    ...q,
                                    options: q.options.map((o) =>
                                      o.id === opt.id ? { ...o, text: val } : o
                                    ),
                                  }));
                                }}
                                placeholder={`보기 ${opt.id + 1} 입력`}
                                className="flex-1 font-bold text-slate-800 focus:outline-none bg-transparent"
                              />

                              <button
                                type="button"
                                onClick={() =>
                                  updateCurrentQ((q) => ({
                                    ...q,
                                    correctOptionId: opt.id,
                                  }))
                                }
                                className={`p-1.5 rounded-xl text-xs font-black flex items-center gap-1 transition ${
                                  isCorrect
                                    ? 'bg-emerald-600 text-white shadow'
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-500'
                                }`}
                              >
                                <CheckCircle className="w-4 h-4" />
                                <span>정답</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <p className="mt-6 text-xs text-slate-400 font-semibold text-center">
                    💡 상단의 [보관함에 저장]을 누르면 언제든 다시 불러올 수 있으며, [저장하고 바로 방 열기]로 즉시 수업을 시작할 수 있습니다!
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function TeacherDashboardPage() {
  return (
    <TeacherAuthGuard>
      <TeacherDashboardContent />
    </TeacherAuthGuard>
  );
}
