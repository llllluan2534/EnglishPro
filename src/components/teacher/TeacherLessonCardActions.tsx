'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, Trash2, Edit3, Loader2, AlertCircle, BookOpen, Layers } from 'lucide-react'

interface TeacherLessonCardActionsProps {
  lessonId: string
  lessonTitle: string
  topicId: string
  canEdit: boolean
  hasQuestions: number
}

export default function TeacherLessonCardActions({
  lessonId,
  lessonTitle,
  topicId,
  canEdit,
  hasQuestions,
}: TeacherLessonCardActionsProps) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleDelete = async () => {
    setIsDeleting(true)
    setErrorMsg(null)
    try {
      const res = await fetch(`/api/teacher/lessons/${lessonId}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Lỗi khi xóa bài giảng')
      }
      setShowConfirm(false)
      router.refresh()
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi hệ thống khi xóa bài giảng')
      setIsDeleting(false)
    }
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-[#E7DEC9] flex-wrap">
        {/* Nút Xem chi tiết nội dung bài học (dành cho Giáo viên) */}
        <Link
          href={`/teacher/lessons/${lessonId}`}
          className="flex items-center gap-1.5 text-xs font-mono font-bold text-[#1D2B4F] hover:text-[#C1432E] hover:underline"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
          title="Xem chi tiết nội dung bài giảng & câu hỏi đính kèm"
        >
          <BookOpen size={13} className="text-[#C1432E]" />
          Xem chi tiết
        </Link>

        {/* Cụm Action Buttons: Học sinh, Sửa, Xóa */}
        <div className="flex items-center gap-1.5">
          {/* Xem góc nhìn học sinh */}
          <Link
            href={`/learn/${topicId}/${lessonId}`}
            target="_blank"
            className="p-1.5 bg-[#FFFDF7] text-[#4C7A6B] border border-[#4C7A6B] hover:bg-[#DCE9E3] shadow-[2px_2px_0_#4C7A6B] transition-all flex items-center justify-center"
            title="Xem giao diện học sinh trên trang học tập"
          >
            <Eye size={14} />
          </Link>

          {/* Sửa bài học */}
          {canEdit && (
            <Link
              href={`/teacher/lessons/${lessonId}/edit`}
              className="inline-flex items-center gap-1 px-3 py-1 bg-[#1D2B4F] text-white text-xs font-mono font-bold border border-[#1D2B4F] shadow-[2px_2px_0_#C1432E] hover:bg-[#2A3C6B] transition-all"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
              title="Chỉnh sửa nội dung bài giảng"
            >
              <Edit3 size={12} />
              <span>SỬA</span>
            </Link>
          )}

          {/* Xóa bài học */}
          {canEdit && (
            <button
              type="button"
              onClick={() => setShowConfirm(true)}
              className="p-1.5 bg-[#FBEBE8] text-[#C1432E] border border-[#C1432E] hover:bg-[#C1432E] hover:text-white shadow-[2px_2px_0_#C1432E] transition-all flex items-center justify-center"
              title="Xóa bài giảng này"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Modal xác nhận xóa chuẩn Neo-Brutalist */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 bg-[#1D2B4F]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[8px_8px_0_#C1432E] max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-none bg-[#FBEBE8] border-2 border-[#C1432E] text-[#C1432E] flex items-center justify-center shrink-0">
                <AlertCircle size={22} />
              </div>
              <div className="space-y-1">
                <h4
                  className="text-lg font-bold text-[#1D2B4F] leading-tight"
                  style={{ fontFamily: "'Fraunces', serif" }}
                >
                  Xác nhận xóa bài học?
                </h4>
                <p className="text-xs text-[#6B7A94] font-mono leading-relaxed">
                  Bạn có chắc chắn muốn xóa vĩnh viễn bài giảng:
                </p>
                <p className="text-xs font-bold text-[#C1432E] font-mono bg-[#FBF6EC] p-2 border border-[#E7DEC9]">
                  "{lessonTitle}"
                </p>
              </div>
            </div>

            {hasQuestions > 0 && (
              <div className="p-3 bg-[#FEF3C7] border border-[#D97706] text-[#D97706] text-xs font-mono flex items-center gap-2">
                <Layers size={14} className="shrink-0" />
                <span>Bài học này có {hasQuestions} câu hỏi ôn tập đính kèm.</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 bg-[#FBEBE8] border border-[#C1432E] text-[#C1432E] text-xs font-mono">
                {errorMsg}
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setShowConfirm(false)
                  setErrorMsg(null)
                }}
                className="px-4 py-2 bg-[#FFFDF7] text-[#1D2B4F] border-2 border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#E7DEC9] shadow-[2px_2px_0_#1D2B4F] transition-all disabled:opacity-50"
              >
                HỦY BỎ
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="px-4 py-2 bg-[#C1432E] text-white border-2 border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#A83724] shadow-[3px_3px_0_#1D2B4F] transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    ĐANG XÓA...
                  </>
                ) : (
                  <>
                    <Trash2 size={13} />
                    XÓA BÀI HỌC
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
