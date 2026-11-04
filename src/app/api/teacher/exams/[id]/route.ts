import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })
    }

    const { id } = await params

    const exam = await prisma.exam.findUnique({
      where: { id },
      include: {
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
        author: {
          select: { id: true, name: true, email: true },
        },
        assignedTo: true,
        _count: {
          select: { attempts: true },
        },
      },
    })

    if (!exam) {
      return NextResponse.json({ error: 'Không tìm thấy đề thi' }, { status: 404 })
    }

    return NextResponse.json({ success: true, exam })
  } catch (error: any) {
    console.error('Error fetching exam:', error)
    return NextResponse.json({ error: error.message || 'Lỗi hệ thống' }, { status: 500 })
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Không có quyền thực hiện thao tác này' }, { status: 403 })
    }

    const { id } = await params
    const body = await req.json()
    const {
      title,
      description,
      type,
      grade,
      duration,
      passingScore,
      status,
      isPublic,
      startAt,
      endAt,
      maxAttempts,
      showResult,
      assignedGrades,
      assignedUserIds,
      questionIds = [],
      newQuestions = [],
    } = body

    if (!title || typeof title !== 'string' || !title.trim()) {
      return NextResponse.json({ error: 'Tiêu đề đề thi là bắt buộc' }, { status: 400 })
    }

    // Validate startAt & endAt
    const parsedStartAt = startAt ? new Date(startAt) : (startAt === null ? null : undefined)
    const parsedEndAt = endAt ? new Date(endAt) : (endAt === null ? null : undefined)
    if (parsedStartAt && parsedEndAt && parsedStartAt >= parsedEndAt) {
      return NextResponse.json({ error: 'Thời gian mở đề phải trước thời gian đóng đề' }, { status: 400 })
    }

    // 1. Kiểm tra đề thi
    const existingExam = await prisma.exam.findUnique({
      where: { id },
      include: {
        sections: {
          include: { questions: true }
        }
      }
    })

    if (!existingExam) {
      return NextResponse.json({ error: 'Không tìm thấy đề thi cần sửa' }, { status: 404 })
    }

    if (session.user.role === 'TEACHER' && existingExam.authorId !== session.user.id) {
      return NextResponse.json({ error: 'Bạn chỉ có quyền sửa đề thi do chính bạn tạo' }, { status: 403 })
    }

    // 2. Tạo các câu hỏi mới nếu có
    const newlyCreatedQuestions: { id: string; points: number }[] = []
    if (Array.isArray(newQuestions) && newQuestions.length > 0) {
      for (const q of newQuestions) {
        if (!q.text || !q.text.trim()) continue

        const createdQuestion = await prisma.question.create({
          data: {
            authorId: session.user.id,
            skill: q.skill || 'READING',
            type: q.type || 'MULTIPLE_CHOICE',
            difficulty: q.difficulty || 'MEDIUM',
            points: Number(q.points) > 0 ? Number(q.points) : 1,
            status: 'PUBLISHED',
            content: {
              text: q.text.trim(),
              ...(q.passage ? { passage: q.passage.trim() } : {}),
            },
            explanation: q.explanation ? q.explanation.trim() : null,
            options: {
              create: (q.options || []).map((opt: any, optIdx: number) => ({
                text: String(opt.text || '').trim(),
                isCorrect: Boolean(opt.isCorrect),
                order: typeof opt.order === 'number' ? opt.order : optIdx,
              })),
            },
          },
        })

        newlyCreatedQuestions.push({
          id: createdQuestion.id,
          points: createdQuestion.points,
        })
      }
    }

    // 3. Lấy thông tin câu hỏi có sẵn từ questionIds
    let selectedQuestions: { id: string; points: number }[] = []
    if (Array.isArray(questionIds) && questionIds.length > 0) {
      const dbQuestions = await prisma.question.findMany({
        where: { id: { in: questionIds } },
        select: { id: true, points: true },
      })
      // Giữ đúng thứ tự questionIds đã gửi lên
      selectedQuestions = questionIds
        .map(qId => dbQuestions.find(dbQ => dbQ.id === qId))
        .filter(Boolean) as { id: string; points: number }[]
    }

    const allExamQuestions = [...selectedQuestions, ...newlyCreatedQuestions]

    if (allExamQuestions.length === 0) {
      return NextResponse.json({
        error: 'Đề thi phải có ít nhất 1 câu hỏi',
      }, { status: 400 })
    }

    const calculatedTotalPoints = allExamQuestions.reduce((acc, q) => acc + (q.points || 1), 0)

    // Build assignment data if provided
    let assignmentsToReplace: { grade?: number; userId?: string }[] | null = null
    if (Array.isArray(assignedGrades) || Array.isArray(assignedUserIds)) {
      assignmentsToReplace = []
      if (Array.isArray(assignedGrades)) {
        assignedGrades.forEach((g: any) => {
          const numG = Number(g)
          if (!isNaN(numG)) assignmentsToReplace!.push({ grade: numG })
        })
      }
      if (Array.isArray(assignedUserIds)) {
        assignedUserIds.forEach((uid: any) => {
          if (typeof uid === 'string' && uid.trim()) assignmentsToReplace!.push({ userId: uid.trim() })
        })
      }
    }

    // 4. Update trong Transaction
    await prisma.$transaction(async (tx) => {
      // Cập nhật thông tin Exam
      await tx.exam.update({
        where: { id },
        data: {
          title: title.trim(),
          description: description !== undefined ? description?.trim() : existingExam.description,
          type: type || existingExam.type,
          grade: grade !== undefined ? Number(grade) : existingExam.grade,
          duration: duration !== undefined ? Number(duration) : existingExam.duration,
          passingScore: passingScore !== undefined ? Number(passingScore) : existingExam.passingScore,
          status: status || existingExam.status,
          totalPoints: calculatedTotalPoints,
          ...(isPublic !== undefined ? { isPublic: Boolean(isPublic) } : {}),
          ...(parsedStartAt !== undefined ? { startAt: parsedStartAt } : {}),
          ...(parsedEndAt !== undefined ? { endAt: parsedEndAt } : {}),
          ...(maxAttempts !== undefined ? { maxAttempts: maxAttempts !== null && Number(maxAttempts) > 0 ? Number(maxAttempts) : null } : {}),
          ...(showResult !== undefined ? { showResult: Boolean(showResult) } : {}),
        },
      })

      // Cập nhật assignments nếu có gửi lên
      if (assignmentsToReplace !== null) {
        await tx.examAssignment.deleteMany({
          where: { examId: id },
        })
        if (assignmentsToReplace.length > 0) {
          await tx.examAssignment.createMany({
            data: assignmentsToReplace.map(a => ({
              examId: id,
              grade: a.grade ?? null,
              userId: a.userId ?? null,
            })),
          })
        }
      }

      // Đảm bảo có ít nhất 1 section
      let primarySection = existingExam.sections[0]
      if (!primarySection) {
        primarySection = await tx.examSection.create({
          data: {
            examId: id,
            title: 'Phần I: Toàn bộ câu hỏi đề thi',
            order: 1,
          }
        }) as any
      }

      // Xóa các câu hỏi cũ trong tất cả các section của exam này
      const sectionIds = existingExam.sections.map(s => s.id)
      if (sectionIds.length > 0) {
        await tx.examQuestion.deleteMany({
          where: { sectionId: { in: sectionIds } }
        })
      }

      // Gán danh sách câu hỏi mới vào primarySection
      await tx.examQuestion.createMany({
        data: allExamQuestions.map((q, idx) => ({
          sectionId: primarySection.id,
          questionId: q.id,
          order: idx + 1,
          points: q.points || 1,
        }))
      })
    })

    return NextResponse.json({
      success: true,
      message: 'Cập nhật đề thi thành công',
      examId: id,
      totalQuestions: allExamQuestions.length,
    })
  } catch (error: any) {
    console.error('Error updating exam:', error)
    return NextResponse.json({ error: error.message || 'Lỗi hệ thống khi cập nhật đề thi' }, { status: 500 })
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Không có quyền thực hiện thao tác này' }, { status: 403 })
    }

    const { id } = await params

    // Kiểm tra đề thi tồn tại
    const exam = await prisma.exam.findUnique({
      where: { id },
      select: { id: true, authorId: true, title: true },
    })

    if (!exam) {
      return NextResponse.json({ error: 'Không tìm thấy đề thi cần xóa' }, { status: 404 })
    }

    // Nếu là giáo viên, chỉ được xóa đề thi của chính mình
    if (session.user.role === 'TEACHER' && exam.authorId !== session.user.id) {
      return NextResponse.json({ error: 'Bạn chỉ có quyền xóa đề thi do chính bạn tạo' }, { status: 403 })
    }

    // Xóa an toàn toàn bộ dữ liệu liên quan qua transaction
    await prisma.$transaction(async (tx) => {
      // 1. Tìm các lần làm bài (attempts)
      const attempts = await tx.examAttempt.findMany({
        where: { examId: id },
        select: { id: true },
      })
      const attemptIds = attempts.map(a => a.id)

      // 2. Xóa câu trả lời của học sinh
      if (attemptIds.length > 0) {
        await tx.attemptAnswer.deleteMany({
          where: { attemptId: { in: attemptIds } },
        })
      }

      // 3. Xóa các lần làm bài
      await tx.examAttempt.deleteMany({
        where: { examId: id },
      })

      // 4. Tìm các sections
      const sections = await tx.examSection.findMany({
        where: { examId: id },
        select: { id: true },
      })
      const sectionIds = sections.map(s => s.id)

      // 5. Xóa liên kết câu hỏi trong sections
      if (sectionIds.length > 0) {
        await tx.examQuestion.deleteMany({
          where: { sectionId: { in: sectionIds } },
        })
      }

      // 6. Xóa sections
      await tx.examSection.deleteMany({
        where: { examId: id },
      })

      // 7. Xóa đề thi
      await tx.exam.delete({
        where: { id },
      })
    })

    return NextResponse.json({
      success: true,
      message: `Đã xóa đề thi "${exam.title}" thành công`,
    })
  } catch (error: any) {
    console.error('Error deleting exam:', error)
    return NextResponse.json({
      error: error.message || 'Lỗi hệ thống khi xóa đề thi',
    }, { status: 500 })
  }
}
