import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { attemptId } = await params

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: {
          select: {
            id: true,
            title: true,
            description: true,
            duration: true,
            totalPoints: true,
            passingScore: true,
            grade: true,
            showResult: true,
            endAt: true,
          }
        },
        answers: {
          include: {
            question: {
              include: {
                options: {
                  orderBy: { order: 'asc' }
                }
              }
            }
          }
        }
      }
    })

    if (!attempt) {
      return NextResponse.json({ error: 'Không tìm thấy kết quả bài thi.' }, { status: 404 })
    }

    const isStudent = session.user.role === 'STUDENT'
    // Security check: Only the student who took it, or teacher/admin can view
    if (attempt.userId !== session.user.id && isStudent) {
      return NextResponse.json({ error: 'Bạn không có quyền xem kết quả này.' }, { status: 403 })
    }

    const now = new Date()
    // Nếu showResult = false: Học sinh chỉ được xem chi tiết đáp án khi đề thi đã kết thúc (now > endAt)
    // Nếu chưa kết thúc, chỉ cho xem tổng điểm hoặc ẩn chi tiết đáp án
    const isExamClosed = attempt.exam.endAt ? now > new Date(attempt.exam.endAt) : false
    const canViewDetailAnswers = !isStudent || attempt.exam.showResult || isExamClosed

    const totalQuestions = attempt.answers.length
    const correctCount = attempt.answers.filter(a => a.isCorrect).length
    const wrongCount = totalQuestions - correctCount

    const formattedAnswers = attempt.answers.map((ans, idx) => {
      const q = ans.question
      const answerObj = ans.answer as any
      const selectedOptionId = answerObj?.selectedOptionId || null
      const studentAnswerText = answerObj?.text || (typeof ans.answer === 'string' ? ans.answer : null)
      const selectedOption = q.options.find(o => o.id === selectedOptionId)
      const correctOption = q.options.find(o => o.isCorrect)

      return {
        id: ans.id,
        index: idx + 1,
        questionId: q.id,
        skill: q.skill,
        type: q.type,
        difficulty: q.difficulty,
        content: q.content,
        explanation: canViewDetailAnswers ? q.explanation : null,
        options: canViewDetailAnswers
          ? q.options
          : q.options.map(o => ({ id: o.id, text: o.text, order: o.order, isCorrect: false })),
        selectedOptionId,
        selectedOptionText: selectedOption?.text || null,
        studentAnswerText,
        correctOptionId: canViewDetailAnswers ? (correctOption?.id || null) : null,
        correctOptionText: canViewDetailAnswers ? (correctOption?.text || null) : null,
        isCorrect: canViewDetailAnswers ? ans.isCorrect : null,
        score: canViewDetailAnswers ? ans.score : null,
      }
    })

    return NextResponse.json({
      attempt: {
        id: attempt.id,
        examId: attempt.examId,
        examTitle: attempt.exam.title,
        examDescription: attempt.exam.description,
        duration: attempt.exam.duration,
        score: attempt.score,
        maxScore: attempt.maxScore,
        percentage: attempt.percentage,
        isPassed: attempt.isPassed,
        timeSpent: attempt.timeSpent,
        submittedAt: attempt.submittedAt,
        totalQuestions,
        correctCount: canViewDetailAnswers ? correctCount : null,
        wrongCount: canViewDetailAnswers ? wrongCount : null,
        showResult: attempt.exam.showResult,
        canViewDetailAnswers,
        message: !canViewDetailAnswers
          ? 'Giáo viên đã cài đặt ẩn đáp án chi tiết cho đến khi toàn bộ thời gian kỳ thi kết thúc.'
          : null,
        answers: formattedAnswers,
      }
    })
  } catch (error) {
    console.error('Error fetching exam attempt:', error)
    return NextResponse.json({ error: 'Lỗi máy chủ khi lấy kết quả bài thi' }, { status: 500 })
  }
}
