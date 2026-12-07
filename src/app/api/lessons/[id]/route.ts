import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, getStudentFixedGrade } from '@/lib/auth-helpers'

// GET /api/lessons/[id]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse) return errorResponse

  try {
    const { id } = await params

    const lesson = await prisma.lesson.findUnique({
      where: { id },
      include: {
        topic: {
          select: {
            id: true,
            title: true,
            grade: true,
            skill: true,
            status: true,
          },
        },
        author: {
          select: {
            id: true,
            name: true,
          },
        },
        contents: {
          orderBy: { order: 'asc' },
        },
        vocabularies: {
          orderBy: { createdAt: 'asc' },
        },
        progress: {
          where: { userId: user.id },
          select: {
            isCompleted: true,
            score: true,
            timeSpent: true,
            completedAt: true,
            lastAccessedAt: true,
          },
        },
      },
    })

    if (!lesson) {
      return NextResponse.json({ error: 'Không tìm thấy bài học' }, { status: 404 })
    }

    // Học sinh chỉ được xem bài học đã PUBLISHED và đúng khối lớp đã đăng ký
    const isStaff = user.role === 'TEACHER' || user.role === 'ADMIN'
      if (!isStaff) {
        if (lesson.status !== 'PUBLISHED' || lesson.topic.status !== 'PUBLISHED') {
          return NextResponse.json({ error: 'Bài học chưa được công bố' }, { status: 403 })
        }
        const fixedGrade = await getStudentFixedGrade(user)
        if (fixedGrade !== null && lesson.topic.grade !== fixedGrade) {
          return NextResponse.json(
            { error: `Bài học này thuộc Lớp ${lesson.topic.grade}, không nằm trong chương trình Lớp ${fixedGrade} của bạn.` },
            { status: 403 }
          )
        }
      }

      const userProgress = lesson.progress[0] ?? null

      return NextResponse.json({
        lesson: {
          ...lesson,
          isCompleted: userProgress?.isCompleted ?? false,
          userScore: userProgress?.score ?? null,
          userTimeSpent: userProgress?.timeSpent ?? 0,
          completedAt: userProgress?.completedAt ?? null,
        },
      })
    } catch (error) {
      console.error('[LESSON_DETAIL_GET_ERROR]', error)
      return NextResponse.json({ error: 'Không thể tải thông tin bài học' }, { status: 500 })
    }
  }
