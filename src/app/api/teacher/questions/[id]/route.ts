import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { Skill, QuestionType, Difficulty } from '@prisma/client'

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

    const question = await prisma.question.findUnique({
      where: { id },
      include: {
        options: {
          orderBy: { order: 'asc' },
        },
      },
    })

    if (!question) {
      return NextResponse.json({ error: 'Không tìm thấy câu hỏi' }, { status: 404 })
    }

    return NextResponse.json({ success: true, question })
  } catch (error: any) {
    console.error('Error fetching question:', error)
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
      skill,
      type,
      difficulty,
      points = 1,
      content,
      options = [],
      explanation = null,
      tags = [],
    } = body

    if (!content || !content.text) {
      return NextResponse.json({ error: 'Nội dung câu hỏi là bắt buộc' }, { status: 400 })
    }

    const isTextAnswerType = type === 'SHORT_ANSWER' || type === 'FILL_IN_BLANK'
    if (!isTextAnswerType && (!options || options.length < 2)) {
      return NextResponse.json({ error: 'Cần ít nhất 2 phương án trả lời' }, { status: 400 })
    }

    const existing = await prisma.question.findUnique({
      where: { id },
      select: { id: true, authorId: true }
    })

    if (!existing) {
      return NextResponse.json({ error: 'Không tìm thấy câu hỏi cần sửa' }, { status: 404 })
    }

    if (session.user.role === 'TEACHER' && existing.authorId !== session.user.id) {
      return NextResponse.json({ error: 'Bạn chỉ có quyền sửa câu hỏi do chính bạn tạo' }, { status: 403 })
    }

    const updatedQuestion = await prisma.$transaction(async (tx) => {
      // 1. Cập nhật thông tin câu hỏi
      const q = await tx.question.update({
        where: { id },
        data: {
          skill: skill as Skill,
          type: type as QuestionType,
          difficulty: difficulty as Difficulty,
          points: Number(points) || 1,
          content,
          explanation: explanation ? String(explanation).trim() : null,
          tags: Array.isArray(tags) ? tags : [],
        }
      })

      // 2. Xóa các options cũ và tạo lại options mới
      await tx.questionOption.deleteMany({
        where: { questionId: id }
      })

      await tx.questionOption.createMany({
        data: options.map((opt: any, idx: number) => ({
          questionId: id,
          text: String(opt.text || '').trim(),
          isCorrect: Boolean(opt.isCorrect),
          order: typeof opt.order === 'number' ? opt.order : idx,
        }))
      })

      return q
    })

    return NextResponse.json({
      success: true,
      message: 'Cập nhật câu hỏi thành công',
      question: updatedQuestion
    })
  } catch (error: any) {
    console.error('Error updating question:', error)
    return NextResponse.json({ error: error.message || 'Lỗi hệ thống khi cập nhật câu hỏi' }, { status: 500 })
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

    const existing = await prisma.question.findUnique({
      where: { id },
      select: {
        id: true,
        authorId: true,
        _count: {
          select: {
            examQuestions: true,
            answers: true,
          }
        }
      }
    })

    if (!existing) {
      return NextResponse.json({ error: 'Không tìm thấy câu hỏi' }, { status: 404 })
    }

    if (session.user.role === 'TEACHER' && existing.authorId !== session.user.id) {
      return NextResponse.json({ error: 'Bạn chỉ có quyền xóa câu hỏi do chính bạn tạo' }, { status: 403 })
    }

    // Nếu đã có bài thi chứa câu hỏi này
    if (existing._count.examQuestions > 0) {
      return NextResponse.json({
        error: `Không thể xóa câu hỏi này vì đang được sử dụng trong ${existing._count.examQuestions} đề thi. Hãy gỡ câu hỏi khỏi đề thi trước.`
      }, { status: 400 })
    }

    await prisma.$transaction(async (tx) => {
      await tx.questionOption.deleteMany({
        where: { questionId: id }
      })
      await tx.question.delete({
        where: { id }
      })
    })

    return NextResponse.json({
      success: true,
      message: 'Đã xóa câu hỏi thành công'
    })
  } catch (error: any) {
    console.error('Error deleting question:', error)
    return NextResponse.json({ error: error.message || 'Lỗi hệ thống khi xóa câu hỏi' }, { status: 500 })
  }
}
