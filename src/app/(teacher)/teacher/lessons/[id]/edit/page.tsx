import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect, notFound } from 'next/navigation'
import LessonCreateForm from '@/components/teacher/LessonCreateForm'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

interface Props {
  params: Promise<{ id: string }>
}

export default async function TeacherEditLessonPage({ params }: Props) {
  const session = await auth()
  if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
    redirect('/dashboard')
  }

  const { id } = await params

  const [lesson, allTopics] = await Promise.all([
    prisma.lesson.findUnique({
      where: { id },
      include: {
        topic: {
          select: { id: true, title: true, grade: true }
        },
        contents: {
          orderBy: { order: 'asc' }
        },
        vocabularies: {
          orderBy: { createdAt: 'asc' }
        }
      }
    }),
    prisma.topic.findMany({
      orderBy: [{ grade: 'asc' }, { order: 'asc' }],
      select: { id: true, title: true, grade: true },
    })
  ])

  if (!lesson) {
    notFound()
  }

  if (session.user.role === 'TEACHER' && lesson.authorId !== session.user.id) {
    redirect('/teacher/lessons')
  }

  // Tách các content blocks
  let textHtml = ''
  let videoUrl = ''
  const audios: Array<{ id?: string; url: string; title: string; description?: string; transcript?: string }> = []

  for (const block of lesson.contents) {
    const c = block.content as any
    if (block.type === 'text' && c?.html) {
      textHtml = c.html
    } else if (block.type === 'audio' && c?.url) {
      audios.push({
        id: block.id,
        url: c.url,
        title: c.title || `Track ${String(audios.length + 1).padStart(2, '0')}: Audio ${audios.length + 1}`,
        description: c.description || '',
        transcript: c.transcript || '',
      })
    } else if (block.type === 'video' && c?.url) {
      videoUrl = c.url
    }
  }

  const initialLessonData = {
    id: lesson.id,
    title: lesson.title,
    description: lesson.description,
    skill: lesson.skill as any,
    difficulty: lesson.difficulty as any,
    order: lesson.order,
    htmlContent: textHtml,
    audioUrl: audios[0]?.url || null,
    audios,
    videoUrl,
    status: lesson.status,
    vocabularies: lesson.vocabularies.map(v => ({
      id: v.id,
      word: v.word,
      pronunciation: v.pronunciation || '',
      partOfSpeech: v.partOfSpeech || '',
      definition: v.definition,
      example: v.example || '',
    })),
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
        
        .studio-create-lesson {
          background:var(--paper);
          background-image:linear-gradient(var(--paper-line) 1px, transparent 1px);
          background-size:100% 34px;
          font-family:'Inter',sans-serif;
          color:var(--ink);
          padding:0 0 80px;
          min-height: 100vh;
        }
        .studio-create-lesson * { box-sizing:border-box; }
        
        .studio-create-lesson .page {
          max-width:1100px;
          margin:0 auto;
          padding:40px 32px 0 96px;
          position:relative;
        }
        .studio-create-lesson .margin-rule {
          position:absolute; left:56px; top:0; bottom:0; width:2px; background:var(--red); opacity:.55;
        }
        .studio-create-lesson .margin-rule::before {
          content:''; position:absolute; left:-5px; top:0; width:12px; height:12px; border-radius:50%; background:var(--red);
        }
        .studio-create-lesson .eyebrow {
          font-family:'JetBrains Mono',monospace; font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--red); font-weight:700; display:flex; align-items:center; gap:10px; margin-bottom:10px;
        }
        .studio-create-lesson .eyebrow::after {
          content:''; flex:1; height:1px; background:var(--paper-line);
        }
        
        @media (max-width:860px){
          .studio-create-lesson .page {padding-left:48px; padding-right:20px;} .studio-create-lesson .margin-rule {left:20px;}
        }
        @media (max-width:640px){
          .studio-create-lesson .page {padding:20px 14px 60px 26px !important;}
          .studio-create-lesson .margin-rule {left:10px !important; opacity:.35 !important;}
        }
        `
        }}
      />

      <div className="studio-create-lesson">
        <div className="page">
          <div className="margin-rule" />

          {/* Nút quay lại */}
          <div className="mb-6">
            <Link
              href="/teacher/lessons"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#FFFDF7] text-[#1D2B4F] text-xs font-bold font-mono border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#E7DEC9] transition-all"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              <ArrowLeft size={14} />
              QUAY LẠI DANH SÁCH BÀI HỌC
            </Link>
          </div>

          <div className="mb-8">
            <div className="eyebrow">Chỉnh sửa bài giảng • Giáo án điện tử</div>
            <p className="text-xs font-mono text-[#6B7A94] mt-1">
              Chủ đề: <strong className="text-[#1D2B4F]">{lesson.topic.title}</strong> (Lớp {lesson.topic.grade})
            </p>
          </div>

          {/* Form chỉnh sửa */}
          <LessonCreateForm
            topicId={lesson.topicId}
            initialLesson={initialLessonData}
            availableTopics={allTopics}
          />
        </div>
      </div>
    </>
  )
}
