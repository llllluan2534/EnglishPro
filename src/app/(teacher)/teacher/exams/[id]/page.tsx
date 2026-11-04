import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect, notFound } from 'next/navigation'
import ExamDetailClient from '@/components/teacher/ExamDetailClient'

export default async function TeacherExamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
    redirect('/dashboard')
  }

  const { id } = await params

  const exam = await prisma.exam.findUnique({
    where: { id },
    include: {
      author: {
        select: { name: true, email: true },
      },
      assignedTo: true,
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
    },
  })

  if (!exam) {
    notFound()
  }

  const isAuthorOrAdmin = session.user.role === 'ADMIN' || exam.authorId === session.user.id

  const serializedExam = {
    ...exam,
    startAt: exam.startAt ? exam.startAt.toISOString() : null,
    endAt: exam.endAt ? exam.endAt.toISOString() : null,
    createdAt: exam.createdAt.toISOString(),
    updatedAt: exam.updatedAt.toISOString(),
    sections: exam.sections.map(s => ({
      ...s,
      questions: s.questions.map(qRel => ({
        ...qRel,
        question: {
          ...qRel.question,
          content: typeof qRel.question.content === 'object' && qRel.question.content !== null
            ? (qRel.question.content as any)
            : {},
          options: qRel.question.options.map(opt => ({
            id: opt.id,
            text: opt.text,
            isCorrect: opt.isCorrect,
            order: opt.order,
          })),
        },
      })),
    })),
  }

  return <ExamDetailClient exam={serializedExam as any} isAuthorOrAdmin={isAuthorOrAdmin} />
}
