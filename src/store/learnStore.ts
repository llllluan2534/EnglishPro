import { create } from 'zustand'

interface LearnState {
  currentTopicId: string | null
  currentLessonId: string | null
  currentPage: number
  answers: Record<string, boolean>
  startedAt: number | null
  completedLessonIds: string[]

  // Actions
  startLesson: (topicId: string, lessonId: string) => void
  setCurrentPage: (page: number | ((prev: number) => number)) => void
  recordAnswer: (blockId: string, isCorrect: boolean) => void
  markLessonCompleted: (lessonId: string) => void
  getElapsedSeconds: () => number
  getCalculatedScore: () => number | undefined
  resetLessonSession: () => void
}

export const useLearnStore = create<LearnState>((set, get) => ({
  currentTopicId: null,
  currentLessonId: null,
  currentPage: 0,
  answers: {},
  startedAt: null,
  completedLessonIds: [],

  startLesson: (topicId, lessonId) => {
    const state = get()
    // Nếu đang học dở đúng bài đó thì giữ nguyên tiến độ trang hiện tại
    if (state.currentLessonId === lessonId && state.startedAt) {
      return
    }
    set({
      currentTopicId: topicId,
      currentLessonId: lessonId,
      currentPage: 0,
      answers: {},
      startedAt: Date.now(),
    })
  },

  setCurrentPage: (page) =>
    set((state) => ({
      currentPage: typeof page === 'function' ? page(state.currentPage) : page,
    })),

  recordAnswer: (blockId, isCorrect) =>
    set((state) => ({
      answers: {
        ...state.answers,
        [blockId]: isCorrect,
      },
    })),

  markLessonCompleted: (lessonId) =>
    set((state) => ({
      completedLessonIds: state.completedLessonIds.includes(lessonId)
        ? state.completedLessonIds
        : [...state.completedLessonIds, lessonId],
    })),

  getElapsedSeconds: () => {
    const { startedAt } = get()
    if (!startedAt) return 0
    return Math.max(1, Math.floor((Date.now() - startedAt) / 1000))
  },

  getCalculatedScore: () => {
    const { answers } = get()
    const keys = Object.keys(answers)
    if (keys.length === 0) return undefined
    const correctCount = Object.values(answers).filter(Boolean).length
    return Math.round((correctCount / keys.length) * 100)
  },

  resetLessonSession: () =>
    set({
      currentTopicId: null,
      currentLessonId: null,
      currentPage: 0,
      answers: {},
      startedAt: null,
    }),
}))

