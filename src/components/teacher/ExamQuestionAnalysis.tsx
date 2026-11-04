'use client'

import React, { useState } from 'react'
import { AlertTriangle, ChevronDown, ChevronUp, CheckCircle, HelpCircle, Lightbulb } from 'lucide-react'

export interface QuestionMistakeItem {
  questionId: string
  order: number
  sectionTitle: string
  skill: string
  difficulty: string
  questionText: string
  passage?: string
  explanation?: string | null
  options: {
    id: string
    text: string
    isCorrect: boolean
    matchKey?: string | null
  }[]
  totalAnswers: number
  wrongCount: number
  wrongRate: number // e.g. 75 (%)
}

interface QuestionAnalysisProps {
  questions: QuestionMistakeItem[]
  totalSubmissions: number
}

export default function ExamQuestionAnalysis({
  questions,
  totalSubmissions,
}: QuestionAnalysisProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [filterThreshold, setFilterThreshold] = useState<'all' | 'high' | 'medium'>('all')

  const toggleExpand = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id))
  }

  // Filter based on wrongRate
  const filteredQuestions = questions.filter(q => {
    if (filterThreshold === 'high') return q.wrongRate >= 50
    if (filterThreshold === 'medium') return q.wrongRate >= 25
    return true
  })

  if (totalSubmissions === 0 || questions.length === 0) {
    return null
  }

  return (
    <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[6px_6px_0_#1D2B4F] mb-10">
      {/* Header */}
      <div className="p-6 border-b-2 border-dashed border-[#E7DEC9] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1 bg-[#F3DAD3] text-[#C1432E] border border-[#C1432E]">
              <AlertTriangle size={16} />
            </span>
            <h2 className="text-xl font-bold font-serif text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
              Phân tích câu hỏi hay làm sai (Item Difficulty Analysis)
            </h2>
          </div>
          <p className="text-xs text-[#6B7A94]">
            Tỷ lệ trả lời sai trên tổng số lượt làm bài. Giúp giáo viên nắm bắt các "bẫy" đề thi và kiến thức học sinh còn yếu để chữa đề kịp thời.
          </p>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterThreshold('all')}
            className={`px-2.5 py-1 text-xs font-mono font-bold border ${
              filterThreshold === 'all'
                ? 'bg-[#1D2B4F] text-white border-[#1D2B4F]'
                : 'bg-[#FBF6EC] text-[#1D2B4F] border-[#E7DEC9] hover:bg-[#E7DEC9]'
            }`}
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            TẤT CẢ ({questions.length})
          </button>
          <button
            onClick={() => setFilterThreshold('high')}
            className={`px-2.5 py-1 text-xs font-mono font-bold border ${
              filterThreshold === 'high'
                ? 'bg-[#C1432E] text-white border-[#C1432E]'
                : 'bg-[#FBF6EC] text-[#C1432E] border-[#E7DEC9] hover:bg-[#F3DAD3]'
            }`}
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            RẤT KHÓ (≥ 50% SAI)
          </button>
        </div>
      </div>

      {/* List */}
      <div className="divide-y divide-[#E7DEC9]">
        {filteredQuestions.length === 0 ? (
          <div className="p-10 text-center text-[#6B7A94] text-sm">
            Không có câu hỏi nào đạt ngưỡng tỷ lệ sai này. Học sinh làm rất tốt!
          </div>
        ) : (
          filteredQuestions.map((q) => {
            const isExpanded = expandedId === q.questionId
            const severityColor =
              q.wrongRate >= 60
                ? '#C1432E' // Red
                : q.wrongRate >= 35
                ? '#E3A73B' // Amber
                : '#4C7A6B' // Green

            return (
              <div key={q.questionId} className="transition-colors hover:bg-[#FBF6EC]/40">
                {/* Summary row */}
                <div
                  onClick={() => toggleExpand(q.questionId)}
                  className="p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer select-none"
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <span
                      className="w-8 h-8 shrink-0 flex items-center justify-center font-mono font-bold text-xs bg-[#1D2B4F] text-white border border-[#1D2B4F]"
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      {q.order}
                    </span>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 bg-[#FBF6EC] text-[#1D2B4F] border border-[#E7DEC9]">
                          {q.sectionTitle}
                        </span>
                        <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 bg-[#E7DEC9] text-[#1D2B4F]">
                          {q.skill}
                        </span>
                        <span className="text-[11px] font-mono px-1.5 py-0.5 text-[#6B7A94]">
                          {q.difficulty}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-[#1D2B4F] line-clamp-2">
                        {q.questionText || '(Nội dung câu hỏi dạng đọc hiểu / trắc nghiệm)'}
                      </p>
                    </div>
                  </div>

                  {/* Progress & metrics */}
                  <div className="flex items-center gap-4 shrink-0 justify-between md:justify-end">
                    <div className="w-36 md:w-44 text-right">
                      <div className="flex justify-between items-center text-xs font-mono font-bold mb-1">
                        <span className="text-[#6B7A94]">Tỷ lệ sai:</span>
                        <span style={{ color: severityColor }}>
                          {q.wrongRate}% ({q.wrongCount}/{q.totalAnswers})
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#E7DEC9] overflow-hidden">
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${q.wrongRate}%`,
                            backgroundColor: severityColor,
                          }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      className="p-1 text-[#6B7A94] hover:text-[#1D2B4F] transition-colors"
                      aria-label="Xem chi tiết câu hỏi"
                    >
                      {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </button>
                  </div>
                </div>

                {/* Expanded details */}
                {isExpanded && (
                  <div className="p-5 md:p-6 bg-[#FBF6EC] border-t border-[#E7DEC9] space-y-4 text-sm">
                    {/* Reading passage if present */}
                    {q.passage && (
                      <div className="p-4 bg-[#FFFDF7] border border-[#E7DEC9] rounded-none">
                        <div className="text-xs font-mono font-bold text-[#6B7A94] uppercase tracking-wider mb-2">
                          Đoạn văn đọc hiểu đính kèm:
                        </div>
                        <div className="text-xs text-[#1D2B4F] whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto pr-2">
                          {q.passage}
                        </div>
                      </div>
                    )}

                    {/* Full question text */}
                    <div>
                      <div className="text-xs font-mono font-bold text-[#6B7A94] uppercase tracking-wider mb-1">
                        Câu hỏi đầy đủ:
                      </div>
                      <p className="text-sm font-semibold text-[#1D2B4F]">
                        {q.questionText}
                      </p>
                    </div>

                    {/* Options list */}
                    {q.options && q.options.length > 0 && (
                      <div>
                        <div className="text-xs font-mono font-bold text-[#6B7A94] uppercase tracking-wider mb-2">
                          Các lựa chọn & Đáp án đúng:
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {q.options.map((opt, oIdx) => {
                            const optionChar = String.fromCharCode(65 + oIdx)
                            return (
                              <div
                                key={opt.id}
                                className={`p-2.5 flex items-start gap-2 border text-xs ${
                                  opt.isCorrect
                                    ? 'bg-[#DCE9E3] border-[#4C7A6B] text-[#1D2B4F] font-semibold'
                                    : 'bg-[#FFFDF7] border-[#E7DEC9] text-[#6B7A94]'
                                }`}
                              >
                                <span
                                  className={`w-5 h-5 flex items-center justify-center font-mono font-bold shrink-0 text-[11px] ${
                                    opt.isCorrect
                                      ? 'bg-[#4C7A6B] text-white'
                                      : 'bg-[#E7DEC9] text-[#1D2B4F]'
                                  }`}
                                >
                                  {optionChar}
                                </span>
                                <span className="flex-1">{opt.text}</span>
                                {opt.isCorrect && (
                                  <span className="text-[10px] font-mono text-[#4C7A6B] font-bold shrink-0 inline-flex items-center gap-0.5">
                                    <CheckCircle size={12} /> ĐÚNG
                                  </span>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    {/* Explanation */}
                    {q.explanation && (
                      <div className="p-3.5 bg-[#FFFDF7] border-l-4 border-[#E3A73B] text-xs space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-[#1D2B4F] font-mono">
                          <Lightbulb size={14} className="text-[#E3A73B]" />
                          GIẢI THÍCH CHI TIẾT:
                        </div>
                        <div className="text-[#1D2B4F] leading-relaxed">
                          {q.explanation}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
