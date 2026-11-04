'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { 
  ArrowLeft, Clock, Award, BookOpen, BarChart2, Eye, 
  Trash2, CheckCircle2, AlertCircle, FileText, Check, HelpCircle 
} from 'lucide-react'

interface Option {
  id: string
  text: string
  isCorrect: boolean
  order: number
}

interface Question {
  id: string
  points: number
  order: number
  skill: string
  difficulty: string
  content: {
    text?: string
    passage?: string
  }
  explanation?: string | null
  options: Option[]
}

interface ExamDetailClientProps {
  exam: {
    id: string
    title: string
    description?: string | null
    grade: number
    type: string
    duration: number
    totalPoints: number
    passingScore: number
    status: string
    createdAt: string
    isPublic?: boolean
    startAt?: string | null
    endAt?: string | null
    maxAttempts?: number | null
    showResult?: boolean
    assignedTo?: Array<{ grade?: number | null; userId?: string | null }>
    author?: {
      name?: string | null
      email?: string | null
    } | null
    sections: {
      id: string
      title: string
      order: number
      questions: {
        id: string
        order: number
        points: number
        question: Question
      }[]
    }[]
  }
  isAuthorOrAdmin: boolean
}

const examTypeLabels: Record<string, string> = {
  MINI_TEST: 'Kiểm tra 15 phút',
  GRAMMAR_QUIZ: 'Kiểm tra ngữ pháp',
  SKILL_PRACTICE: 'Luyện kỹ năng',
  MID_TERM: 'Thi giữa kỳ',
  FINAL_EXAM: 'Thi cuối kỳ',
  NATIONAL_MOCK: 'Thi thử THPT Quốc gia',
}

const letters = ['A', 'B', 'C', 'D', 'E', 'F']

// Helper render text có format HTML/Markdown: <u>, **, *
function renderFormattedText(raw: string) {
  if (!raw) return null
  const html = raw
    .replace(/\*\*<u>(.*?)<\/u>\*\*/g, '<u><strong>$1</strong></u>')
    .replace(/<u>\*\*(.*?)\*\*<\/u>/g, '<u><strong>$1</strong></u>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+?)\*/g, '<em>$1</em>')
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, '<br/>')

  return (
    <span
      className="[&_u]:underline [&_u]:decoration-2 [&_u]:underline-offset-4 [&_u]:font-bold [&_u]:text-[#1D2B4F] [&_strong]:font-bold [&_em]:italic"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export default function ExamDetailClient({ exam, isAuthorOrAdmin }: ExamDetailClientProps) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const allQuestions: Question[] = []
  exam.sections.forEach(s => {
    s.questions.forEach(qRel => {
      allQuestions.push(qRel.question)
    })
  })

  // Gom câu hỏi theo bài đọc (nếu có)
  const groups: (
    | { type: 'READING_BLOCK'; passage: string; items: { q: Question; index: number }[] }
    | { type: 'SINGLE'; q: Question; index: number }
  )[] = []

  let currentBlock: { passage: string; items: { q: Question; index: number }[] } | null = null

  allQuestions.forEach((q, idx) => {
    const passage = q.content?.passage?.trim()
    if (passage) {
      if (currentBlock && currentBlock.passage === passage) {
        currentBlock.items.push({ q, index: idx })
      } else {
        if (currentBlock) {
          groups.push({
            type: 'READING_BLOCK',
            passage: currentBlock.passage,
            items: currentBlock.items,
          })
        }
        currentBlock = { passage, items: [{ q, index: idx }] }
      }
    } else {
      if (currentBlock) {
        groups.push({
          type: 'READING_BLOCK',
          passage: currentBlock.passage,
          items: currentBlock.items,
        })
        currentBlock = null
      }
      groups.push({ type: 'SINGLE', q, index: idx })
    }
  })

  if (currentBlock) {
    const finalBlock: { passage: string; items: { q: Question; index: number }[] } = currentBlock
    groups.push({
      type: 'READING_BLOCK',
      passage: finalBlock.passage,
      items: finalBlock.items,
    })
  }

  const handleDeleteExam = async () => {
    setIsDeleting(true)
    setErrorMsg(null)
    try {
      const res = await fetch(`/api/teacher/exams/${exam.id}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Xóa đề thi thất bại')
      }
      router.push('/teacher/exams')
      router.refresh()
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi khi xóa đề thi')
      setIsDeleting(false)
      setShowDeleteConfirm(false)
    }
  }


  return (
    <div className="studio-teacher-exam min-h-screen bg-[#FBF6EC] text-[#1D2B4F] pb-24 font-sans">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8">
        
        {/* Navigation / Back link */}
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/teacher/exams"
            className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#6B7A94] hover:text-[#1D2B4F] transition-colors"
          >
            <ArrowLeft size={16} /> Quay lại danh sách đề thi
          </Link>

          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 text-xs font-mono font-bold border ${
                exam.status === 'PUBLISHED'
                  ? 'bg-[#DCE9E3] text-[#4C7A6B] border-[#4C7A6B]'
                  : 'bg-[#FBF6EC] text-[#6B7A94] border-[#E7DEC9]'
              }`}
            >
              {exam.status === 'PUBLISHED' ? 'ĐÃ XUẤT BẢN' : 'BẢN NHÁP'}
            </span>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 bg-[#FBEBE8] border-2 border-[#C1432E] text-[#C1432E] text-xs font-mono flex items-center gap-2">
            <AlertCircle size={16} />
            {errorMsg}
          </div>
        )}

        {/* Exam Title & Stats Banner */}
        <div className="p-6 md:p-8 bg-[#FFFDF7] border-3 border-[#1D2B4F] shadow-[8px_8px_0_#1D2B4F] mb-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b-2 border-[#E7DEC9] pb-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 text-xs font-mono font-bold bg-[#1D2B4F] text-white">
                  Lớp {exam.grade}
                </span>
                <span className="px-2.5 py-0.5 text-xs font-mono font-bold bg-[#FBF6EC] text-[#C1432E] border border-[#E7DEC9]">
                  {examTypeLabels[exam.type] || exam.type}
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-serif font-bold text-[#1D2B4F] leading-tight">
                {exam.title}
              </h1>
              {exam.description && (
                <p className="text-xs md:text-sm text-[#6B7A94] leading-relaxed max-w-3xl">
                  {exam.description}
                </p>
              )}
            </div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2.5 flex-wrap shrink-0">
              <Link
                href={`/teacher/exams/${exam.id}/results`}
                className="px-4 py-2 bg-[#1D2B4F] text-white text-xs font-mono font-bold border-2 border-[#1D2B4F] shadow-[3px_3px_0_#C1432E] hover:bg-[#2A3C6B] flex items-center gap-1.5 transition-all"
              >
                <BarChart2 size={14} /> Phổ điểm
              </Link>
              <Link
                href={`/exam/${exam.id}`}
                target="_blank"
                className="px-4 py-2 bg-[#FFFDF7] text-[#1D2B4F] text-xs font-mono font-bold border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] hover:bg-[#E7DEC9] flex items-center gap-1.5 transition-all"
              >
                <Eye size={14} /> Làm thử
              </Link>

              {isAuthorOrAdmin && (
                <Link
                  href={`/teacher/exams/${exam.id}/edit`}
                  className="px-4 py-2 bg-[#FFFDF7] text-[#4C7A6B] text-xs font-mono font-bold border-2 border-[#4C7A6B] shadow-[3px_3px_0_#4C7A6B] hover:bg-[#DCE9E3] flex items-center gap-1.5 transition-all"
                  title="Chỉnh sửa nội dung đề thi"
                >
                  <BookOpen size={14} className="rotate-45" /> Sửa đề
                </Link>
              )}

              {isAuthorOrAdmin && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="px-3.5 py-2 bg-[#C1432E] text-white text-xs font-mono font-bold border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] hover:bg-[#A83825] flex items-center gap-1.5 transition-all"
                  title="Xóa đề thi này"
                >
                  <Trash2 size={14} /> Xóa đề
                </button>
              )}
            </div>
          </div>

          {/* Exam Specs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3 bg-[#FBF6EC] border border-[#E7DEC9]">
              <div className="text-[11px] font-mono text-[#6B7A94] flex items-center gap-1">
                <Clock size={12} /> Thời gian
              </div>
              <div className="text-base font-mono font-bold text-[#1D2B4F] mt-0.5">
                {exam.duration} phút
              </div>
            </div>
            <div className="p-3 bg-[#FBF6EC] border border-[#E7DEC9]">
              <div className="text-[11px] font-mono text-[#6B7A94] flex items-center gap-1">
                <BookOpen size={12} /> Số câu hỏi
              </div>
              <div className="text-base font-mono font-bold text-[#1D2B4F] mt-0.5">
                {allQuestions.length} câu
              </div>
            </div>
            <div className="p-3 bg-[#FBF6EC] border border-[#E7DEC9]">
              <div className="text-[11px] font-mono text-[#6B7A94] flex items-center gap-1">
                <Award size={12} /> Thang điểm
              </div>
              <div className="text-base font-mono font-bold text-[#1D2B4F] mt-0.5">
                {exam.totalPoints} điểm
              </div>
            </div>
            <div className="p-3 bg-[#FBF6EC] border border-[#E7DEC9]">
              <div className="text-[11px] font-mono text-[#6B7A94] flex items-center gap-1">
                <CheckCircle2 size={12} /> Điểm đạt
              </div>
              <div className="text-base font-mono font-bold text-[#4C7A6B] mt-0.5">
                {exam.passingScore}đ
              </div>
            </div>
          </div>

          {/* Phase 3: Cài đặt giờ thi & Giới hạn làm bài banner */}
          <div className="pt-4 border-t border-[#E7DEC9] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-2.5 bg-[#FAF6EE] border border-[#E7DEC9]">
              <span className="text-[#6B7A94] block text-[10px] uppercase font-bold">Mở đề (startAt)</span>
              <span className="font-bold text-[#1D2B4F]">
                {exam.startAt ? new Date(exam.startAt).toLocaleString('vi-VN') : 'Mở tự do'}
              </span>
            </div>
            <div className="p-2.5 bg-[#FAF6EE] border border-[#E7DEC9]">
              <span className="text-[#6B7A94] block text-[10px] uppercase font-bold">Đóng đề (endAt)</span>
              <span className="font-bold text-[#1D2B4F]">
                {exam.endAt ? new Date(exam.endAt).toLocaleString('vi-VN') : 'Không giới hạn'}
              </span>
            </div>
            <div className="p-2.5 bg-[#FAF6EE] border border-[#E7DEC9]">
              <span className="text-[#6B7A94] block text-[10px] uppercase font-bold">Số lần làm tối đa</span>
              <span className="font-bold text-[#1D2B4F]">
                {exam.maxAttempts ? `${exam.maxAttempts} lần` : 'Không giới hạn'}
              </span>
            </div>
            <div className="p-2.5 bg-[#FAF6EE] border border-[#E7DEC9]">
              <span className="text-[#6B7A94] block text-[10px] uppercase font-bold">Xem đáp án chi tiết</span>
              <span className="font-bold text-[#1D2B4F]">
                {exam.showResult !== false ? 'Xem ngay sau khi nộp' : 'Ẩn đáp án'}
              </span>
            </div>
          </div>

          {/* Phân phối giao bài */}
          <div className="pt-2 flex items-center gap-2 text-xs font-mono">
            <span className="text-[#6B7A94]">Phân phối:</span>
            {exam.isPublic !== false && (!exam.assignedTo || exam.assignedTo.length === 0) ? (
              <span className="px-2 py-0.5 bg-[#1D2B4F] text-white text-[11px] font-bold">
                Công khai toàn hệ thống
              </span>
            ) : (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2 py-0.5 bg-[#C1432E] text-white text-[11px] font-bold">
                  Giao đích danh
                </span>
                {(exam.assignedTo || [])
                  .filter(a => a.grade !== null)
                  .map((a, i) => (
                    <span key={i} className="px-2 py-0.5 bg-[#FAF6EE] border border-[#1D2B4F] text-[11px] font-bold">
                      Khối {a.grade}
                    </span>
                  ))}
              </div>
            )}
          </div>
        </div>

        {/* Question List Header */}
        <div className="flex items-center justify-between mb-6 pb-2 border-b-2 border-dashed border-[#D8CDAE]">
          <h2 className="text-lg font-serif font-bold text-[#1D2B4F] flex items-center gap-2">
            <FileText size={18} className="text-[#C1432E]" /> Nội dung chi tiết đề thi ({allQuestions.length} câu hỏi)
          </h2>
        </div>

        {/* Questions Render Loop */}
        <div className="space-y-8">
          {groups.map((group, gIdx) => {
            if (group.type === 'READING_BLOCK') {
              const firstQ = group.items[0].index + 1
              const lastQ = group.items[group.items.length - 1].index + 1

              return (
                <div
                  key={`rg_${gIdx}`}
                  className="border-3 border-[#1D2B4F] bg-[#FAF5EC] shadow-[6px_6px_0_#1D2B4F] p-4 sm:p-6 space-y-6"
                >
                  {/* Reading Passage Box */}
                  <div className="p-5 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] space-y-3">
                    <div className="flex items-center justify-between border-b border-dashed border-[#E7DEC9] pb-2">
                      <span className="text-xs font-mono font-bold text-[#C1432E] uppercase">
                        Bài đọc hiểu (Áp dụng cho Câu {firstQ} - Câu {lastQ})
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#4C7A6B] text-white">
                        {group.items.length} câu hỏi
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-serif leading-relaxed text-[#1D2B4F]">
                      {renderFormattedText(group.passage)}
                    </div>
                  </div>

                  {/* Sub-questions in reading passage */}
                  <div className="space-y-4">
                    {group.items.map(({ q, index }) => (
                      <QuestionCard key={q.id || index} q={q} index={index} />
                    ))}
                  </div>
                </div>
              )
            }

            return <QuestionCard key={group.q.id || group.index} q={group.q} index={group.index} />
          })}
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 bg-[#1D2B4F]/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-[#FFFDF7] border-3 border-[#1D2B4F] shadow-[8px_8px_0_#1D2B4F] p-6 max-w-md w-full space-y-4">
              <div className="flex items-center gap-3 text-[#C1432E]">
                <AlertCircle size={28} />
                <h3 className="font-serif font-bold text-lg text-[#1D2B4F]">
                  Xác nhận xóa đề thi?
                </h3>
              </div>
              <p className="text-xs text-[#6B7A94] leading-relaxed">
                Hành động này sẽ xóa vĩnh viễn đề thi <strong>&quot;{exam.title}&quot;</strong> cùng toàn bộ lịch sử làm bài và phổ điểm của học sinh (nếu có). Thao tác này không thể hoàn tác.
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#E7DEC9]"
                >
                  HỦY BỎ
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleDeleteExam}
                  className="px-4 py-2 bg-[#C1432E] text-white border-2 border-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F] hover:bg-[#A83825] flex items-center gap-1.5"
                >
                  {isDeleting ? 'ĐANG XÓA...' : 'ĐỒNG Ý XÓA'}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

function QuestionCard({ q, index }: { q: Question; index: number }) {
  const isLong = (q.options || []).some(o => (o.text || '').length > 50 || (o.text || '').includes('\n'))

  return (
    <div className="p-4 sm:p-5 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E7DEC9] pb-2">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 text-xs font-mono font-bold bg-[#1D2B4F] text-white">
            Câu {index + 1}
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 bg-[#FBF6EC] border border-[#E7DEC9] text-[#6B7A94]">
            {q.points || 1} điểm
          </span>
        </div>
        <span className="text-[10px] font-mono font-bold text-[#4C7A6B]">
          {q.skill}
        </span>
      </div>

      {/* Question Text */}
      <div className="text-xs sm:text-sm font-medium text-[#1D2B4F] leading-relaxed whitespace-pre-line">
        {renderFormattedText(q.content?.text || 'Nội dung câu hỏi...')}
      </div>

      {/* Options: Xếp 1 cột nếu đáp án dài, xếp grid nếu đáp án ngắn */}
      <div className={isLong ? 'flex flex-col gap-2 pt-1' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1'}>
        {(q.options || []).map((opt, optIdx) => {
          const letter = letters[optIdx] || `${optIdx + 1}`
          return (
            <div
              key={opt.id || optIdx}
              className={`flex items-start gap-2 p-2 border-2 transition-all ${
                opt.isCorrect
                  ? 'bg-[#DCE9E3] border-[#4C7A6B] shadow-[2px_2px_0_#4C7A6B]'
                  : 'bg-[#FBF6EC] border-[#1D2B4F]'
              }`}
            >
              <span
                className={`w-6 h-6 shrink-0 font-mono font-bold text-xs flex items-center justify-center border ${
                  opt.isCorrect
                    ? 'bg-[#4C7A6B] text-white border-[#4C7A6B]'
                    : 'bg-white text-[#1D2B4F] border-[#1D2B4F]'
                }`}
              >
                {letter}
              </span>
              <div className="flex-1 text-xs text-[#1D2B4F] font-mono pt-0.5 leading-snug break-words">
                {renderFormattedText(opt.text)}
              </div>
              {opt.isCorrect && (
                <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold bg-[#4C7A6B] text-white shrink-0 self-center">
                  ĐÚNG
                </span>
              )}
            </div>
          )
        })}
      </div>

      {/* Explanation */}
      {q.explanation && (
        <div className="mt-2 p-2.5 bg-[#FBF6EC] border border-[#E7DEC9] text-xs font-mono text-[#6B7A94] flex items-start gap-2">
          <HelpCircle size={14} className="text-[#C1432E] shrink-0 mt-0.5" />
          <div>
            <strong className="text-[#1D2B4F]">Lời giải chi tiết: </strong>
            {q.explanation}
          </div>
        </div>
      )}
    </div>
  )
}
