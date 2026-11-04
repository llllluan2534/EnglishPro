'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  Plus, Edit3, Trash2, FolderPlus, Loader2, 
  AlertCircle, CheckCircle2, BookOpen 
} from 'lucide-react'

export interface TopicHeaderData {
  id: string
  title: string
  grade: number
  description?: string | null
  order?: number
}

interface TopicHeaderBarProps {
  topic: TopicHeaderData
  lessonCount: number
}

export default function TopicHeaderBar({
  topic,
  lessonCount,
}: TopicHeaderBarProps) {
  const router = useRouter()

  // State Modal Sửa Unit
  const [showEdit, setShowEdit] = useState(false)
  const [title, setTitle] = useState(topic.title)
  const [grade, setGrade] = useState<number>(topic.grade)
  const [description, setDescription] = useState(topic.description || '')
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // State Modal Xóa Unit
  const [showDelete, setShowDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setErrorMsg('Vui lòng nhập tên Unit')
      return
    }

    setSaving(true)
    setErrorMsg(null)

    try {
      const res = await fetch(`/api/teacher/topics/${topic.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          grade: Number(grade),
          description: description.trim() || null,
          order: topic.order || 1,
          status: 'PUBLISHED',
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Có lỗi khi cập nhật Unit')
      }

      setShowEdit(false)
      router.refresh()
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi xử lý')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const res = await fetch(`/api/teacher/topics/${topic.id}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Không thể xóa Unit này')
      }
      setShowDelete(false)
      router.refresh()
    } catch (err: any) {
      alert(err.message || 'Lỗi khi xóa Unit')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2.5 border-b-2 border-dashed border-[#D8CDAE] gap-3">
        {/* Bên trái: Tên Unit & Khối lớp */}
        <div className="flex items-center gap-3 flex-wrap">
          <span
            className="px-2.5 py-0.5 text-xs font-mono font-bold bg-[#1D2B4F] text-white"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            LỚP {topic.grade}
          </span>
          <h2
            className="text-xl md:text-2xl font-bold text-[#1D2B4F]"
            style={{ fontFamily: "'Fraunces', serif" }}
          >
            {topic.title}
          </h2>
          <span className="text-xs font-mono text-[#6B7A94] bg-[#FFFDF7] px-2 py-0.5 border border-[#E7DEC9]">
            {lessonCount} bài học
          </span>
        </div>

        {/* Bên phải: Nút Xem HS, Thêm bài vào Unit này, Sửa tên Unit, Xóa Unit */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Nút Xem toàn bộ Unit phía học sinh */}
          <Link
            href={`/learn/${topic.id}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFDF7] text-[#4C7A6B] text-xs font-mono font-bold border-2 border-[#4C7A6B] hover:bg-[#DCE9E3] shadow-[2px_2px_0_#4C7A6B] transition-all"
            title={`Xem toàn bộ Unit "${topic.title}" dưới góc nhìn của học sinh`}
          >
            <BookOpen size={13} />
            <span>XEM UNIT (HỌC SINH)</span>
          </Link>

          {/* Nút Soạn bài mới vào đúng Unit này */}
          <Link
            href={`/teacher/lessons/create?topicId=${topic.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFDF7] text-[#1D2B4F] text-xs font-mono font-bold border-2 border-[#1D2B4F] hover:bg-[#E7DEC9] shadow-[2px_2px_0_#1D2B4F] transition-all"
            title={`Thêm bài học mới vào ${topic.title}`}
          >
            <Plus size={13} className="text-[#C1432E]" />
            <span>THÊM BÀI HỌC</span>
          </Link>

          {/* Nút Sửa Unit */}
          <button
            type="button"
            onClick={() => {
              setTitle(topic.title)
              setGrade(topic.grade)
              setDescription(topic.description || '')
              setErrorMsg(null)
              setShowEdit(true)
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#FFFDF7] text-[#1D2B4F] text-xs font-mono font-bold border-2 border-[#1D2B4F] hover:bg-[#E7DEC9] shadow-[2px_2px_0_#1D2B4F] transition-all"
            title={`Đổi tên hoặc chỉnh sửa ${topic.title}`}
          >
            <Edit3 size={13} />
            <span className="hidden sm:inline">SỬA UNIT</span>
          </button>

          {/* Nút Xóa Unit */}
          <button
            type="button"
            onClick={() => setShowDelete(true)}
            className="p-1.5 bg-[#FBEBE8] text-[#C1432E] border-2 border-[#C1432E] hover:bg-[#C1432E] hover:text-white shadow-[2px_2px_0_#C1432E] transition-all"
            title={`Xóa ${topic.title}`}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Modal Chỉnh sửa Unit */}
      {showEdit && (
        <div className="fixed inset-0 z-50 bg-[#1D2B4F]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[8px_8px_0_#1D2B4F] max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="border-b-2 border-dashed border-[#D8CDAE] pb-3 flex items-center justify-between">
              <h4 className="text-xl font-bold text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
                Chỉnh sửa Unit
              </h4>
              <span className="text-[11px] font-mono text-[#C1432E] font-bold">
                [LỚP {topic.grade}]
              </span>
            </div>

            {errorMsg && (
              <div className="p-3 bg-[#FBEBE8] border border-[#C1432E] text-[#C1432E] text-xs font-mono flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1">
                  Tên Unit / Chủ đề <span className="text-[#C1432E]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Unit 1 - Family Life"
                  className="w-full px-3.5 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold focus:bg-white focus:outline-none shadow-[2px_2px_0_#1D2B4F]"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1">
                  Khối lớp áp dụng
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold focus:bg-white focus:outline-none shadow-[2px_2px_0_#1D2B4F]"
                >
                  <option value={10}>Khối lớp 10</option>
                  <option value={11}>Khối lớp 11</option>
                  <option value={12}>Khối lớp 12</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1">
                  Mô tả mục tiêu Unit
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mục tiêu từ vựng, ngữ pháp của Unit..."
                  className="w-full px-3.5 py-2 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-medium focus:bg-white focus:outline-none shadow-[2px_2px_0_#1D2B4F] resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#E7DEC9]">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowEdit(false)}
                  className="px-4 py-2 bg-[#FFFDF7] text-[#1D2B4F] border-2 border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#E7DEC9] shadow-[2px_2px_0_#1D2B4F] transition-all disabled:opacity-50"
                >
                  HỦY BỎ
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#1D2B4F] text-white border-2 border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#2A3C6B] shadow-[3px_3px_0_#C1432E] transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      ĐANG LƯU...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={13} />
                      LƯU THAY ĐỔI
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xóa Unit */}
      {showDelete && (
        <div className="fixed inset-0 z-50 bg-[#1D2B4F]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[8px_8px_0_#C1432E] max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-[#FBEBE8] border-2 border-[#C1432E] text-[#C1432E] flex items-center justify-center shrink-0">
                <AlertCircle size={22} />
              </div>
              <div className="space-y-1">
                <h4 className="text-lg font-bold text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
                  Xác nhận xóa Unit?
                </h4>
                <p className="text-xs text-[#6B7A94] font-mono leading-relaxed">
                  Bạn có chắc chắn muốn xóa:
                </p>
                <p className="text-xs font-bold text-[#C1432E] font-mono bg-[#FBF6EC] p-2 border border-[#E7DEC9]">
                  "{topic.title}" (Lớp {topic.grade})
                </p>
              </div>
            </div>

            <div className="p-3 bg-[#FEF3C7] border border-[#D97706] text-[#D97706] text-xs font-mono">
              ⚠️ Cảnh báo: Thao tác này sẽ xóa toàn bộ {lessonCount} bài học thuộc Unit này.
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDelete(false)}
                className="px-4 py-2 bg-[#FFFDF7] text-[#1D2B4F] border-2 border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#E7DEC9] shadow-[2px_2px_0_#1D2B4F] transition-all disabled:opacity-50"
              >
                HỦY BỎ
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="px-4 py-2 bg-[#C1432E] text-white border-2 border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#A83724] shadow-[3px_3px_0_#1D2B4F] transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                {deleting ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    ĐANG XÓA...
                  </>
                ) : (
                  <>
                    <Trash2 size={13} />
                    XÓA TOÀN BỘ UNIT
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
