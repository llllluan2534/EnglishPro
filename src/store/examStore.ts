import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export interface ExamDraftSession {
  examId: string
  startedAt: number
  currentIndex: number
  answers: Record<string, any>
  flaggedIds: string[]
}

interface ExamStoreState {
  drafts: Record<string, ExamDraftSession>

  initExamSession: (examId: string) => ExamDraftSession
  setAnswer: (examId: string, questionId: string, answer: any) => void
  toggleFlag: (examId: string, questionId: string) => void
  setCurrentIndex: (examId: string, index: number) => void
  clearExamDraft: (examId: string) => void
  getDraft: (examId: string) => ExamDraftSession | undefined
}

export const useExamStore = create<ExamStoreState>()(
  persist(
    (set, get) => ({
      drafts: {},

      initExamSession: (examId) => {
        const existing = get().drafts[examId]
        if (existing) return existing

        const fresh: ExamDraftSession = {
          examId,
          startedAt: Date.now(),
          currentIndex: 0,
          answers: {},
          flaggedIds: [],
        }

        set((state) => ({
          drafts: {
            ...state.drafts,
            [examId]: fresh,
          },
        }))

        return fresh
      },

      setAnswer: (examId, questionId, answer) =>
        set((state) => {
          const current = state.drafts[examId] ?? {
            examId,
            startedAt: Date.now(),
            currentIndex: 0,
            answers: {},
            flaggedIds: [],
          }
          return {
            drafts: {
              ...state.drafts,
              [examId]: {
                ...current,
                answers: {
                  ...current.answers,
                  [questionId]: answer,
                },
              },
            },
          }
        }),

      toggleFlag: (examId, questionId) =>
        set((state) => {
          const current = state.drafts[examId] ?? {
            examId,
            startedAt: Date.now(),
            currentIndex: 0,
            answers: {},
            flaggedIds: [],
          }
          const exists = current.flaggedIds.includes(questionId)
          const nextFlagged = exists
            ? current.flaggedIds.filter((id) => id !== questionId)
            : [...current.flaggedIds, questionId]

          return {
            drafts: {
              ...state.drafts,
              [examId]: {
                ...current,
                flaggedIds: nextFlagged,
              },
            },
          }
        }),

      setCurrentIndex: (examId, index) =>
        set((state) => {
          const current = state.drafts[examId]
          if (!current) return state
          return {
            drafts: {
              ...state.drafts,
              [examId]: {
                ...current,
                currentIndex: index,
              },
            },
          }
        }),

      clearExamDraft: (examId) =>
        set((state) => {
          const next = { ...state.drafts }
          delete next[examId]
          return { drafts: next }
        }),

      getDraft: (examId) => get().drafts[examId],
    }),
    {
      name: 'englishpro-exam-drafts-v1',
      storage: createJSONStorage(() => localStorage),
    }
  )
)

