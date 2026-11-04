import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const UpdateTopicSchema = z.object({
  title: z.string().min(1, 'Tên chủ đề/Unit không được để trống').max(150),
  grade: z.number().int().min(10).max(12),
  description: z.string().optional().nullable(),
  order: z.number().int().min(0).default(0),
  status: z.enum(['DRAFT', 'PENDING', 'PUBLISHED', 'ARCHIVED']).default('PUBLISHED'),
})

// GET: Chi tiết 1 Topic
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })
    }

    const { id } = await params
    const topic = await prisma.topic.findUnique({
      where: { id },
      include: {
        lessons: {
          orderBy: { order: 'asc' },
          select: {
            id: true,
            title: true,
            skill: true,
            order: true,
            status: true,
            difficulty: true,
          }
        },
        _count: {
          select: { lessons: true, questions: true }
        }
      }
    })

    if (!topic) {
      return NextResponse.json({ error: 'Không tìm thấy chủ đề' }, { status: 404 })
    }

    return NextResponse.json({ success: true, topic })
  } catch (error: any) {
    console.error('Error fetching topic:', error)
    return NextResponse.json({ error: error.message || 'Lỗi hệ thống' }, { status: 500 })
  }
}

// PUT: Cập nhật Topic
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })
    }

    const { id } = await params
    const body = await req.json()
    const parsed = UpdateTopicSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dữ liệu không hợp lệ', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { title, grade, description, order, status } = parsed.data

    const existing = await prisma.topic.findUnique({
      where: { id },
      select: { id: true, title: true }
    })

    if (!existing) {
      return NextResponse.json({ error: 'Không tìm thấy chủ đề cần cập nhật' }, { status: 404 })
    }

    const updated = await prisma.topic.update({
      where: { id },
      data: {
        title: title.trim(),
        grade,
        description: description?.trim() || null,
        order,
        status,
      }
    })

    return NextResponse.json({
      success: true,
      message: `Đã cập nhật chủ đề "${updated.title}" thành công`,
      topic: updated
    })
  } catch (error: any) {
    console.error('Error updating topic:', error)
    return NextResponse.json({ error: error.message || 'Lỗi hệ thống khi cập nhật chủ đề' }, { status: 500 })
  }
}

// DELETE: Xóa Topic
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })
    }

    const { id } = await params
    const existing = await prisma.topic.findUnique({
      where: { id },
      include: {
        _count: {
          select: { lessons: true }
        }
      }
    })

    if (!existing) {
      return NextResponse.json({ error: 'Không tìm thấy chủ đề cần xóa' }, { status: 404 })
    }

    await prisma.$transaction(async (tx) => {
      // 1. Tìm tất cả lesson thuộc topic này
      const lessons = await tx.lesson.findMany({
        where: { topicId: id },
        select: { id: true }
      })
      const lessonIds = lessons.map(l => l.id)

      if (lessonIds.length > 0) {
        // Dọn dẹp tiến độ, nội dung, từ vựng
        await tx.lessonProgress.deleteMany({ where: { lessonId: { in: lessonIds } } })
        await tx.lessonContent.deleteMany({ where: { lessonId: { in: lessonIds } } })
        await tx.vocabulary.deleteMany({ where: { lessonId: { in: lessonIds } } })
        await tx.examQuestion.updateMany({
          where: { lessonId: { in: lessonIds } },
          data: { lessonId: null }
        })
        await tx.lesson.deleteMany({ where: { topicId: id } })
      }

      // 2. Gỡ liên kết questions thuộc topic nếu có
      await tx.question.updateMany({
        where: { topicId: id },
        data: { topicId: null }
      })

      // 3. Xóa enrollments
      await tx.enrollment.deleteMany({
        where: { topicId: id }
      })

      // 4. Xóa topic
      await tx.topic.delete({
        where: { id }
      })
    })

    return NextResponse.json({
      success: true,
      message: `Đã xóa chủ đề "${existing.title}" cùng các bài học liên quan thành công`
    })
  } catch (error: any) {
    console.error('Error deleting topic:', error)
    return NextResponse.json({ error: error.message || 'Lỗi hệ thống khi xóa chủ đề' }, { status: 500 })
  }
}
