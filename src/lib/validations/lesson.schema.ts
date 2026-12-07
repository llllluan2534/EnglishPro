import { z } from 'zod'
import { Skill, Difficulty, ContentStatus } from '@prisma/client'

export const lessonFilterSchema = z.object({
  grade: z.coerce.number().int().min(10).max(12).optional(),
  skill: z.nativeEnum(Skill).optional(),
  topicId: z.string().min(1).optional(),
  difficulty: z.nativeEnum(Difficulty).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

export type LessonFilterInput = z.infer<typeof lessonFilterSchema>

export const lessonContentBlockSchema = z.object({
  id: z.string().optional(),
  order: z.number().int().min(0),
  type: z.enum(['text', 'image', 'video', 'audio', 'flashcard_set', 'multiple_choice']),
  content: z.record(z.string(), z.any()),
})

export const vocabularySchema = z.object({
  id: z.string().optional(),
  word: z.string().min(1, 'Từ vựng không được để trống'),
  pronunciation: z.string().optional().nullable(),
  partOfSpeech: z.string().optional().nullable(),
  definition: z.string().min(1, 'Nghĩa tiếng Việt không được để trống'),
  example: z.string().optional().nullable(),
  imageUrl: z.string().url().optional().nullable().or(z.literal('')),
  audioUrl: z.string().url().optional().nullable().or(z.literal('')),
})

export const createLessonSchema = z.object({
  topicId: z.string().min(1, 'Vui lòng chọn chủ đề'),
  title: z.string().min(2, 'Tiêu đề bài học phải có ít nhất 2 ký tự'),
  description: z.string().optional().nullable(),
  thumbnail: z.string().optional().nullable(),
  order: z.coerce.number().int().min(0).default(0),
  duration: z.coerce.number().int().min(1).optional().nullable(),
  skill: z.nativeEnum(Skill),
  difficulty: z.nativeEnum(Difficulty).default(Difficulty.MEDIUM),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
  contents: z.array(lessonContentBlockSchema).optional().default([]),
  vocabularies: z.array(vocabularySchema).optional().default([]),
})

export const updateLessonSchema = createLessonSchema.partial()

export const lessonProgressSchema = z.object({
  lessonId: z.string().min(1, 'lessonId là bắt buộc'),
  isCompleted: z.boolean().optional().default(true),
  timeSpent: z.number().int().min(0).optional(),
  score: z.number().min(0).max(100).optional().nullable(),
})

export type LessonProgressInput = z.infer<typeof lessonProgressSchema>

