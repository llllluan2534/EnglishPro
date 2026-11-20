import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { 
  ArrowLeft, Edit3, BookOpen, Music, Mic, Globe, 
  Layers, Clock, CheckCircle2, FileText, ChevronRight,
  ExternalLink, Sparkles
} from 'lucide-react'
import { Skill, ContentStatus } from '@prisma/client'

const SKILL_META: Record<Skill, { label: string; icon: React.ReactNode; color: string; bg: string }> = {
  READING:    { label: 'Reading (Đọc)',       icon: <BookOpen size={14} />,  color: '#1D2B4F', bg: '#DCE9E3' },
  LISTENING:  { label: 'Listening (Nghe)',    icon: <Music size={14} />,     color: '#6B46C1', bg: '#EDE9FE' },
  SPEAKING:   { label: 'Speaking (Nói)',      icon: <Mic size={14} />,       color: '#059669', bg: '#D1FAE5' },
  WRITING:    { label: 'Writing (Viết)',      icon: <Globe size={14} />,     color: '#2563EB', bg: '#DBEAFE' },
  GRAMMAR:    { label: 'Grammar (Ngữ pháp)',  icon: <BookOpen size={14} />,  color: '#C1432E', bg: '#F3DAD3' },
  VOCABULARY: { label: 'Vocabulary (Từ vựng)',icon: <Layers size={14} />,    color: '#D97706', bg: '#FEF3C7' },
}

const STATUS_META: Record<ContentStatus, { label: string; color: string; bg: string }> = {
  DRAFT:     { label: 'BẢN NHÁP',     color: '#6B7A94', bg: '#FBF6EC' },
  PENDING:   { label: 'CHỜ DUYỆT',    color: '#D97706', bg: '#FEF3C7' },
  PUBLISHED: { label: 'ĐÃ XUẤT BẢN',  color: '#4C7A6B', bg: '#DCE9E3' },
  ARCHIVED:  { label: 'LƯU TRỮ',      color: '#6B7A94', bg: '#E2E8F0' },
}

interface Props {
  params: Promise<{ id: string }>
}

export default async function TeacherLessonDetailPage({ params }: Props) {
  const session = await auth()
  if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
    redirect('/dashboard')
  }

  const { id } = await params

  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: {
      topic: { select: { id: true, title: true, grade: true } },
      author: { select: { id: true, name: true, email: true } },
      contents: { orderBy: { order: 'asc' } },
      vocabularies: { orderBy: { createdAt: 'asc' } },
      examQuestions: {
        select: {
          id: true,
          question: {
            select: {
              id: true,
              type: true,
              content: true,
              difficulty: true,
            }
          }
        }
      },
      _count: {
        select: {
          progress: true,
        }
      }
    }
  })

  if (!lesson) {
    notFound()
  }

  const canEdit = session.user.role === 'ADMIN' || lesson.authorId === session.user.id
  const skillMeta = SKILL_META[lesson.skill] || {
    label: lesson.skill,
    icon: <BookOpen size={14} />,
    color: '#1D2B4F',
    bg: '#FBF6EC',
  }
  const statusMeta = STATUS_META[lesson.status] || {
    label: lesson.status,
    color: '#6B7A94',
    bg: '#FBF6EC',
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
        
        .studio-lesson-detail {
          background:var(--paper);
          background-image:linear-gradient(var(--paper-line) 1px, transparent 1px);
          background-size:100% 34px;
          font-family:'Inter',sans-serif;
          color:var(--ink);
          padding:0 0 80px;
          min-height: 100vh;
        }
        .studio-lesson-detail * { box-sizing:border-box; }
        
        .studio-lesson-detail .page {
          max-width:1100px;
          margin:0 auto;
          padding:40px 32px 0 96px;
          position:relative;
        }
        .studio-lesson-detail .margin-rule {
          position:absolute; left:56px; top:0; bottom:0; width:2px; background:var(--red); opacity:.55;
        }
        .studio-lesson-detail .margin-rule::before {
          content:''; position:absolute; left:-5px; top:0; width:12px; height:12px; border-radius:50%; background:var(--red);
        }
        .studio-lesson-detail .eyebrow {
          font-family:'JetBrains Mono',monospace; font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--red); font-weight:700; display:flex; align-items:center; gap:10px; margin-bottom:10px;
        }
        .studio-lesson-detail .eyebrow::after {
          content:''; flex:1; height:1px; background:repeating-linear-gradient(90deg,var(--ink-soft) 0 6px, transparent 6px 12px); opacity:.5;
        }

        @media (max-width:860px){
          .studio-lesson-detail .page {padding-left:48px; padding-right:20px;} .studio-lesson-detail .margin-rule {left:20px;}
        }
        @media (max-width:640px){
          .studio-lesson-detail .page {padding:20px 14px 60px 26px !important;}
          .studio-lesson-detail .margin-rule {left:10px !important; opacity:.35 !important;}
        }
        `
        }}
      />

      <div className="studio-lesson-detail">
        <div className="page">
          <div className="margin-rule" />

          {/* Navigation Bar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/teacher/lessons"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#FFFDF7] text-[#1D2B4F] text-xs font-bold font-mono border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#E7DEC9] transition-all"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              <ArrowLeft size={14} />
              QUAY LẠI DANH SÁCH BÀI HỌC
            </Link>

            <div className="flex items-center gap-2">
              <Link
                href={`/learn/${lesson.topicId}/${lesson.id}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFDF7] text-[#4C7A6B] text-xs font-bold font-mono border-2 border-[#4C7A6B] shadow-[2px_2px_0_#4C7A6B] hover:bg-[#DCE9E3] transition-all"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                <ExternalLink size={13} />
                XEM GIAO DIỆN HỌC SINH
              </Link>

              {canEdit && (
                <Link
                  href={`/teacher/lessons/${lesson.id}/edit`}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#1D2B4F] text-white text-xs font-bold font-mono border-2 border-[#1D2B4F] shadow-[2px_2px_0_#C1432E] hover:bg-[#2A3C6B] transition-all"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  <Edit3 size={13} />
                  CHỈNH SỬA BÀI HỌC
                </Link>
              )}
            </div>
          </div>

          {/* Header Info Card */}
          <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-6 md:p-8 shadow-[6px_6px_0_#1D2B4F] mb-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 text-xs font-mono font-bold bg-[#1D2B4F] text-white">
                  LỚP {lesson.topic.grade}
                </span>
                <span className="text-xs font-mono text-[#6B7A94]">
                  Unit: <strong className="text-[#1D2B4F]">{lesson.topic.title}</strong>
                </span>
                <span className="text-xs font-mono text-[#6B7A94]">• Thứ tự #{lesson.order}</span>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-mono font-bold border"
                  style={{
                    color: skillMeta.color,
                    backgroundColor: skillMeta.bg,
                    borderColor: skillMeta.color,
                  }}
                >
                  {skillMeta.icon}
                  {skillMeta.label}
                </span>

                <span
                  className="px-2.5 py-0.5 text-xs font-mono font-bold border"
                  style={{
                    color: statusMeta.color,
                    backgroundColor: statusMeta.bg,
                    borderColor: statusMeta.color,
                  }}
                >
                  {statusMeta.label}
                </span>
              </div>
            </div>

            <h1
              className="text-2xl md:text-3xl font-bold text-[#1D2B4F]"
              style={{ fontFamily: "'Fraunces', serif" }}
            >
              {lesson.title}
            </h1>

            {lesson.description && (
              <p className="text-sm text-[#6B7A94] leading-relaxed bg-[#FBF6EC] p-3 border border-[#E7DEC9]">
                {lesson.description}
              </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#E7DEC9] text-xs font-mono text-[#6B7A94]">
              <div>
                <span className="block text-[10px] uppercase text-[#6B7A94]">Thời lượng</span>
                <strong className="text-[#1D2B4F] font-bold text-sm">{lesson.duration || 45} phút</strong>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-[#6B7A94]">Độ khó</span>
                <strong className="text-[#1D2B4F] font-bold text-sm">{lesson.difficulty}</strong>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-[#6B7A94]">Tác giả</span>
                <strong className="text-[#1D2B4F] font-bold text-sm">{lesson.author?.name || 'Hệ thống'}</strong>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-[#6B7A94]">Học sinh đã học</span>
                <strong className="text-[#1D2B4F] font-bold text-sm">{lesson._count.progress} lượt</strong>
              </div>
            </div>
          </div>

          {/* Vocabulary Summary Block (Nếu có từ vựng) */}
          {lesson.vocabularies && lesson.vocabularies.length > 0 && (
            <div className="mb-8 space-y-4">
              <div className="border-b-2 border-dashed border-[#D8CDAE] pb-2 flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#1D2B4F] flex items-center gap-2" style={{ fontFamily: "'Fraunces', serif" }}>
                  <BookOpen size={20} className="text-[#C1432E]" />
                  Tổng hợp Từ vựng trọng tâm ({lesson.vocabularies.length} từ)
                </h2>
                <span className="text-xs font-mono font-bold text-[#6B7A94]">
                  Unit: {lesson.topic.title}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {lesson.vocabularies.map((vocab, vIdx) => (
                  <div
                    key={vocab.id || vIdx}
                    className="p-4 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] space-y-1.5 font-mono text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="w-5 h-5 flex items-center justify-center bg-[#1D2B4F] text-white text-[10px] font-bold">
                        {vIdx + 1}
                      </span>
                      <strong className="text-sm font-bold text-[#1D2B4F]">{vocab.word}</strong>
                      {vocab.pronunciation && (
                        <span className="text-[#C1432E] font-medium text-[11px] bg-[#FDF0ED] px-1.5 py-0.5 border border-[#C1432E]/30">
                          {vocab.pronunciation}
                        </span>
                      )}
                      {vocab.partOfSpeech && (
                        <span className="text-[#1D2B4F] text-[10px] font-bold uppercase bg-[#E7DEC9] px-1.5 py-0.5">
                          {vocab.partOfSpeech}
                        </span>
                      )}
                    </div>
                    <div className="text-[#1D2B4F] font-medium pt-1">
                      <span className="text-[#6B7A94] mr-1">Nghĩa:</span>
                      {vocab.definition}
                    </div>
                    {vocab.example && (
                      <div className="text-[11px] text-[#6B7A94] italic bg-[#FBF6EC] p-2 border-l-2 border-[#C1432E] mt-1">
                        &ldquo;{vocab.example}&rdquo;
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Lesson Content Blocks */}
          <div className="space-y-6">
            <div className="border-b-2 border-dashed border-[#D8CDAE] pb-2 flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
                Nội dung bài giảng ({lesson.contents.length} khối hiển thị)
              </h2>
            </div>

            {lesson.contents.length === 0 ? (
              <div className="p-8 text-center bg-[#FFFDF7] border-2 border-dashed border-[#1D2B4F]">
                <p className="text-xs font-mono text-[#6B7A94]">Bài giảng chưa có khối nội dung nào.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {lesson.contents.map((block, idx) => {
                  const content = block.content as any
                  return (
                    <div
                      key={block.id || idx}
                      className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-5 shadow-[4px_4px_0_#1D2B4F] space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs font-mono pb-2 border-b border-[#E7DEC9]">
                        <span className="font-bold text-[#C1432E] uppercase">
                          Khối {idx + 1}: Loại [{block.type}]
                        </span>
                        <span className="text-[#6B7A94]">Thứ tự hiển thị: #{block.order}</span>
                      </div>

                      {block.type === 'text' && content?.html && (
                        <div
                          className="prose prose-slate max-w-none text-sm text-[#1D2B4F] prose-table:border-collapse prose-table:w-full prose-table:my-4 prose-table:border-2 prose-table:border-[#1D2B4F] prose-table:bg-[#FFFDF7] prose-table:shadow-[4px_4px_0_#1D2B4F] prose-th:bg-[#1D2B4F] prose-th:text-[#FBF6EC] prose-th:font-mono prose-th:font-bold prose-th:text-xs prose-th:uppercase prose-th:tracking-wider prose-th:p-3 prose-th:border prose-th:border-[#3A4A72] prose-th:text-left prose-td:border prose-td:border-[#D8CDAE] prose-td:p-3 prose-td:text-sm prose-td:text-[#1D2B4F]"
                          dangerouslySetInnerHTML={{ __html: content.html }}
                        />
                      )}

                      {block.type === 'audio' && content?.url && (
                        <div className="p-3.5 bg-[#FBF6EC] border border-[#1D2B4F] space-y-2">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-1.5 border-b border-dashed border-[#D8CDAE]">
                            <span className="text-xs font-mono font-bold text-[#6B46C1] flex items-center gap-1.5">
                              <Music size={14} /> {content.title || 'File âm thanh bài giảng'}
                            </span>
                            {content.description && (
                              <span className="text-[11px] font-mono text-[#6B7A94] italic">
                                {content.description}
                              </span>
                            )}
                          </div>
                          <audio controls className="w-full h-10">
                            <source src={content.url} />
                          </audio>
                        </div>
                      )}

                      {block.type === 'video' && content?.url && (
                        <div className="p-3 bg-[#FBF6EC] border border-[#1D2B4F] space-y-2">
                          <span className="text-xs font-mono font-bold text-[#C1432E]">
                            Video liên kết: <a href={content.url} target="_blank" className="underline">{content.url}</a>
                          </span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Questions Attached */}
            <div className="pt-6">
              <div className="border-b-2 border-dashed border-[#D8CDAE] pb-2 flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
                  Câu hỏi ôn luyện đính kèm ({lesson.examQuestions.length})
                </h2>
                <Link
                  href="/teacher/questions/create"
                  className="text-xs font-mono font-bold text-[#C1432E] hover:underline"
                >
                  + Soạn thêm câu hỏi
                </Link>
              </div>

              {lesson.examQuestions.length === 0 ? (
                <div className="p-6 text-center bg-[#FFFDF7] border-2 border-dashed border-[#E7DEC9]">
                  <p className="text-xs font-mono text-[#6B7A94]">Chưa có câu hỏi ôn luyện nào được gán vào bài học này.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {lesson.examQuestions.map((eq, qIdx) => {
                    const qContent = eq.question.content as any
                    return (
                      <div
                        key={eq.id}
                        className="p-3.5 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] flex items-start gap-2.5"
                      >
                        <span className="w-5 h-5 flex items-center justify-center font-mono font-bold text-[11px] bg-[#1D2B4F] text-white shrink-0">
                          {qIdx + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-[#1D2B4F] line-clamp-2">
                            {qContent?.text || qContent?.prompt || 'Nội dung câu hỏi...'}
                          </p>
                          <span className="text-[10px] font-mono text-[#6B7A94] uppercase mt-1 block">
                            Dạng: {eq.question.type} • Mức: {eq.question.difficulty}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
