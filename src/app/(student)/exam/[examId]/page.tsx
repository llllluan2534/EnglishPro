'use client'

import { useState, useEffect, use, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Loader2, ArrowLeft, Send, AlertCircle, Save } from 'lucide-react'
import { toast } from 'sonner'

import ExamTimer from '@/components/exam/ExamTimer'
import ExamProgress from '@/components/exam/ExamProgress'
import ExamQuestion, { QuestionData } from '@/components/exam/ExamQuestion'
import { useExamStore } from '@/store/examStore'

interface Props {
  params: Promise<{ examId: string }>
}

export default function ExamTakingPage({ params }: Props) {
  const router = useRouter()
  const resolvedParams = use(params)
  const examId = resolvedParams.examId

  const {
    drafts,
    initExamSession,
    setAnswer,
    toggleFlag,
    setCurrentIndex: setStoreCurrentIndex,
    clearExamDraft,
  } = useExamStore()

  const draft = drafts[examId]
  const answers = draft?.answers ?? {}
  const currentIndex = draft?.currentIndex ?? 0
  const flaggedIds = new Set<string>(draft?.flaggedIds ?? [])
  const startedAt = draft?.startedAt ?? null

  const [exam, setExam] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [flatQuestions, setFlatQuestions] = useState<QuestionData[]>([])

  useEffect(() => {
    async function fetchExam() {
      try {
        const res = await fetch(`/api/exams/${examId}`)
        const data = await res.json()
        if (!res.ok || data.error) {
          setError(data.error || 'Không thể tải đề thi.')
          return
        }

        setExam(data.exam)

        const flattened: QuestionData[] = []
        data.exam.sections.forEach((sec: any) => {
          sec.questions.forEach((q: any) => {
            flattened.push({
              ...q,
              sectionTitle: sec.title,
              sectionInstruction: sec.instruction,
            })
          })
        })

        setFlatQuestions(flattened)

        // Khởi tạo hoặc khôi phục bản nháp từ localStorage (refresh không mất bài!)
        initExamSession(examId)
      } catch (err) {
        console.error(err)
        setError('Lỗi kết nối khi tải đề thi.')
      } finally {
        setLoading(false)
      }
    }

    fetchExam()
  }, [examId, initExamSession])

  const handleSelectAnswer = (questionId: string, answer: any) => {
    setAnswer(examId, questionId, answer)
  }

  const handleToggleFlag = (questionId: string) => {
    toggleFlag(examId, questionId)
  }

  const handleSetIndex = (idx: number) => {
    setStoreCurrentIndex(examId, idx)
  }

  const handleSubmit = useCallback(
    async (isAutoSubmit = false) => {
      if (isSubmitting) return
      setIsSubmitting(true)

      const actualTimeSpent = startedAt
        ? Math.max(1, Math.round((Date.now() - startedAt) / 1000))
        : 1

      try {
        const res = await fetch(`/api/exams/${examId}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            answers,
            timeSpent: actualTimeSpent,
            isAutoSubmit,
          }),
        })

        const data = await res.json()

        if (res.ok && data.attemptId) {
          clearExamDraft(examId)
          toast.success('Nộp bài thành công!')
          router.push(`/exam/${examId}/result?attemptId=${data.attemptId}`)
        } else {
          toast.error(data.error || 'Nộp bài thất bại.')
          setIsSubmitting(false)
          setShowSubmitModal(false)
        }
      } catch (err) {
        console.error(err)
        toast.error('Có lỗi xảy ra khi nộp bài.')
        setIsSubmitting(false)
        setShowSubmitModal(false)
      }
    },
    [examId, answers, startedAt, isSubmitting, clearExamDraft, router]
  )

  const handleTimeUp = useCallback(() => {
    toast.warning('Đã hết thời gian làm bài! Đang tự động nộp bài...')
    handleSubmit(true)
  }, [handleSubmit])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-[#C1432E]" />
        <p className="font-mono text-sm text-[#6B7A94]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
          Đang nạp đề thi...
        </p>
      </div>
    )
  }

  if (error || !exam || flatQuestions.length === 0) {
    return (
      <div className="max-w-xl mx-auto my-20 p-8 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[6px_6px_0_#1D2B4F] text-center">
        <AlertCircle size={44} className="text-[#C1432E] mx-auto mb-4" />
        <h2 className="text-xl font-bold font-serif text-[#1D2B4F] mb-2" style={{ fontFamily: "'Fraunces', serif" }}>
          Không thể mở đề thi
        </h2>
        <p className="text-sm text-[#6B7A94] mb-6">{error || 'Đề thi này chưa có câu hỏi nào.'}</p>
        <Link
          href="/exam"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#1D2B4F] text-white font-mono font-bold text-xs"
        >
          <ArrowLeft size={16} /> Quay lại danh sách đề thi
        </Link>
      </div>
    )
  }

  const safeIndex = Math.min(currentIndex, flatQuestions.length - 1)
  const currentQuestion = flatQuestions[safeIndex]
  const answeredCount = Object.keys(answers).filter((k) => {
    const val = answers[k]
    if (val === undefined || val === null || val === '') return false
    if (Array.isArray(val) && val.length === 0) return false
    return true
  }).length
  const unansweredCount = flatQuestions.length - answeredCount

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        :root{
          --paper:#FBF6EC; --paper-line:#E7DEC9; --ink:#1D2B4F; --ink-soft:#6B7A94;
          --red:#C1432E; --gold:#E3A73B; --green:#4C7A6B; --card:#FFFDF7;
        }
        .studio-exam-take {
          background:var(--paper);
          background-image:linear-gradient(var(--paper-line) 1px, transparent 1px);
          background-size:100% 34px;
          font-family:'Inter',sans-serif;
          color:var(--ink);
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }
        .studio-exam-take * { box-sizing:border-box; }
        .studio-exam-take .page {
          max-width:1180px;
          width: 100%;
          margin:0 auto;
          padding:20px 32px 60px 96px;
          position:relative;
          flex: 1;
          min-height: 100vh;
        }
        .studio-exam-take .margin-rule {
          position:absolute; left:56px; top:0; bottom:0; width:2px; background:var(--red); opacity:.55; pointer-events: none;
        }
        .studio-exam-take .margin-rule::before {
          content:''; position:absolute; left:-5px; top:0; width:12px; height:12px; border-radius:50%; background:var(--red);
        }
        html[data-sidebar-collapsed="true"] .studio-exam-take .page {
          margin-left: 0 !important;
          margin-right: auto !important;
          max-width: 1440px !important;
          padding-left: 72px !important;
        }
        html[data-sidebar-collapsed="true"] .studio-exam-take .margin-rule {
          left: 36px !important;
        }
        @media (max-width:860px){
          .studio-exam-take .page {padding-left:56px; padding-right:20px;}
          .studio-exam-take .margin-rule {left:24px;}
        }
        @media (max-width:640px){
          .studio-exam-take .page {padding:16px 14px 48px 30px !important;}
          .studio-exam-take .margin-rule {left:14px !important; opacity:.35 !important;}
        }
        `,
        }}
      />

      <div className="studio-exam-take">
        <div className="page">
          <div className="margin-rule" />

          {/* Compact Header Bar inside Studio Page */}
          <header className="sticky top-0 z-20 bg-[#FFFDF7] border-2 border-[#1D2B4F] px-4 py-2.5 mb-3 shadow-[3px_3px_0_#E7DEC9] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/exam"
                className="w-8 h-8 border-2 border-[#1D2B4F] bg-[#FBF6EC] flex items-center justify-center text-[#1D2B4F] hover:bg-[#E7DEC9] transition-colors shrink-0 shadow-[2px_2px_0_#1D2B4F]"
                title="Thoát ra danh sách"
              >
                <ArrowLeft size={15} />
              </Link>
              <div className="overflow-hidden">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold tracking-widest text-[#C1432E] uppercase">
                    Phòng thi trực tuyến
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono text-[#4C7A6B] bg-[#DCE9E3] px-1.5 py-0.5 border border-[#4C7A6B]">
                    <Save size={10} /> Tự động lưu nháp
                  </span>
                </div>
                <h1
                  className="text-sm md:text-base font-bold text-[#1D2B4F] truncate max-w-xs md:max-w-md"
                  style={{ fontFamily: "'Fraunces', serif" }}
                >
                  {exam.title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5 md:gap-4">
              <ExamTimer
                durationMinutes={exam.duration}
                startedAt={startedAt}
                onTimeUp={handleTimeUp}
                isPaused={isSubmitting}
              />

              <button
                onClick={() => setShowSubmitModal(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#C1432E] text-white font-mono font-bold text-xs border-2 border-[#1D2B4F] hover:bg-[#A53826] transition-all shadow-[2px_2px_0_#1D2B4F] active:shadow-none cursor-pointer"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                <Send size={14} />
                <span>Nộp bài</span>
              </button>
            </div>
          </header>

          {/* Main Workspace Layout */}
          <div className="space-y-3">
            {/* Top Horizontal Question Palette */}
            <div>
              <ExamProgress
                questions={flatQuestions.map((q) => ({
                  id: q.id,
                  questionId: q.questionId,
                  globalIndex: q.globalIndex,
                }))}
                currentIndex={safeIndex}
                answers={answers}
                flaggedIds={flaggedIds}
                onSelectQuestion={(idx) => handleSetIndex(idx)}
              />
            </div>

            {/* Bottom: Current Question Form */}
            <div>
              <ExamQuestion
                question={currentQuestion}
                totalQuestions={flatQuestions.length}
                selectedAnswer={answers[currentQuestion.questionId]}
                isFlagged={flaggedIds.has(currentQuestion.questionId)}
                onSelectAnswer={handleSelectAnswer}
                onToggleFlag={handleToggleFlag}
                onPrev={() => handleSetIndex(Math.max(0, safeIndex - 1))}
                onNext={() => handleSetIndex(Math.min(flatQuestions.length - 1, safeIndex + 1))}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal before Submit */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-[#1D2B4F]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-8 max-w-md w-full shadow-[8px_8px_0_#1D2B4F] animate-in zoom-in-95 duration-200">
            <h3
              className="text-2xl font-bold font-serif text-[#1D2B4F] mb-3"
              style={{ fontFamily: "'Fraunces', serif" }}
            >
              Xác nhận nộp bài?
            </h3>

            <div className="space-y-3 font-mono text-xs text-[#1D2B4F] mb-6" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
              <div className="flex justify-between p-2.5 bg-[#FBF6EC] border border-[#E7DEC9]">
                <span>Tổng số câu hỏi:</span>
                <b>{flatQuestions.length} câu</b>
              </div>
              <div className="flex justify-between p-2.5 bg-[#FBF6EC] border border-[#E7DEC9]">
                <span>Số câu đã làm:</span>
                <b className="text-[#4C7A6B]">{answeredCount} câu</b>
              </div>
              {unansweredCount > 0 && (
                <div className="flex justify-between p-2.5 bg-[#F3DAD3] border border-[#C1432E] text-[#C1432E]">
                  <span>Số câu CHƯA LÀM:</span>
                  <b>{unansweredCount} câu</b>
                </div>
              )}
            </div>

            <p className="text-xs text-[#6B7A94] mb-6 leading-relaxed">
              Sau khi nộp, bạn sẽ không thể thay đổi đáp án. Hệ thống sẽ chấm điểm và hiển thị kết quả ngay lập tức.
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                disabled={isSubmitting}
                onClick={() => setShowSubmitModal(false)}
                className="px-5 py-2.5 border-2 border-[#1D2B4F] bg-[#FFFDF7] text-[#1D2B4F] font-mono text-xs font-bold hover:bg-[#E7DEC9] transition-colors cursor-pointer"
              >
                Tiếp tục làm bài
              </button>

              <button
                disabled={isSubmitting}
                onClick={() => handleSubmit(false)}
                className="flex items-center gap-2 px-6 py-2.5 bg-[#C1432E] text-white font-mono text-xs font-bold border-2 border-[#1D2B4F] hover:bg-[#A53826] transition-all disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Đang chấm điểm...</span>
                  </>
                ) : (
                  <span>Nộp bài ngay</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
