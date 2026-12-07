import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth-helpers'
import { createQuestionSchema, questionFilterSchema } from '@/lib/validations/question.schema'
import { Prisma } from '@prisma/client'

// GET /api/questions?skill=GRAMMAR&difficulty=MEDIUM&tag=tenses&search=...
export async function GET(req: NextRequest) {
  const { errorResponse } = await requireRole('TEACHER', 'ADMIN')
  if (errorResponse) return errorResponse

  try {
    const { searchParams } = new URL(req.url)
    const rawParams = Object.fromEntries(searchParams.entries())
    const parsed = questionFilterSchema.safeParse(rawParams)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Tham số lọc không hợp lệ', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { skill, type, difficulty, status, tag, topicId, search, page, limit } = parsed.data
    const skip = (page - 1) * limit

    const where: Prisma.QuestionWhereInput = {
      ...(skill ? { skill } : {}),
      ...(type ? { type } : {}),
      ...(difficulty ? { difficulty } : {}),
      ...(status ? { status } : {}),
      ...(topicId ? { topicId } : {}),
      ...(tag ? { tags: { has: tag } } : {}),
      ...(search
        ? {
          OR: [
            { explanation: { contains: search, mode: 'insensitive' } },
            { tags: { has: search.toLowerCase() } },
          ],
        }
        : {}),
    }

    const [questions, total] = await Promise.all([
      prisma.question.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          options: { orderBy: { order: 'asc' } },
          author: { select: { id: true, name: true } },
          topic: { select: { id: true, title: true, grade: true } },
        },
      }),
      prisma.question.count({ where }),
    ])

    return NextResponse.json({
      questions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    })
  } catch (error) {
    console.error('[QUESTIONS_GET_ERROR]', error)
    return NextResponse.json({ error: 'Không thể tải ngân hàng câu hỏi' }, { status: 500 })
  }
}

// POST /api/questions
export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireRole('TEACHER', 'ADMIN')
  if (errorResponse) return errorResponse

  try {
    const body = await req.json()
    const parsed = createQuestionSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dữ liệu câu hỏi không hợp lệ', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const data = parsed.data
    const question = await prisma.question.create({
      data: {
        authorId: user.id,
        skill: data.skill,
        type: data.type,
        difficulty: data.difficulty,
        content: data.content,
        explanation: data.explanation ?? null,
        tags: data.tags,
        status: data.status,
        points: data.points,
        topicId: data.topicId ?? null,
        options: {
          create: data.options.map((opt, idx) => ({
            text: opt.text,
            imageUrl: opt.imageUrl || null,
            isCorrect: opt.isCorrect,
            order: opt.order ?? idx,
            matchKey: opt.matchKey ?? null,
          })),
        },
      },
      include: {
        options: { orderBy: { order: 'asc' } },
      },
    })

    return NextResponse.json({ question }, { status: 201 })
  } catch (error) {
    console.error('[QUESTIONS_POST_ERROR]', error)
    return NextResponse.json({ error: 'Không thể tạo câu hỏi mới' }, { status: 500 })
  }
}
