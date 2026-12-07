import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, getStudentFixedGrade } from '@/lib/auth-helpers'
import { examSubmitSchema } from '@/lib/validations/exam.schema'
import { gradeExamSubmission } from '@/lib/grading'
import { addXP, updateStreak } from '@/lib/gamification'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  try {
    const userId = user.id
    const { id: examId } = await params
    const body = await req.json()

    const parsed = examSubmitSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dữ liệu nộp bài không hợp lệ', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { answers, timeSpent: clientTimeSpent, isAutoSubmit } = parsed.data

    // 1. Lấy đề thi kèm câu hỏi & đáp án đúng (chỉ xử lý phía server)
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        assignedTo: true,
        sections: {
          orderBy: { order: 'asc' },
          include: {
            questions: {
              orderBy: { order: 'asc' },
              include: {
                question: {
                  include: {
                    options: {
                      orderBy: { order: 'asc' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!exam || exam.status !== 'PUBLISHED') {
      return NextResponse.json(
        { error: 'Đề thi không tồn tại hoặc đã bị đóng.' },
        { status: 404 }
      )
    }

    const now = new Date()
    const isStudent = user.role === 'STUDENT'

    if (isStudent) {
      const fixedGrade = await getStudentFixedGrade(user)
      if (fixedGrade !== null && exam.grade !== fixedGrade) {
        return NextResponse.json(
          {
            error: `Đề thi này thuộc Lớp ${exam.grade}, không nằm trong khối lớp của bạn.`,
            code: 'GRADE_MISMATCH',
          },
          { status: 403 }
        )
      }

      // Kiểm tra hạn nộp bài (cho phép grace period 2 phút phòng độ trễ mạng)
      if (exam.endAt && now.getTime() > new Date(exam.endAt).getTime() + 2 * 60 * 1000) {
        return NextResponse.json(
          {
            error: 'Thời gian làm bài thi đã kết thúc. Không thể nộp bài vào lúc này.',
            code: 'EXAM_EXPIRED',
          },
          { status: 403 }
        )
      }

      // Kiểm tra giới hạn số lần làm bài
      if (exam.maxAttempts && exam.maxAttempts > 0) {
        const attemptCount = await prisma.examAttempt.count({
          where: {
            examId: exam.id,
            userId,
            submittedAt: { not: null },
          },
        })

        if (attemptCount >= exam.maxAttempts) {
          return NextResponse.json(
            {
              error: `Bạn đã đạt số lần làm bài tối đa (${exam.maxAttempts}/${exam.maxAttempts}).`,
              code: 'MAX_ATTEMPTS_REACHED',
            },
            { status: 403 }
          )
        }
      }
    }

    // Kiểm tra và chuẩn hóa thời gian làm bài phía server (không vượt quá duration + 2 phút grace)
    const maxAllowedSeconds = exam.duration * 60 + 120
    const safeTimeSpent = Math.min(Math.max(1, clientTimeSpent), maxAllowedSeconds)

    // 2. Gom toàn bộ câu hỏi và chấm điểm tập trung qua src/lib/grading.ts
    const gradableItems = exam.sections.flatMap((section) =>
      section.questions.map((eq) => ({
        question: eq.question,
        points: eq.points || 1,
      }))
    )

    const passingScore = exam.passingScore ?? 50
    const graded = gradeExamSubmission(gradableItems, answers, passingScore)

    const attemptAnswersToCreate = graded.results.map((r) => ({
      questionId: r.questionId,
      answer: r.normalizedAnswer,
      isCorrect: r.isCorrect,
      score: r.score,
      feedback: r.feedback,
    }))

    // 3. Lưu ExamAttempt và AttemptAnswer trong transaction
    const attempt = await prisma.$transaction(async (tx) => {
      return tx.examAttempt.create({
        data: {
          userId,
          examId,
          score: graded.scoreOnScale10,
          maxScore: 10,
          percentage: graded.percentage,
          isPassed: graded.isPassed,
          timeSpent: safeTimeSpent,
          isAutoSubmit,
          submittedAt: now,
          answers: {
            create: attemptAnswersToCreate,
          },
        },
      })
    })

    // 4. Cộng XP và cập nhật chuỗi học
    let xpGained = 0
    try {
      const xpAction = graded.isPassed
        ? graded.percentage === 100
          ? 'EXAM_PERFECT'
          : 'EXAM_PASS'
        : 'LESSON_COMPLETE'
      const xpRes = await addXP(userId, xpAction, exam.id)
      xpGained = xpRes.addedXP
      await updateStreak(userId)
    } catch (err) {
      console.error('Lỗi cộng XP:', err)
    }

    return NextResponse.json({
      success: true,
      attemptId: attempt.id,
      score: graded.scoreOnScale10,
      maxScore: 10,
      percentage: graded.percentage,
      isPassed: graded.isPassed,
      pendingManualCount: graded.pendingManualCount,
      timeSpent: safeTimeSpent,
      xpGained,
      showResult: exam.showResult,
    })
  } catch (error) {
    console.error('[EXAM_SUBMIT_ERROR]', error)
    return NextResponse.json(
      { error: 'Có lỗi xảy ra khi nộp bài thi.' },
      { status: 500 }
    )
  }
}
