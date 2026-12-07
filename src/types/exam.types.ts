import { Difficulty, ExamType, QuestionType, Skill } from '@prisma/client'

export interface MatchingPair {
  left: string
  right: string
}

export interface ExamQuestionOptionDTO {
  id: string
  text: string
  order: number
  imageUrl?: string | null
  matchKey?: string | null
}

export interface ExamQuestionDTO {
  id: string
  questionId: string
  globalIndex: number
  order: number
  points: number
  skill: Skill
  type: QuestionType
  difficulty: Difficulty
  content: any
  options: ExamQuestionOptionDTO[]
  sectionTitle?: string
  sectionInstruction?: string
}

export interface ExamSectionDTO {
  id: string
  title: string
  instruction?: string | null
  order: number
  skill?: Skill | null
  timeLimit?: number | null
  questions: ExamQuestionDTO[]
}

export interface ExamTakeDTO {
  id: string
  title: string
  description?: string | null
  type: ExamType
  grade: number
  duration: number
  totalPoints: number
  passingScore?: number | null
  showResult: boolean
  startAt?: string | Date | null
  endAt?: string | Date | null
  maxAttempts?: number | null
  totalQuestions: number
  sections: ExamSectionDTO[]
}

export interface GradeResult {
  isCorrect: boolean | null // null = chờ giáo viên/AI chấm
  score: number
  maxScore: number
  feedback: string
  normalizedAnswer: Record<string, any>
}

