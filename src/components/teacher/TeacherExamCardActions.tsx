'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BarChart2, Eye, Trash2, BookOpen, AlertCircle, Edit3 } from 'lucide-react'

interface TeacherExamCardActionsProps {
  examId: string
  examTitle: string
  canDelete: boolean
}

export default function TeacherExamCardActions({
  examId,
  examTitle,
  canDelete,
}: TeacherExamCardActionsProps) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/teacher/exams/${examId}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const data = await res.json()
        alert(data.error || 'Lỗi khi xóa đề thi')
        setIsDeleting(false)
        setShowConfirm(false)
        return
      }
      router.refresh()
    } catch (err: any) {
      alert(err.message || 'Lỗi hệ thống khi xóa đề thi')
      setIsDeleting(false)
      setShowConfirm(false)
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 pt-2 flex-wrap">
        {/* Nút Xem đề thi chi tiết */}
        <Link
          href={`/teacher/exams/${examId}`}
          className="flex-1 min-w-[100px] flex items-center justify-center gap-1.5 py-2 px-3 bg-[#FFFDF7] text-[#1D2B4F] text-xs font-mono font-bold border-2 border-[#1D2B4F] hover:bg-[#E7DEC9] shadow-[2px_2px_0_#1D2B4F] transition-all"
          title="Xem chi tiết nội dung đề thi, các câu hỏi và bài đọc"
        >
          <BookOpen size={14} className="text-[#C1432E]" />
          CHI TIẾT ĐỀ
        </Link>

        {/* Nút Kết quả & Phổ điểm */}
        <Link
          href={`/teacher/exams/${examId}/results`}
          className="flex-1 min-w-[100px] flex items-center justify-center gap-1.5 py-2 px-3 bg-[#1D2B4F] text-white text-xs font-mono font-bold border-2 border-[#1D2B4F] hover:bg-[#2A3C6B] shadow-[2px_2px_0_#C1432E] transition-all"
          title="Xem kết quả và phổ điểm học sinh"
        >
          <BarChart2 size={14} />
          PHỔ ĐIỂM
        </Link>

        {/* Nút Làm thử */}
        <Link
          href={`/exam/${examId}`}
          target="_blank"
          title="Làm thử với tư cách học sinh"
          className="p-2 bg-[#FFFDF7] text-[#1D2B4F] border-2 border-[#1D2B4F] hover:bg-[#E7DEC9] shadow-[2px_2px_0_#1D2B4F] transition-all"
        >
          <Eye size={15} />
        </Link>

        {/* Nút Chỉnh sửa đề thi */}
        {canDelete && (
          <Link
            href={`/teacher/exams/${examId}/edit`}
            title="Chỉnh sửa nội dung đề thi"
            className="p-2 bg-[#FFFDF7] text-[#4C7A6B] border-2 border-[#4C7A6B] hover:bg-[#DCE9E3] shadow-[2px_2px_0_#4C7A6B] transition-all"
          >
            <Edit3 size={15} />
          </Link>
        )}

        {/* Nút Xóa đề */}
        {canDelete && (
          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            title="Xóa đề thi này"
            className="p-2 bg-[#FBEBE8] text-[#C1432E] border-2 border-[#C1432E] hover:bg-[#C1432E] hover:text-white shadow-[2px_2px_0_#C1432E] transition-all"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 bg-[#1D2B4F]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-3 border-[#1D2B4F] shadow-[8px_8px_0_#1D2B4F] p-6 max-w-md w-full space-y-4">
            <div className="flex items-center gap-3 text-[#C1432E]">
              <AlertCircle size={28} />
              <h3 className="font-serif font-bold text-lg text-[#1D2B4F]">
                Xác nhận xóa đề thi?
              </h3>
            </div>
            <p className="text-xs text-[#6B7A94] leading-relaxed">
              Bạn có chắc muốn xóa đề thi <strong>&quot;{examTitle}&quot;</strong>? Toàn bộ câu hỏi, lịch sử làm bài và phổ điểm của học sinh thuộc đề này sẽ bị xóa. Thao tác không thể hoàn tác.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setShowConfirm(false)}
                className="px-4 py-2 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#E7DEC9]"
              >
                HỦY
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="px-4 py-2 bg-[#C1432E] text-white border-2 border-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F] hover:bg-[#A83825] flex items-center gap-1.5"
              >
                {isDeleting ? 'ĐANG XÓA...' : 'ĐỒNG Ý XÓA'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
