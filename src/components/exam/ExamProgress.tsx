'use client'

import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface QuestionSummary {
  id: string
  questionId: string
  globalIndex: number
}

interface ExamProgressProps {
  questions: QuestionSummary[]
  currentIndex: number
  answers: Record<string, any>
  flaggedIds: Set<string>
  onSelectQuestion: (index: number) => void
}

export default function ExamProgress({
  questions,
  currentIndex,
  answers,
  flaggedIds,
  onSelectQuestion,
}: ExamProgressProps) {
  const PAGE_SIZE = 10
  const [filter, setFilter] = useState<'ALL' | 'UNANSWERED' | 'FLAGGED'>('ALL')
  const [page, setPage] = useState(0)

  const total = questions.length
  const answeredCount = questions.filter(q => answers[q.questionId] !== undefined && answers[q.questionId] !== null && answers[q.questionId] !== '').length
  const unansweredCount = total - answeredCount
  const flaggedCount = flaggedIds.size

  const filteredQuestions = questions.filter(q => {
    const isAnswered = answers[q.questionId] !== undefined && answers[q.questionId] !== null && answers[q.questionId] !== ''
    if (filter === 'UNANSWERED') return !isAnswered
    if (filter === 'FLAGGED') return flaggedIds.has(q.questionId)
    return true
  })

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const visibleQuestions = filteredQuestions.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  // Tự động chuyển sang dãy 10 câu chứa câu hiện tại khi chuyển câu ở form
  useEffect(() => {
    const currentPosInFiltered = filteredQuestions.findIndex(q => q.globalIndex - 1 === currentIndex)
    if (currentPosInFiltered !== -1) {
      const targetPage = Math.floor(currentPosInFiltered / PAGE_SIZE)
      setPage(targetPage)
    }
  }, [currentIndex, filter])

  const handleFilterChange = (nextFilter: 'ALL' | 'UNANSWERED' | 'FLAGGED') => {
    setFilter(nextFilter)
    setPage(0)
  }

  return (
    <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] px-3.5 py-2.5 shadow-[3px_3px_0_#E7DEC9]">
      {/* Compact Top Row: Title, Progress, Filter Tabs & Page Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-[#E7DEC9]">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="font-serif font-bold text-[#1D2B4F] text-sm" style={{ fontFamily: "'Fraunces', serif" }}>
            Bảng câu hỏi
          </h3>
          <span className="font-mono text-[11px] font-bold text-[#6B7A94] bg-[#FBF6EC] border border-[#E7DEC9] px-1.5 py-0.5" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            {answeredCount}/{total}
          </span>

          <div className="hidden md:flex items-center gap-3 text-[10px] font-mono text-[#6B7A94]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 bg-[#1D2B4F] inline-block" /> Đã làm
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 bg-[#FFFDF7] border border-[#1D2B4F] inline-block" /> Chưa làm
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 border-2 border-[#C1432E] inline-block" /> Đang chọn
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#C1432E] inline-block" /> Đánh dấu
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
          <button
            type="button"
            onClick={() => handleFilterChange('ALL')}
            className={`px-2 py-0.5 transition-colors cursor-pointer ${
              filter === 'ALL'
                ? 'bg-[#1D2B4F] text-white'
                : 'text-[#6B7A94] hover:text-[#1D2B4F] hover:bg-[#FBF6EC]'
            }`}
          >
            Tất cả
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange('UNANSWERED')}
            className={`px-2 py-0.5 transition-colors cursor-pointer ${
              filter === 'UNANSWERED'
                ? 'bg-[#1D2B4F] text-white'
                : 'text-[#6B7A94] hover:text-[#1D2B4F] hover:bg-[#FBF6EC]'
            }`}
          >
            Chưa làm ({unansweredCount})
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange('FLAGGED')}
            className={`px-2 py-0.5 transition-colors cursor-pointer ${
              filter === 'FLAGGED'
                ? 'bg-[#1D2B4F] text-white'
                : 'text-[#6B7A94] hover:text-[#1D2B4F] hover:bg-[#FBF6EC]'
            }`}
          >
            Đánh dấu ({flaggedCount})
          </button>
          {totalPages > 1 && (
            <span className="ml-1 pl-2 border-l border-[#E7DEC9] text-[#1D2B4F]">
              {safePage + 1}/{totalPages}
            </span>
          )}
        </div>
      </div>

      {/* Single Horizontal Row: 10 Questions per Page with < > controls */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setPage(p => Math.max(0, p - 1))}
          disabled={safePage === 0}
          title="10 câu trước"
          className="h-8 w-8 shrink-0 flex items-center justify-center border-2 border-[#1D2B4F] bg-[#FBF6EC] text-[#1D2B4F] hover:bg-[#1D2B4F] hover:text-white transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft size={15} />
        </button>

        <div
          className="flex-1 grid gap-1.5"
          style={{ gridTemplateColumns: 'repeat(10, minmax(0, 1fr))' }}
        >
          {visibleQuestions.length === 0 ? (
            <div className="col-span-full text-center py-1 text-xs font-mono text-[#6B7A94]">
              Không có câu hỏi nào trong mục này.
            </div>
          ) : (
            visibleQuestions.map((q) => {
              const index = q.globalIndex - 1
              const isAnswered = answers[q.questionId] !== undefined && answers[q.questionId] !== null && answers[q.questionId] !== ''
              const isCurrent = currentIndex === index
              const isFlagged = flaggedIds.has(q.questionId)

              return (
                <button
                  key={q.questionId}
                  type="button"
                  onClick={() => onSelectQuestion(index)}
                  className={`relative h-8 w-full flex items-center justify-center font-mono font-bold text-xs border-2 transition-all cursor-pointer ${
                    isCurrent
                      ? 'border-[#C1432E] ring-2 ring-[#C1432E]/30 z-10'
                      : 'border-[#1D2B4F]'
                  } ${
                    isAnswered
                      ? 'bg-[#1D2B4F] text-white hover:bg-[#2A3C6D]'
                      : 'bg-[#FFFDF7] text-[#1D2B4F] hover:bg-[#FBF6EC]'
                  }`}
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  {q.globalIndex}
                  {isFlagged && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#C1432E] rounded-full border border-white flex items-center justify-center">
                      <span className="w-1 h-1 bg-white rounded-full" />
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>

        <button
          type="button"
          onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
          disabled={safePage >= totalPages - 1}
          title="10 câu tiếp theo"
          className="h-8 w-8 shrink-0 flex items-center justify-center border-2 border-[#1D2B4F] bg-[#FBF6EC] text-[#1D2B4F] hover:bg-[#1D2B4F] hover:text-white transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  )
}
