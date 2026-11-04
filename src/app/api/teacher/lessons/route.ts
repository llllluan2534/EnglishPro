import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Prisma, type Skill, type ContentStatus } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

// Content block schema – linh hoạt theo loại
const ContentBlockSchema = z.object({
  order: z.number().int().min(0),
  type: z.enum(['text', 'image', 'video', 'audio', 'flashcard_set']),
  // Zod v4: z.record phải có 2 args (keyType, valueType)
  content: z.record(z.string(), z.unknown()),
})

const VocabularyItemSchema = z.object({
  id: z.string().optional(),
  word: z.string().min(1, 'Từ vựng không được để trống'),
  pronunciation: z.string().optional().nullable(),
  partOfSpeech: z.string().optional().nullable(),
  definition: z.string().min(1, 'Nghĩa tiếng Việt không được để trống'),
  example: z.string().optional().nullable(),
})

const CreateLessonSchema = z.object({
  topicId: z.string().optional().nullable(),
  topicName: z.string().optional().nullable(),
  grade: z.number().int().min(10).max(12).default(12),
  title: z.string().min(1, 'Tiêu đề không được để trống').max(200),
  description: z.string().optional(),
  // Zod v4: dùng z.enum([...]) thay vì z.nativeEnum()
  skill: z.enum(['READING', 'LISTENING', 'WRITING', 'SPEAKING', 'GRAMMAR', 'VOCABULARY']).default('READING'),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).default('MEDIUM'),
  order: z.number().int().min(1).default(1),
  duration: z.number().int().min(1).optional(),
  status: z.enum(['DRAFT', 'PENDING', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  blocks: z.array(ContentBlockSchema).default([]),
  vocabularies: z.array(VocabularyItemSchema).default([]),
})

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })
  }

  const body = await req.json()
  const parsed = CreateLessonSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Dữ liệu không hợp lệ', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const { topicId, topicName, grade, title, description, skill, difficulty, order, duration, status, blocks, vocabularies } = parsed.data

  let targetTopicId = topicId?.trim() || null

  // 1. Nếu người dùng tự gõ tên chủ đề mới (Custom topicName)
  if (topicName && topicName.trim()) {
    const trimmedTopicName = topicName.trim()
    let foundTopic = await prisma.topic.findFirst({
      where: {
        title: { equals: trimmedTopicName, mode: 'insensitive' },
        grade,
      },
      select: { id: true },
    })

    if (!foundTopic) {
      foundTopic = await prisma.topic.create({
        data: {
          title: trimmedTopicName,
          grade,
          order: 1,
          status: 'PUBLISHED',
        },
        select: { id: true },
      })
    }
    targetTopicId = foundTopic.id
  } else if (!targetTopicId) {
    // 2. Nếu không chọn và không gõ tên chủ đề, gán vào chủ đề chung mặc định
    let defaultTopic = await prisma.topic.findFirst({
      where: { title: 'Bài học chuyên đề & Tự do' },
      select: { id: true },
    })

    if (!defaultTopic) {
      defaultTopic = await prisma.topic.create({
        data: {
          title: 'Bài học chuyên đề & Tự do',
          description: 'Tập hợp các bài giảng bổ trợ và chuyên đề tự do không phân theo Unit',
          grade: 12,
          order: 99,
          status: 'PUBLISHED',
        },
        select: { id: true },
      })
    }

    targetTopicId = defaultTopic.id
  } else {
    // 3. Nếu chọn từ danh sách chủ đề có sẵn
    const topic = await prisma.topic.findUnique({ where: { id: targetTopicId } })
    if (!topic) {
      return NextResponse.json({ error: 'Chủ đề không tồn tại' }, { status: 404 })
    }
  }

  // Tạo lesson + content blocks trong một transaction
  const lesson = await prisma.$transaction(async (tx) => {
    const newLesson = await tx.lesson.create({
      data: {
        topicId: targetTopicId,
        authorId: session.user.id,
        title,
        description,
        skill,
        difficulty,
        order,
        duration,
        status,
      },
    })

    if (blocks.length > 0) {
      await tx.lessonContent.createMany({
        data: blocks.map((b) => ({
          lessonId: newLesson.id,
          order: b.order,
          type: b.type,
          // Cast sang Prisma.JsonObject để thoả mãn InputJsonValue
          content: b.content as Prisma.JsonObject,
        })),
      })
    }

    if (vocabularies.length > 0) {
      await tx.vocabulary.createMany({
        data: vocabularies.map((v) => ({
          lessonId: newLesson.id,
          word: v.word.trim(),
          pronunciation: v.pronunciation?.trim() || null,
          partOfSpeech: v.partOfSpeech?.trim() || null,
          definition: v.definition.trim(),
          example: v.example?.trim() || null,
        })),
      })
    }

    return newLesson
  })

  return NextResponse.json(lesson, { status: 201 })
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const topicId = searchParams.get('topicId')
  const statusFilter = searchParams.get('status') as ContentStatus | null
  const skillFilter = searchParams.get('skill') as Skill | null

  const lessons = await prisma.lesson.findMany({
    where: {
      ...(topicId ? { topicId } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(skillFilter ? { skill: skillFilter } : {}),
    },
    include: {
      topic: { select: { title: true, grade: true } },
      author: { select: { name: true } },
      _count: { select: { contents: true, vocabularies: true, examQuestions: true } },
    },
    orderBy: [{ topic: { order: 'asc' } }, { order: 'asc' }],
  })

  return NextResponse.json(lessons)
}
