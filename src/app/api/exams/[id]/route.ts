import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { getStudentFixedGrade } from '@/lib/auth-helpers'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const exam = await prisma.exam.findUnique({
      where: { id },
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
                      select: {
                        id: true,
                        text: true,
                        order: true,
                        // DO NOT EXPOSE isCorrect TO CLIENT DURING EXAM!
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    })

    if (!exam || exam.status !== 'PUBLISHED') {
      return NextResponse.json({ error: 'Đề thi không tồn tại hoặc chưa được công bố.' }, { status: 404 })
    }

    const now = new Date()
    const userRole = session.user.role
    const isStudent = userRole === 'STUDENT'

    // Chỉ áp dụng hạn chế cho học sinh (giáo viên và admin luôn có thể xem/test đề)
    if (isStudent) {
      const fixedGrade = await getStudentFixedGrade(session.user)

      // 0. Kiểm tra khối lớp cố định của học sinh
      if (fixedGrade !== null && exam.grade !== fixedGrade) {
        return NextResponse.json({
          error: `Đề thi này thuộc Lớp ${exam.grade}, chỉ dành cho học sinh Lớp ${exam.grade}.`,
          code: 'GRADE_MISMATCH',
        }, { status: 403 })
      }

      // 1. Kiểm tra quyền truy cập (assignedTo)
      if (!exam.isPublic && exam.assignedTo.length > 0) {
        const isAssignedToUser = exam.assignedTo.some(a => a.userId === session.user.id)
        const isAssignedToGrade = fixedGrade ? exam.assignedTo.some(a => a.grade === fixedGrade) : false

        if (!isAssignedToUser && !isAssignedToGrade) {
          return NextResponse.json({
            error: 'Đề thi này được chỉ định riêng và bạn không nằm trong danh sách được giao làm bài.',
            code: 'NOT_ASSIGNED',
          }, { status: 403 })
        }
      }

      // 2. Kiểm tra thời gian mở đề (startAt)
      if (exam.startAt && now < exam.startAt) {
        return NextResponse.json({
          error: `Đề thi chưa đến giờ mở. Thời gian bắt đầu: ${new Date(exam.startAt).toLocaleString('vi-VN')}`,
          code: 'NOT_STARTED',
          startAt: exam.startAt,
        }, { status: 403 })
      }

      // 3. Kiểm tra thời gian đóng đề (endAt)
      if (exam.endAt && now > exam.endAt) {
        return NextResponse.json({
          error: `Đề thi đã hết hạn làm bài vào lúc: ${new Date(exam.endAt).toLocaleString('vi-VN')}`,
          code: 'EXPIRED',
          endAt: exam.endAt,
        }, { status: 403 })
      }

      // 4. Kiểm tra giới hạn số lần làm bài (maxAttempts)
      if (exam.maxAttempts && exam.maxAttempts > 0) {
        const attemptCount = await prisma.examAttempt.count({
          where: {
            examId: exam.id,
            userId: session.user.id,
            submittedAt: { not: null },
          },
        })

        if (attemptCount >= exam.maxAttempts) {
          return NextResponse.json({
            error: `Bạn đã hoàn thành đủ số lần làm bài tối đa (${exam.maxAttempts}/${exam.maxAttempts} lần) cho đề thi này.`,
            code: 'MAX_ATTEMPTS_REACHED',
            attemptCount,
            maxAttempts: exam.maxAttempts,
          }, { status: 403 })
        }
      }
    }

    // Format safe exam object for taking exam
    let globalIndex = 0
    const safeSections = exam.sections.map(section => ({
      id: section.id,
      title: section.title,
      instruction: section.instruction,
      order: section.order,
      skill: section.skill,
      timeLimit: section.timeLimit,
      questions: section.questions.map(eq => {
        globalIndex++
        return {
          id: eq.id,
          questionId: eq.question.id,
          globalIndex,
          order: eq.order,
          points: eq.points,
          skill: eq.question.skill,
          type: eq.question.type,
          difficulty: eq.question.difficulty,
          content: eq.question.content,
          options: eq.question.options,
        }
      })
    }))

    const totalQuestions = safeSections.reduce((acc, s) => acc + s.questions.length, 0)

    return NextResponse.json({
      exam: {
        id: exam.id,
        title: exam.title,
        description: exam.description,
        type: exam.type,
        grade: exam.grade,
        duration: exam.duration,
        totalPoints: exam.totalPoints,
        passingScore: exam.passingScore,
        showResult: exam.showResult,
        startAt: exam.startAt,
        endAt: exam.endAt,
        maxAttempts: exam.maxAttempts,
        totalQuestions,
        sections: safeSections,
      }
    })
  } catch (error) {
    console.error('Error fetching exam by id:', error)
    return NextResponse.json({ error: 'Lỗi máy chủ khi lấy dữ liệu đề thi' }, { status: 500 })
  }
}
