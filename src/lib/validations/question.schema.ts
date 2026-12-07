import { z } from 'zod'
import { ContentStatus, Difficulty, QuestionType, Skill } from '@prisma/client'

export const questionOptionSchema = z.object({
  text: z.string().min(1, 'Nội dung đáp án không được trống'),
  imageUrl: z.string().url().optional().nullable().or(z.literal('')),
  isCorrect: z.boolean().default(false),
  order: z.number().int().min(0).default(0),
  matchKey: z.string().optional().nullable(),
})

export const createQuestionSchema = z.object({
  skill: z.nativeEnum(Skill),
  type: z.nativeEnum(QuestionType).default(QuestionType.MULTIPLE_CHOICE),
  difficulty: z.nativeEnum(Difficulty).default(Difficulty.MEDIUM),
  content: z.record(z.string(), z.any()),
  explanation: z.string().optional().nullable(),
  tags: z.array(z.string()).default([]),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.DRAFT),
  points: z.coerce.number().int().min(1).max(100).default(1),
  topicId: z.string().optional().nullable(),
  options: z.array(questionOptionSchema).default([]),
})

export const questionFilterSchema = z.object({
  skill: z.nativeEnum(Skill).optional(),
  type: z.nativeEnum(QuestionType).optional(),
  difficulty: z.nativeEnum(Difficulty).optional(),
  status: z.nativeEnum(ContentStatus).optional(),
  tag: z.string().optional(),
  topicId: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
})

export const bulkImportQuestionsSchema = z.object({
  questions: z.array(createQuestionSchema).min(1, 'Danh sách câu hỏi import không được trống').max(200),
})

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>
export type QuestionFilterInput = z.infer<typeof questionFilterSchema>

