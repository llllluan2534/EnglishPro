import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

// GET /api/flashcards/due?topicId=xxx&limit=20
// Lấy danh sách flashcard cần ôn hôm nay (bao gồm thẻ đến hạn và thẻ từ vựng mới được giáo viên nạp)
export async function GET(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const topicId = searchParams.get('topicId')
  const limit = parseInt(searchParams.get('limit') ?? '20')

  // 1. Lấy các thẻ đã có lịch ôn tập và đã đến hạn
  const dueCards = await prisma.flashcardReview.findMany({
    where: {
      userId: session.user.id,
      nextReviewAt: { lte: new Date() },
      ...(topicId && {
        vocabulary: { lesson: { topicId } },
      }),
    },
    include: {
      vocabulary: {
        include: {
          lesson: {
            select: {
              title: true,
              topicId: true,
              topic: { select: { grade: true, title: true } },
            },
          },
        },
      },
    },
    orderBy: { nextReviewAt: 'asc' },
    take: limit,
  })

  // 2. Nếu số thẻ đến hạn chưa đủ giới hạn limit, tự động nạp các từ vựng mới mà học sinh chưa từng ôn
  const remainingLimit = limit - dueCards.length
  let newCards: any[] = []

  if (remainingLimit > 0) {
    // Lấy ID của tất cả từ vựng học sinh đã từng có bản ghi review
    const reviewedVocabs = await prisma.flashcardReview.findMany({
      where: { userId: session.user.id },
      select: { vocabularyId: true },
    })
    const reviewedVocabIds = reviewedVocabs.map((r) => r.vocabularyId)

    // Tìm các từ vựng thuộc bài học đã xuất bản mà học sinh chưa từng học
    const unreviewedVocabularies = await prisma.vocabulary.findMany({
      where: {
        id: { notIn: reviewedVocabIds },
        lesson: {
          status: 'PUBLISHED',
          ...(topicId ? { topicId } : {}),
        },
      },
      include: {
        lesson: {
          select: {
            title: true,
            topicId: true,
            topic: { select: { grade: true, title: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: remainingLimit,
    })

    newCards = unreviewedVocabularies.map((v) => ({
      id: `new-${v.id}`,
      userId: session.user.id,
      vocabularyId: v.id,
      vocabulary: {
        ...v,
        topic: v.lesson?.topic,
      },
      repetition: 0,
      interval: 1,
      easeFactor: 2.5,
      nextReviewAt: new Date(),
    }))
  }

  // Kết hợp cả thẻ đến hạn và từ vựng mới
  const allCards = [
    ...dueCards.map((c) => ({
      ...c,
      vocabulary: {
        ...c.vocabulary,
        topic: c.vocabulary.lesson?.topic,
      },
    })),
    ...newCards,
  ]

  return NextResponse.json({ cards: allCards, total: allCards.length })
}
