import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth-helpers'
import { Prisma } from '@prisma/client'

export async function GET(req: NextRequest) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  try {
    const { searchParams } = new URL(req.url)
    const grade = searchParams.get('grade')
    const type = searchParams.get('type')

    const isStudent = user.role === 'STUDENT'
    let userGrade = user.grade ?? null

    if (isStudent && userGrade === null) {
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { grade: true },
      })
      userGrade = dbUser?.grade ?? null
    }

    const where: Prisma.ExamWhereInput = {
      status: 'PUBLISHED',
      ...(grade && grade !== 'ALL' ? { grade: parseInt(grade) } : {}),
      ...(type && type !== 'ALL' ? { type: type as any } : {}),
      // Học sinh chỉ thấy đề công khai HOẶC đề được giao cho mình / khối lớp của mình
      ...(isStudent
        ? {
            OR: [
              { isPublic: true },
              {
                assignedTo: {
                  some: {
                    OR: [
                      { userId: user.id },
                      ...(userGrade ? [{ grade: userGrade }] : []),
                    ],
                  },
                },
              },
            ],
          }
        : {}),
    }

    const exams = await prisma.exam.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        author: {
          select: { name: true },
        },
        sections: {
          orderBy: { order: 'asc' },
          include: {
            questions: {
              select: { id: true, points: true },
            },
          },
        },
        attempts: {
          where: { userId: user.id, submittedAt: { not: null } },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            score: true,
            maxScore: true,
            percentage: true,
            isPassed: true,
            submittedAt: true,
            timeSpent: true,
          },
        },
      },
    })

    const now = new Date()

    const formattedExams = exams.map((exam) => {
      const totalQuestions = exam.sections.reduce((acc, s) => acc + s.questions.length, 0)
      const totalAttempts = exam.attempts.length

      const bestAttempt = totalAttempts > 0
        ? exam.attempts.reduce((prev, current) =>
            (current.score ?? 0) > (prev.score ?? 0) ? current : prev
          )
        : null

      const latestAttempt = exam.attempts[0] || null

      // Kiểm tra trạng thái mở/đóng/hết lượt cho học sinh
      let lockReason: string | null = null
      if (isStudent) {
        if (exam.startAt && now < exam.startAt) {
          lockReason = `Mở từ ${new Date(exam.startAt).toLocaleString('vi-VN')}`
        } else if (exam.endAt && now > exam.endAt) {
          lockReason = 'Đã hết hạn làm bài'
        } else if (exam.maxAttempts && totalAttempts >= exam.maxAttempts) {
          lockReason = `Đã hết lượt (${totalAttempts}/${exam.maxAttempts})`
        }
      }

      return {
        id: exam.id,
        title: exam.title,
        description: exam.description,
        type: exam.type,
        grade: exam.grade,
        duration: exam.duration,
        totalPoints: exam.totalPoints,
        passingScore: exam.passingScore,
        isPublic: exam.isPublic,
        startAt: exam.startAt,
        endAt: exam.endAt,
        maxAttempts: exam.maxAttempts,
        canAttempt: lockReason === null,
        lockReason,
        authorName: exam.author.name,
        totalSections: exam.sections.length,
        totalQuestions,
        totalAttempts,
        bestAttempt,
        latestAttempt,
      }
    })

    return NextResponse.json({ exams: formattedExams })
  } catch (error) {
    console.error('[EXAMS_GET_ERROR]', error)
    return NextResponse.json({ error: 'Không thể tải danh sách đề thi' }, { status: 500 })
  }
}
