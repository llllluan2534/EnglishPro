import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth-helpers'
import { lessonProgressSchema } from '@/lib/validations/lesson.schema'

export async function GET() {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  try {
    // Lấy XP History của 7 ngày gần nhất (từ thứ 2 đến chủ nhật tuần này)
    const now = new Date()
    const dayOfWeek = now.getDay() // 0 = Sunday, 1 = Monday, ...
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek

    const startOfWeek = new Date(now)
    startOfWeek.setDate(now.getDate() + diffToMonday)
    startOfWeek.setHours(0, 0, 0, 0)

    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 6)
    endOfWeek.setHours(23, 59, 59, 999)

    const [history, lessonProgress] = await Promise.all([
      prisma.xPHistory.findMany({
        where: {
          userId: user.id,
          createdAt: {
            gte: startOfWeek,
            lte: endOfWeek,
          },
        },
      }),
      prisma.lessonProgress.findMany({
        where: { userId: user.id },
        include: { lesson: { select: { id: true, title: true, skill: true, topicId: true } } },
        orderBy: { lastAccessedAt: 'desc' },
      }),
    ])

    const weekMap = {
      1: { day: 'T2', xp: 0 },
      2: { day: 'T3', xp: 0 },
      3: { day: 'T4', xp: 0 },
      4: { day: 'T5', xp: 0 },
      5: { day: 'T6', xp: 0 },
      6: { day: 'T7', xp: 0 },
      0: { day: 'CN', xp: 0 },
    }

    history.forEach((record) => {
      const day = record.createdAt.getDay() as keyof typeof weekMap
      if (weekMap[day]) {
        weekMap[day].xp += record.amount
      }
    })

    const week = [
      weekMap[1],
      weekMap[2],
      weekMap[3],
      weekMap[4],
      weekMap[5],
      weekMap[6],
      weekMap[0],
    ]

    const todayStr = weekMap[now.getDay() as keyof typeof weekMap].day
    const maxXp = Math.max(100, ...week.map((d) => d.xp))

    const completedProgress = lessonProgress.filter((lp) => lp.isCompleted)
    const totalTimeSpentSeconds = lessonProgress.reduce((acc, lp) => acc + (lp.timeSpent || 0), 0)

    const skillScores: Record<string, { total: number; count: number }> = {}
    completedProgress.forEach((lp) => {
      if (lp.score !== null) {
        const skill = lp.lesson.skill
        if (!skillScores[skill]) skillScores[skill] = { total: 0, count: 0 }
        skillScores[skill].total += lp.score
        skillScores[skill].count += 1
      }
    })

    let bestSkill = 'Chưa có dữ liệu'
    let bestScore = 0
    for (const [skill, stats] of Object.entries(skillScores)) {
      const avg = stats.total / stats.count
      if (avg > bestScore) {
        bestScore = avg
        bestSkill = skill
      }
    }

    const skillNameMap: Record<string, string> = {
      READING: 'Đọc hiểu',
      LISTENING: 'Nghe hiểu',
      WRITING: 'Viết luận',
      SPEAKING: 'Phát âm',
      GRAMMAR: 'Ngữ pháp',
      VOCABULARY: 'Từ vựng',
    }

    return NextResponse.json({
      week,
      today: todayStr,
      maxXp,
      bestSkill: skillNameMap[bestSkill] || bestSkill,
      bestScore: Math.round(bestScore),
      completedLessonsCount: completedProgress.length,
      completedLessonIds: completedProgress.map((lp) => lp.lessonId),
      totalTimeSpentSeconds,
      recentProgress: lessonProgress.slice(0, 10),
    })
  } catch (error) {
    console.error('[PROGRESS_GET_ERROR]', error)
    return NextResponse.json({ error: 'Không thể tải dữ liệu tiến độ' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  try {
    const body = await req.json()
    const parsed = lessonProgressSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dữ liệu tiến độ không hợp lệ', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { lessonId, isCompleted, timeSpent, score } = parsed.data

    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
    })

    if (!lesson) {
      return NextResponse.json({ error: 'Không tìm thấy bài học' }, { status: 404 })
    }

    const existing = await prisma.lessonProgress.findUnique({
      where: {
        userId_lessonId: {
          userId: user.id,
          lessonId,
        },
      },
    })

    const wasAlreadyCompleted = existing?.isCompleted === true

    const progress = await prisma.lessonProgress.upsert({
      where: {
        userId_lessonId: {
          userId: user.id,
          lessonId,
        },
      },
      update: {
        isCompleted: isCompleted ?? true,
        completedAt: isCompleted ? existing?.completedAt ?? new Date() : existing?.completedAt,
        timeSpent: timeSpent ? { increment: timeSpent } : undefined,
        score: score !== undefined && score !== null ? score : undefined,
        lastAccessedAt: new Date(),
      },
      create: {
        userId: user.id,
        lessonId,
        isCompleted: isCompleted ?? true,
        completedAt: isCompleted ? new Date() : null,
        timeSpent: timeSpent || 0,
        score: score ?? null,
        lastAccessedAt: new Date(),
      },
    })

    // Cộng XP và cập nhật streak khi hoàn thành bài học lần đầu
    let xpAwarded = 0
    if (isCompleted && !wasAlreadyCompleted) {
      const { addXP, updateStreak } = await import('@/lib/gamification')
      await addXP(user.id, 'LESSON_COMPLETE', lessonId)
      await updateStreak(user.id)
      xpAwarded = 20
    }

    return NextResponse.json({
      success: true,
      progress,
      xpAwarded,
    })
  } catch (error) {
    console.error('[PROGRESS_POST_ERROR]', error)
    return NextResponse.json({ error: 'Không thể lưu tiến độ bài học' }, { status: 500 })
  }
}
