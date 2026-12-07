import { auth } from '@/lib/auth'
import { getStudentFixedGrade } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  Eye,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  BookOpen,
  ArrowLeft
} from 'lucide-react'

async function getTopicWithLessons(topicId: string, userId: string) {
  const [topic, lessonProgress] = await Promise.all([
    prisma.topic.findUnique({
      where: { id: topicId, status: 'PUBLISHED' },
      include: {
        lessons: {
          where: { status: 'PUBLISHED' },
          orderBy: { order: 'asc' },
          include: {
            _count: {
              select: {
                contents: true,
                vocabularies: true,
                examQuestions: true,
              },
            },
          },
        },
      },
    }),
    prisma.lessonProgress.findMany({
      where: { userId, lesson: { topicId } },
    }),
  ])

  if (!topic) return null

  // Map progress to lessons
  const lessonsWithProgress = topic.lessons.map((lesson) => {
    const progress = lessonProgress.find((p) => p.lessonId === lesson.id)
    return {
      ...lesson,
      isCompleted: progress?.isCompleted ?? false,
    }
  })

  return { ...topic, lessons: lessonsWithProgress }
}

export default async function TopicPage({
  params,
}: {
  params: Promise<{ topicId: string }> | { topicId: string }
}) {
  const session = await auth()
  if (!session) return null

  const resolvedParams = await Promise.resolve(params)
  const topicId = resolvedParams.topicId
  const [topic, fixedGrade] = await Promise.all([
    getTopicWithLessons(topicId, session.user.id),
    getStudentFixedGrade(session.user),
  ])

    if (!topic || (fixedGrade !== null && topic.grade !== fixedGrade)) {
      notFound()
    }

    const completedCount = topic.lessons.filter((l) => l.isCompleted).length
    const progressPercent =
      topic.lessons.length > 0
        ? Math.round((completedCount / topic.lessons.length) * 100)
        : 0

    return (
      <>
        <style
          dangerouslySetInnerHTML={{
            __html: `
        :root{
          --paper:#FBF6EC; --paper-line:#E7DEC9; --ink:#1D2B4F; --ink-soft:#6B7A94;
          --red:#C1432E; --gold:#E3A73B; --green:#4C7A6B; --card:#FFFDF7;
        }
        
        .studio-topic {
          background:var(--paper);
          background-image:linear-gradient(var(--paper-line) 1px, transparent 1px);
          background-size:100% 34px;
          font-family:'Inter',sans-serif;
          color:var(--ink);
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }
        .studio-topic * { box-sizing:border-box; }
        
        .studio-topic .page {
          max-width:1180px;
          width: 100%;
          margin:0 auto;
          padding:40px 32px 80px 96px;
          position:relative;
          flex: 1;
          min-height: 100vh;
        }
        .studio-topic .margin-rule {
          position:absolute; left:56px; top:0; bottom:0; width:2px; background:var(--red); opacity:.55; pointer-events: none;
        }
        .studio-topic .margin-rule::before {
          content:''; position:absolute; left:-5px; top:0; width:12px; height:12px; border-radius:50%; background:var(--red);
        }
        .studio-topic .eyebrow {
          font-family:'JetBrains Mono',monospace; font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--red); font-weight:700; display:flex; align-items:center; gap:10px; margin-bottom:10px;
        }
        .studio-topic .eyebrow::after {
          content:''; flex:1; height:1px; background:repeating-linear-gradient(90deg,var(--ink-soft) 0 6px, transparent 6px 12px); opacity:.5;
        }
        .studio-topic .page-head { display:flex; justify-content:space-between; align-items:flex-end; gap:30px; padding-bottom:32px; margin-bottom:36px; border-bottom:2px dashed #D8CDAE; flex-wrap:wrap;}
        .studio-topic .page-head h1 { font-family:'Fraunces',serif; font-weight:600; font-size:38px; margin:0 0 12px; }
        .studio-topic .page-head h1 em { font-style:italic; color:var(--red); }
        .studio-topic .page-head p { font-size:15px; color:var(--ink-soft); max-width:620px; line-height:1.6; margin:0; }
        .studio-topic .progress-ticket { font-family:'JetBrains Mono',monospace; font-size:12px; font-weight:700; border:2px solid var(--ink); padding:10px 18px; letter-spacing:.05em; white-space:nowrap; background:var(--card); box-shadow: 3px 3px 0 var(--ink); }

        @media (max-width:860px){
          .studio-topic .page {padding-left:56px; padding-right:20px;} .studio-topic .margin-rule {left:24px;}
          .studio-topic .page-head h1 {font-size:28px;}
        }
        @media (max-width:640px){
          .studio-topic .page {padding:24px 16px 60px 32px !important;}
          .studio-topic .margin-rule {left:14px !important; opacity:.35 !important;}
        }
        `,
          }}
        />

        <div className="studio-topic">
          <div className="page">
            <div className="margin-rule" />

            {/* Header */}
            <div className="page-head">
              <div>
                <div className="eyebrow">
                  <span>Chủ đề bài học</span>
                  {topic.grade && <span>&middot; LỚP {topic.grade}</span>}
                </div>
                <h1>{topic.title}</h1>
                {topic.description && <p>{topic.description}</p>}
              </div>

              <div className="progress-ticket">
                TIẾN ĐỘ: {completedCount}/{topic.lessons.length} BÀI ({progressPercent}%)
              </div>
            </div>

            {/* Subheader bar: Mục lục & Nút quay lại */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-3 border-b-2 border-dashed border-[#D8CDAE] gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <h2
                  className="text-xl md:text-2xl font-bold text-[#1D2B4F]"
                  style={{ fontFamily: "'Fraunces', serif" }}
                >
                  Mục lục bài học
                </h2>
                <span
                  className="text-xs font-mono text-[#6B7A94] bg-[#FFFDF7] px-2.5 py-0.5 border border-[#E7DEC9]"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  {topic.lessons.length} bài học
                </span>
                {completedCount > 0 && (
                  <span
                    className="text-xs font-mono text-[#4C7A6B] bg-[#DCE9E3] px-2.5 py-0.5 border border-[#4C7A6B] font-bold"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {completedCount} đã xong
                  </span>
                )}
              </div>

              <div>
                <Link
                  href="/learn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFDF7] text-[#6B7A94] text-xs font-mono font-bold border border-[#6B7A94] hover:bg-[#6B7A94] hover:text-[#FFFDF7] transition-all"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  <ArrowLeft size={13} />
                  <span>QUAY LẠI CHỦ ĐỀ</span>
                </Link>
              </div>
            </div>

            {/* Lessons List Board (Phong cách bảng danh sách chuẩn giáo viên) */}
            {topic.lessons.length === 0 ? (
              <div className="p-16 text-center bg-[#FFFDF7] border-2 border-dashed border-[#1D2B4F] shadow-[6px_6px_0_#E7DEC9]">
                <BookOpen size={48} className="mx-auto mb-3 opacity-40 text-[#1D2B4F]" />
                <h3
                  className="text-xl font-bold font-serif text-[#1D2B4F] mb-1"
                  style={{ fontFamily: "'Fraunces', serif" }}
                >
                  Chưa có bài học nào trong chủ đề này
                </h3>
                <p className="text-xs text-[#6B7A94] mb-6">
                  Giáo viên đang hoàn thiện nội dung cho chủ đề này. Bạn vui lòng quay lại sau nhé!
                </p>
                <Link
                  href="/learn"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1D2B4F] text-white font-mono font-bold text-xs border-2 border-[#1D2B4F]"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  <ArrowLeft size={14} /> Quay lại danh sách chủ đề
                </Link>
              </div>
            ) : (
              <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] overflow-hidden">
                {topic.lessons.map((lesson, idx) => {
                  return (
                    <div
                      key={lesson.id}
                      className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-5 sm:px-7 py-4 border-b border-dashed border-[#E4D9BE] last:border-b-0 hover:bg-[#FDFBF4] transition-colors"
                    >
                      {/* Cột trái: Số thứ tự (Rank) + Tiêu đề + Meta chi tiết */}
                      <div className="flex items-center gap-4 sm:gap-6 flex-1 min-w-0">
                        <span
                          className="font-mono font-bold text-lg text-[#D8CDAE] w-8 shrink-0 select-none"
                          style={{ fontFamily: "'JetBrains Mono', monospace" }}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <Link
                              href={`/learn/${topicId}/${lesson.id}`}
                              className="text-base sm:text-lg font-bold text-[#1D2B4F] hover:text-[#C1432E] transition-colors"
                              style={{ fontFamily: "'Fraunces', serif" }}
                            >
                              {lesson.title}
                            </Link>

                            {lesson.isCompleted ? (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold border shrink-0 bg-[#DCE9E3] text-[#4C7A6B] border-[#4C7A6B]"
                                style={{ fontFamily: "'JetBrains Mono', monospace" }}
                              >
                                <CheckCircle2 size={11} />
                                ĐÃ HOÀN THÀNH
                              </span>
                            ) : (
                              <span
                                className="px-2 py-0.5 text-[10px] font-mono font-bold border shrink-0 bg-[#FBF6EC] text-[#6B7A94] border-[#D8CDAE]"
                                style={{ fontFamily: "'JetBrains Mono', monospace" }}
                              >
                                CHƯA HOÀN THÀNH
                              </span>
                            )}
                          </div>

                          <div
                            className="flex items-center gap-3 text-xs font-mono text-[#6B7A94] mt-1 flex-wrap"
                            style={{ fontFamily: "'JetBrains Mono', monospace" }}
                          >
                            <span>{lesson._count.contents} khối nội dung</span>
                            <span>&middot;</span>
                            <span>{lesson._count.vocabularies} từ vựng</span>
                            <span>&middot;</span>
                            <span>{lesson._count.examQuestions} câu hỏi</span>
                            {lesson.duration ? (
                              <>
                                <span>&middot;</span>
                                <span>{lesson.duration} phút</span>
                              </>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {/* Cột phải: Kỹ năng + Nút Xem & Vào học */}
                      <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-dashed border-[#E4D9BE]">
                        <span
                          className="font-mono text-xs uppercase tracking-wider font-semibold text-[#6B7A94]"
                          style={{ fontFamily: "'JetBrains Mono', monospace" }}
                        >
                          {lesson.skill}
                        </span>

                        <div className="flex items-center gap-2">
                          <Link
                            href={`/learn/${topicId}/${lesson.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFDF7] text-[#1D2B4F] text-xs font-mono font-bold border border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#E7DEC9] transition-all"
                            style={{ fontFamily: "'JetBrains Mono', monospace" }}
                            title="Xem trước nội dung bài học"
                          >
                            <Eye size={13} className="text-[#C1432E]" />
                            <span>XEM</span>
                          </Link>

                          <Link
                            href={`/learn/${topicId}/${lesson.id}`}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-mono font-bold border transition-all ${lesson.isCompleted
                                ? 'bg-[#4C7A6B] text-white border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#3b6054]'
                                : 'bg-[#1D2B4F] text-white border-[#1D2B4F] shadow-[2px_2px_0_#C1432E] hover:bg-[#2A3C6B] hover:translate-x-0.5 hover:translate-y-0.5'
                              }`}
                            style={{ fontFamily: "'JetBrains Mono', monospace" }}
                            title={lesson.isCompleted ? 'Học lại bài này' : 'Bắt đầu học bài này'}
                          >
                            {lesson.isCompleted ? (
                              <>
                                <RotateCcw size={12} />
                                <span>HỌC LẠI</span>
                              </>
                            ) : (
                              <>
                                <span>VÀO HỌC</span>
                                <ArrowRight size={12} />
                              </>
                            )}
                          </Link>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </>
    )
  }
