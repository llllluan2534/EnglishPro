import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, getStudentFixedGrade } from '@/lib/auth-helpers'
import { lessonFilterSchema } from '@/lib/validations/lesson.schema'
import { Prisma } from '@prisma/client'

// GET /api/lessons?grade=10&skill=GRAMMAR&topicId=xxx&difficulty=MEDIUM&search=abc
export async function GET(req: NextRequest) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  try {
    const { searchParams } = new URL(req.url)
    const rawParams = Object.fromEntries(searchParams.entries())

    const parsed = lessonFilterSchema.safeParse(rawParams)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Tham số lọc không hợp lệ', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { grade, skill, topicId, difficulty, search, page, limit } = parsed.data
    const fixedGrade = await getStudentFixedGrade(user)
    const effectiveGrade = fixedGrade ?? grade
    const skip = (page - 1) * limit

    const where: Prisma.LessonWhereInput = {
      status: 'PUBLISHED',
      topic: {
        status: 'PUBLISHED',
        ...(effectiveGrade ? { grade: effectiveGrade } : {}),
      },
      ...(topicId ? { topicId } : {}),
      ...(skill ? { skill } : {}),
      ...(difficulty ? { difficulty } : {}),
      ...(search
        ? {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }
        : {}),
    }

    const [lessons, total] = await Promise.all([
      prisma.lesson.findMany({
        where,
        orderBy: [{ topic: { grade: 'asc' } }, { topic: { order: 'asc' } }, { order: 'asc' }],
        skip,
        take: limit,
        include: {
          topic: {
            select: {
              id: true,
              title: true,
              grade: true,
              skill: true,
            },
          },
          _count: {
            select: {
              contents: true,
              vocabularies: true,
              examQuestions: true,
            },
          },
          progress: {
            where: { userId: user.id },
            select: {
              isCompleted: true,
              score: true,
              timeSpent: true,
              completedAt: true,
              lastAccessedAt: true,
            },
          },
        },
      }),
      prisma.lesson.count({ where }),
    ])

    const formattedLessons = lessons.map((lesson) => {
      const userProgress = lesson.progress[0] ?? null
      return {
        ...lesson,
        isCompleted: userProgress?.isCompleted ?? false,
        userScore: userProgress?.score ?? null,
        userTimeSpent: userProgress?.timeSpent ?? 0,
        completedAt: userProgress?.completedAt ?? null,
      }
    })

    return NextResponse.json({
      lessons: formattedLessons,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    })
  } catch (error) {
    console.error('[LESSONS_GET_ERROR]', error)
    return NextResponse.json({ error: 'Không thể tải danh sách bài học' }, { status: 500 })
  }
}
