import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth-helpers'
import { bulkImportQuestionsSchema } from '@/lib/validations/question.schema'

// POST /api/teacher/questions/import
// Import hàng loạt câu hỏi (từ CSV/Excel đã parse ở client) vào ngân hàng câu hỏi
export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireRole('TEACHER', 'ADMIN')
  if (errorResponse) return errorResponse

  try {
    const body = await req.json()
    const parsed = bulkImportQuestionsSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Dữ liệu câu hỏi import không hợp lệ',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      )
    }

    const { questions } = parsed.data

    const created = await prisma.$transaction(
      questions.map((q) =>
        prisma.question.create({
          data: {
            authorId: user.id,
            skill: q.skill,
            type: q.type,
            difficulty: q.difficulty,
            content: q.content,
            explanation: q.explanation ?? null,
            tags: q.tags,
            status: user.role === 'ADMIN' ? 'PUBLISHED' : q.status,
            points: q.points,
            topicId: q.topicId ?? null,
            options: {
              create: q.options.map((opt, idx) => ({
                text: opt.text,
                isCorrect: opt.isCorrect,
                order: opt.order ?? idx,
                matchKey: opt.matchKey ?? null,
              })),
            },
          },
          select: { id: true },
        })
      )
    )

    return NextResponse.json(
      {
        success: true,
        importedCount: created.length,
        ids: created.map((c) => c.id),
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[QUESTIONS_IMPORT_ERROR]', error)
    return NextResponse.json(
      { error: 'Có lỗi xảy ra khi import danh sách câu hỏi' },
      { status: 500 }
    )
  }
}

