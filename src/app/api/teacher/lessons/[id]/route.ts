import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Prisma, ContentStatus, Skill } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const ContentBlockSchema = z.object({
  id: z.string().optional(),
  order: z.number().int().min(0),
  type: z.enum(['text', 'image', 'video', 'audio', 'flashcard_set']),
  content: z.record(z.string(), z.unknown()),
})

const VocabularyItemSchema = z.object({
  id: z.string().optional(),
  word: z.string().min(1, 'Từ vựng không được để trống'),
  pronunciation: z.string().optional().nullable(),
  partOfSpeech: z.string().optional().nullable(),
  definition: z.string().min(1, 'Nghĩa tiếng Việt không được để trống'),
  example: z.string().optional().nullable(),
})

const UpdateLessonSchema = z.object({
  topicId: z.string().optional().nullable(),
  topicName: z.string().optional().nullable(),
  grade: z.number().int().min(10).max(12).optional(),
  title: z.string().min(1, 'Tiêu đề không được để trống').max(200),
  description: z.string().optional().nullable(),
  skill: z.enum(['READING', 'LISTENING', 'WRITING', 'SPEAKING', 'GRAMMAR', 'VOCABULARY']).default('READING'),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).default('MEDIUM'),
  order: z.number().int().min(0).default(1),
  duration: z.number().int().min(1).optional().nullable(),
  status: z.enum(['DRAFT', 'PENDING', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  blocks: z.array(ContentBlockSchema).default([]),
  vocabularies: z.array(VocabularyItemSchema).default([]),
})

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

    const lesson = await prisma.lesson.findUnique({
      where: { id },
      include: {
        topic: {
          select: { id: true, title: true, grade: true }
        },
        contents: {
          orderBy: { order: 'asc' }
        },
        author: {
          select: { id: true, name: true, email: true }
        }
      }
    })

    if (!lesson) {
      return NextResponse.json({ error: 'Không tìm thấy bài giảng' }, { status: 404 })
    }

    return NextResponse.json({ success: true, lesson })
  } catch (error: any) {
    console.error('Error fetching lesson:', error)
    return NextResponse.json({ error: error.message || 'Lỗi hệ thống' }, { status: 500 })
  }
}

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
    const parsed = UpdateLessonSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dữ liệu không hợp lệ', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { topicId, topicName, grade, title, description, skill, difficulty, order, duration, status, blocks, vocabularies } = parsed.data

    const existing = await prisma.lesson.findUnique({
      where: { id },
      select: { id: true, authorId: true, topicId: true }
    })

    if (!existing) {
      return NextResponse.json({ error: 'Không tìm thấy bài giảng cần sửa' }, { status: 404 })
    }

    if (session.user.role === 'TEACHER' && existing.authorId !== session.user.id) {
      return NextResponse.json({ error: 'Bạn chỉ có quyền sửa bài giảng do chính bạn tạo' }, { status: 403 })
    }

    let finalTopicId = topicId?.trim() || existing.topicId

    if (topicName && topicName.trim()) {
      const trimmedTopicName = topicName.trim()
      const targetGrade = grade || 10
      let foundTopic = await prisma.topic.findFirst({
        where: {
          title: { equals: trimmedTopicName, mode: 'insensitive' },
          grade: targetGrade,
        },
        select: { id: true },
      })

      if (!foundTopic) {
        const lastTopic = await prisma.topic.findFirst({
          where: { grade: targetGrade },
          orderBy: { order: 'desc' },
          select: { order: true },
        })
        const nextOrder = (lastTopic?.order ?? 0) + 1

        foundTopic = await prisma.topic.create({
          data: {
            title: trimmedTopicName,
            grade: targetGrade,
            order: nextOrder,
            description: `Chủ đề ${trimmedTopicName} - Lớp ${targetGrade}`,
          },
          select: { id: true },
        })
      }
      finalTopicId = foundTopic.id
    }

    const updatedLesson = await prisma.$transaction(async (tx) => {
      // 1. Cập nhật Lesson
      const lesson = await tx.lesson.update({
        where: { id },
        data: {
          topicId: finalTopicId,
          title,
          description: description ?? null,
          skill,
          difficulty,
          order,
          duration: duration ?? null,
          status,
        }
      })

      // 2. Xóa các blocks cũ và tạo lại danh sách blocks mới
      await tx.lessonContent.deleteMany({
        where: { lessonId: id }
      })

      if (blocks.length > 0) {
        await tx.lessonContent.createMany({
          data: blocks.map((b, idx) => ({
            lessonId: id,
            order: b.order !== undefined ? b.order : idx,
            type: b.type,
            content: b.content as Prisma.JsonObject,
          }))
        })
      }

      // 3. Cập nhật từ vựng (Vocabulary)
      await tx.vocabulary.deleteMany({
        where: { lessonId: id }
      })

      if (vocabularies.length > 0) {
        await tx.vocabulary.createMany({
          data: vocabularies.map((v) => ({
            lessonId: id,
            word: v.word.trim(),
            pronunciation: v.pronunciation?.trim() || null,
            partOfSpeech: v.partOfSpeech?.trim() || null,
            definition: v.definition.trim(),
            example: v.example?.trim() || null,
          }))
        })
      }

      return lesson
    })

    return NextResponse.json({
      success: true,
      message: 'Cập nhật bài giảng thành công',
      lesson: updatedLesson
    })
  } catch (error: any) {
    console.error('Error updating lesson:', error)
    return NextResponse.json({ error: error.message || 'Lỗi hệ thống khi cập nhật bài giảng' }, { status: 500 })
  }
}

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

    const existing = await prisma.lesson.findUnique({
      where: { id },
      select: { id: true, authorId: true, title: true }
    })

    if (!existing) {
      return NextResponse.json({ error: 'Không tìm thấy bài giảng cần xóa' }, { status: 404 })
    }

    if (session.user.role === 'TEACHER' && existing.authorId !== session.user.id) {
      return NextResponse.json({ error: 'Bạn chỉ có quyền xóa bài giảng do chính bạn tạo' }, { status: 403 })
    }

    await prisma.$transaction(async (tx) => {
      // Xóa tiến độ bài học của học sinh nếu có
      await tx.lessonProgress.deleteMany({
        where: { lessonId: id }
      })
      // Xóa các block nội dung
      await tx.lessonContent.deleteMany({
        where: { lessonId: id }
      })
      // Xóa liên kết đề thi nếu có
      await tx.examQuestion.updateMany({
        where: { lessonId: id },
        data: { lessonId: null }
      })
      // Xóa từ vựng
      await tx.vocabulary.deleteMany({
        where: { lessonId: id }
      })
      // Xóa bài giảng
      await tx.lesson.delete({
        where: { id }
      })
    })

    return NextResponse.json({
      success: true,
      message: `Đã xóa bài giảng "${existing.title}" thành công`
    })
  } catch (error: any) {
    console.error('Error deleting lesson:', error)
    return NextResponse.json({ error: error.message || 'Lỗi hệ thống khi xóa bài giảng' }, { status: 500 })
  }
}
