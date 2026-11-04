import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const CreateTopicSchema = z.object({
  title: z.string().min(1, 'Tên chủ đề/Unit không được để trống').max(150),
  grade: z.number().int().min(10).max(12).default(10),
  description: z.string().optional().nullable(),
  order: z.number().int().min(0).default(0),
  status: z.enum(['DRAFT', 'PENDING', 'PUBLISHED', 'ARCHIVED']).default('PUBLISHED'),
})

// GET: Lấy danh sách Unit/Topic
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const grade = searchParams.get('grade')

    const where: any = {}
    if (grade && grade !== 'ALL') {
      where.grade = parseInt(grade)
    }

    const topics = await prisma.topic.findMany({
      where,
      orderBy: [{ grade: 'asc' }, { order: 'asc' }],
      include: {
        _count: {
          select: { lessons: true, questions: true }
        }
      }
    })

    return NextResponse.json({ success: true, topics })
  } catch (error: any) {
    console.error('Error fetching topics:', error)
    return NextResponse.json({ error: error.message || 'Lỗi hệ thống' }, { status: 500 })
  }
}

// POST: Tạo Unit/Topic mới
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })
    }

    const body = await req.json()
    const parsed = CreateTopicSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dữ liệu không hợp lệ', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { title, grade, description, order, status } = parsed.data

    // Kiểm tra trùng lặp
    const existing = await prisma.topic.findFirst({
      where: {
        title: { equals: title.trim(), mode: 'insensitive' },
        grade,
      }
    })

    if (existing) {
      return NextResponse.json(
        { error: `Chủ đề "${title.trim()}" cho khối lớp ${grade} đã tồn tại.` },
        { status: 409 }
      )
    }

    // Tự tính order nếu người dùng truyền 0
    let finalOrder = order
    if (!finalOrder) {
      const last = await prisma.topic.findFirst({
        where: { grade },
        orderBy: { order: 'desc' },
        select: { order: true }
      })
      finalOrder = (last?.order ?? 0) + 1
    }

    const newTopic = await prisma.topic.create({
      data: {
        title: title.trim(),
        grade,
        description: description?.trim() || null,
        order: finalOrder,
        status,
      }
    })

    return NextResponse.json({
      success: true,
      message: `Đã tạo chủ đề "${newTopic.title}" thành công`,
      topic: newTopic
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating topic:', error)
    return NextResponse.json({ error: error.message || 'Lỗi hệ thống khi tạo chủ đề' }, { status: 500 })
  }
}
