import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth-helpers'
import { ContentStatus } from '@prisma/client'
import { z } from 'zod'

const updateContentStatusSchema = z.object({
  entityType: z.enum(['LESSON', 'EXAM', 'TOPIC', 'QUESTION']),
  id: z.string().min(1),
  status: z.nativeEnum(ContentStatus),
})

// GET /api/admin/content?status=PENDING&type=ALL
export async function GET(req: NextRequest) {
  const { errorResponse } = await requireRole('ADMIN')
  if (errorResponse) return errorResponse

  try {
    const { searchParams } = new URL(req.url)
    const statusParam = searchParams.get('status')
    const statusFilter =
      statusParam && statusParam !== 'ALL' ? (statusParam as ContentStatus) : undefined

    const [lessons, exams, topics] = await Promise.all([
      prisma.lesson.findMany({
        where: statusFilter ? { status: statusFilter } : undefined,
        orderBy: { updatedAt: 'desc' },
        take: 50,
        select: {
          id: true,
          title: true,
          skill: true,
          status: true,
          updatedAt: true,
          author: { select: { name: true, email: true } },
          topic: { select: { title: true, grade: true } },
        },
      }),
      prisma.exam.findMany({
        where: statusFilter ? { status: statusFilter } : undefined,
        orderBy: { updatedAt: 'desc' },
        take: 50,
        select: {
          id: true,
          title: true,
          type: true,
          grade: true,
          status: true,
          updatedAt: true,
          author: { select: { name: true, email: true } },
        },
      }),
      prisma.topic.findMany({
        where: statusFilter ? { status: statusFilter } : undefined,
        orderBy: { updatedAt: 'desc' },
        take: 50,
        select: {
          id: true,
          title: true,
          grade: true,
          status: true,
          updatedAt: true,
          _count: { select: { lessons: true } },
        },
      }),
    ])

    return NextResponse.json({
      lessons,
      exams,
      topics,
    })
  } catch (error) {
    console.error('[ADMIN_CONTENT_GET_ERROR]', error)
    return NextResponse.json({ error: 'Không thể tải danh sách nội dung' }, { status: 500 })
  }
}

// PATCH /api/admin/content — Duyệt nội dung (PENDING -> PUBLISHED / ARCHIVED)
export async function PATCH(req: NextRequest) {
  const { errorResponse } = await requireRole('ADMIN')
  if (errorResponse) return errorResponse

  try {
    const body = await req.json()
    const parsed = updateContentStatusSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dữ liệu duyệt nội dung không hợp lệ', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { entityType, id, status } = parsed.data

    let updated: any = null
    if (entityType === 'LESSON') {
      updated = await prisma.lesson.update({ where: { id }, data: { status } })
    } else if (entityType === 'EXAM') {
      updated = await prisma.exam.update({ where: { id }, data: { status } })
    } else if (entityType === 'TOPIC') {
      updated = await prisma.topic.update({ where: { id }, data: { status } })
    } else if (entityType === 'QUESTION') {
      updated = await prisma.question.update({ where: { id }, data: { status } })
    }

    return NextResponse.json({ success: true, entityType, id, status: updated.status })
  } catch (error) {
    console.error('[ADMIN_CONTENT_PATCH_ERROR]', error)
    return NextResponse.json({ error: 'Không thể cập nhật trạng thái nội dung' }, { status: 500 })
  }
}

