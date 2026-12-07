import { z } from 'zod'
import { ExamType } from '@prisma/client'

export const examFilterSchema = z.object({
  grade: z.string().optional(),
  type: z.union([z.nativeEnum(ExamType), z.literal('ALL')]).optional(),
})

export const examSubmitSchema = z.object({
  answers: z.record(z.string(), z.any()).default({}),
  timeSpent: z.coerce.number().int().min(0).default(0),
  isAutoSubmit: z.boolean().default(false),
})

export type ExamSubmitInput = z.infer<typeof examSubmitSchema>

