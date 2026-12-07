import { ContentStatus, Difficulty, Lesson, LessonContent, LessonProgress, Skill, Topic, Vocabulary } from '@prisma/client'

export type LessonContentBlockType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'flashcard_set'
  | 'multiple_choice'

export interface TextBlockData {
  html: string
}

export interface ImageBlockData {
  url: string
  caption?: string
}

export interface VideoBlockData {
  url: string
  youtubeId?: string
  title?: string
}

export interface AudioBlockData {
  url: string
  title?: string
  description?: string
  transcript?: string
  duration?: number
}

export interface FlashcardItemData {
  front: string
  back: string
  example?: string
}

export interface FlashcardSetBlockData {
  cards: FlashcardItemData[]
}

export interface MultipleChoiceBlockData {
  question: string
  options: { id?: string; text: string; isCorrect: boolean }[]
  explanation?: string
}

export type LessonWithRelations = Lesson & {
  topic?: Pick<Topic, 'id' | 'title' | 'grade' | 'skill'>
  contents: LessonContent[]
  vocabularies: Vocabulary[]
  progress?: LessonProgress[]
}

export interface LessonFilterParams {
  grade?: number
  skill?: Skill
  topicId?: string
  difficulty?: Difficulty
  status?: ContentStatus
  search?: string
}

