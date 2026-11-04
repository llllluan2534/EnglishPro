import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import Script from 'next/script'
import { ArrowLeft } from 'lucide-react'
import CreateExamForm from '@/components/teacher/CreateExamForm'

export default async function TeacherEditExamPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
    redirect('/dashboard')
  }

  const { id } = await params

  // 1. Fetch đề thi cần sửa
  const exam = await prisma.exam.findUnique({
    where: { id },
    include: {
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

  // Nếu là giáo viên, chỉ được sửa đề của chính mình
  if (session.user.role === 'TEACHER' && exam.authorId !== session.user.id) {
    redirect('/teacher/exams')
  }

  // 2. Fetch danh sách câu hỏi có sẵn từ ngân hàng để chọn thêm nếu muốn
  const questions = await prisma.question.findMany({
    select: {
      id: true,
      skill: true,
      type: true,
      difficulty: true,
      content: true,
      points: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })

  const availableQuestions = questions.map(q => {
    let text = ''
    try {
      const c = typeof q.content === 'string' ? JSON.parse(q.content) : q.content
      text = c?.text || c?.question || c?.passageTitle || 'Câu hỏi trắc nghiệm'
    } catch {
      text = 'Nội dung câu hỏi'
    }

    return {
      id: q.id,
      skill: q.skill,
      type: q.type,
      difficulty: q.difficulty,
      text,
      points: q.points,
    }
  })

  // 3. Chuẩn hóa câu hỏi trong đề thi thành định dạng cho CreateExamForm
  const formattedQuestions: any[] = []
  for (const section of exam.sections) {
    for (const qRel of section.questions) {
      const q = qRel.question
      let qText = ''
      let passageText = ''
      try {
        const c = typeof q.content === 'string' ? JSON.parse(q.content) : q.content
        qText = c?.text || ''
        passageText = c?.passage || ''
      } catch {
        qText = ''
      }

      formattedQuestions.push({
        id: q.id,
        skill: q.skill,
        type: q.type,
        difficulty: q.difficulty,
        points: qRel.points ?? q.points ?? 1,
        text: qText,
        passage: passageText,
        options: q.options.map(opt => ({
          text: opt.text,
          isCorrect: opt.isCorrect,
          order: opt.order,
        })),
        explanation: q.explanation || '',
        isFromBank: true,
      })
    }
  }

  const initialExamData = {
    id: exam.id,
    title: exam.title,
    description: exam.description,
    type: exam.type,
    grade: exam.grade,
    duration: exam.duration,
    passingScore: exam.passingScore,
    status: exam.status,
    isPublic: exam.isPublic,
    startAt: exam.startAt ? exam.startAt.toISOString() : null,
    endAt: exam.endAt ? exam.endAt.toISOString() : null,
    maxAttempts: exam.maxAttempts,
    showResult: exam.showResult,
    assignedGrades: exam.assignedTo.filter(a => a.grade !== null).map(a => a.grade!),
    assignedUserIds: exam.assignedTo.filter(a => a.userId !== null).map(a => a.userId!),
    questions: formattedQuestions,
  }

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        :root{
          --paper:#FBF6EC; --paper-line:#E7DEC9; --ink:#1D2B4F; --ink-soft:#6B7A94;
          --red:#C1432E; --gold:#E3A73B; --green:#4C7A6B; --card:#FFFDF7;
        }
        
        .studio-edit-exam {
          background:var(--paper);
          background-image:linear-gradient(var(--paper-line) 1px, transparent 1px);
          background-size:100% 34px;
          font-family:'Inter',sans-serif;
          color:var(--ink);
          padding:0 0 80px;
          min-height: 100vh;
        }
        .studio-edit-exam * { box-sizing:border-box; }
        
        .studio-edit-exam .page {
          max-width:1100px;
          margin:0 auto;
          padding:40px 32px 0 96px;
          position:relative;
        }
        .studio-edit-exam .margin-rule {
          position:absolute; left:56px; top:0; bottom:0; width:2px; background:var(--red); opacity:.55;
        }
        .studio-edit-exam .margin-rule::before {
          content:''; position:absolute; left:-5px; top:0; width:12px; height:12px; border-radius:50%; background:var(--red);
        }
        .studio-edit-exam .eyebrow {
          font-family:'JetBrains Mono',monospace; font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--red); font-weight:700; display:flex; align-items:center; gap:10px; margin-bottom:10px;
        }
        .studio-edit-exam .eyebrow::after {
          content:''; flex:1; height:1px; background:var(--paper-line);
        }
        .studio-edit-exam .page-head h1 {
          font-family:'Fraunces',serif; font-size:36px; font-weight:900; letter-spacing:-.02em; margin:0 0 8px; line-height:1.15; color:var(--ink);
        }
        .studio-edit-exam .page-head p { font-size:14px; color:var(--ink-soft); line-height:1.6; margin:0; }

        @media (max-width:860px){
          .studio-edit-exam .page {padding-left:48px; padding-right:20px;} .studio-edit-exam .margin-rule {left:20px;}
        }
        @media (max-width:640px){
          .studio-edit-exam .page {padding:20px 14px 60px 26px !important;}
          .studio-edit-exam .margin-rule {left:10px !important; opacity:.35 !important;}
          .studio-edit-exam .page-head h1 {font-size:26px !important;}
        }
        `
        }}
      />

      {/* Script Mammoth parse docx */}
      <Script
        src="https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js"
        strategy="lazyOnload"
      />

      <div className="studio-edit-exam">
        <div className="page">
          <div className="margin-rule" />

          {/* Back link */}
          <div className="mb-6">
            <Link
              href={`/teacher/exams/${exam.id}`}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#FFFDF7] text-[#1D2B4F] text-xs font-bold font-mono border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#E7DEC9] transition-all"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              <ArrowLeft size={14} />
              QUAY LẠI CHI TIẾT ĐỀ THI
            </Link>
          </div>

          {/* Page Head */}
          <div className="page-head mb-8">
            <div className="eyebrow">Chỉnh sửa đề thi • Khảo thí & Kiểm tra</div>
            <h1>Chỉnh sửa: {exam.title}</h1>
            <p>
              Cập nhật thông tin đề thi, thời gian làm bài, cấu trúc câu hỏi hoặc bổ sung thêm câu hỏi mới từ file Word, văn bản dán hoặc ngân hàng đề.
            </p>
          </div>

          {/* Form chỉnh sửa */}
          <CreateExamForm
            availableQuestions={availableQuestions}
            initialExam={initialExamData}
          />
        </div>
      </div>
    </>
  )
}
