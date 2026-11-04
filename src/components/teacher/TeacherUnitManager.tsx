'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { 
  Plus, Edit3, Trash2, FolderPlus, Loader2, 
  AlertCircle, CheckCircle2, Layers, BookOpen, MoreVertical
} from 'lucide-react'

export interface TopicData {
  id: string
  title: string
  grade: number
  description?: string | null
  order: number
  status: string
  _count?: {
    lessons: number
    questions?: number
  }
}

interface TeacherUnitManagerProps {
  topics: TopicData[]
  currentGrade: string
}

export default function TeacherUnitManager({
  topics,
  currentGrade,
}: TeacherUnitManagerProps) {
  const router = useRouter()

  // State Modal Thêm / Sửa
  const [modalMode, setModalMode] = useState<'CREATE' | 'EDIT' | null>(null)
  const [editingTopic, setEditingTopic] = useState<TopicData | null>(null)

  // Form State
  const [title, setTitle] = useState('')
  const [grade, setGrade] = useState<number>(currentGrade !== 'ALL' ? parseInt(currentGrade) : 10)
  const [description, setDescription] = useState('')
  const [order, setOrder] = useState<number>(1)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // State Modal Xác nhận Xóa
  const [deleteTarget, setDeleteTarget] = useState<TopicData | null>(null)
  const [deleting, setDeleting] = useState(false)

  const openCreateModal = () => {
    setModalMode('CREATE')
    setEditingTopic(null)
    setTitle('')
    const targetGrade = currentGrade !== 'ALL' ? parseInt(currentGrade) : 10
    setGrade(targetGrade)
    setDescription('')
    const gradeTopics = topics.filter(t => t.grade === targetGrade)
    setOrder(gradeTopics.length + 1)
    setErrorMsg(null)
  }

  const openEditModal = (t: TopicData) => {
    setModalMode('EDIT')
    setEditingTopic(t)
    setTitle(t.title)
    setGrade(t.grade)
    setDescription(t.description || '')
    setOrder(t.order)
    setErrorMsg(null)
  }

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setErrorMsg('Vui lòng nhập tên Unit / Chủ đề.')
      return
    }

    setSubmitting(true)
    setErrorMsg(null)

    try {
      const url = modalMode === 'EDIT' && editingTopic
        ? `/api/teacher/topics/${editingTopic.id}`
        : '/api/teacher/topics'
      const method = modalMode === 'EDIT' ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          grade: Number(grade),
          description: description.trim() || null,
          order: Number(order) || 1,
          status: 'PUBLISHED',
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Có lỗi xảy ra khi lưu Unit')
      }

      setModalMode(null)
      router.refresh()
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi xử lý')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteTopic = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/teacher/topics/${deleteTarget.id}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Không thể xóa chủ đề này')
      }
      setDeleteTarget(null)
      router.refresh()
    } catch (err: any) {
      alert(err.message || 'Lỗi khi xóa')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      {/* Thanh công cụ quản lý Unit */}
      <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-4 shadow-[4px_4px_0_#1D2B4F] flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#1D2B4F] text-white flex items-center justify-center font-mono font-bold text-xs shadow-[2px_2px_0_#C1432E]">
            <Layers size={16} />
          </div>
          <div>
            <h3 className="font-bold text-xs font-mono text-[#1D2B4F] uppercase tracking-wider flex items-center gap-2">
              <span>Cấu trúc Unit Giáo trình</span>
              <span className="text-[10px] px-1.5 py-0.2 bg-[#FBF6EC] border border-[#1D2B4F] text-[#C1432E]">
                {topics.length} Units có sẵn
              </span>
            </h3>
            <p className="text-xs text-[#6B7A94] mt-0.5">
              Thầy/cô có thể tạo mới một Unit (Ví dụ: Unit 1 - Family Life), chỉnh sửa tên hoặc xóa Unit cùng toàn bộ bài học.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1D2B4F] text-white text-xs font-mono font-bold border-2 border-[#1D2B4F] shadow-[3px_3px_0_#C1432E] hover:bg-[#2A3C6B] hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
          >
            <FolderPlus size={14} />
            + TẠO UNIT MỚI
          </button>
        </div>
      </div>

      {/* Danh sách thẻ quản lý Unit rút gọn dạng Pills/Badges để thao tác nhanh Sửa / Xóa */}
      {topics.length > 0 && (
        <div className="p-3 bg-[#F5EFE0] border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] mb-6">
          <div className="text-[11px] font-mono font-bold uppercase text-[#1D2B4F] mb-2 flex items-center gap-1.5">
            <span>Danh mục Unit (Bấm icon để Sửa / Xóa nhanh Unit):</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {topics.map((t) => (
              <div
                key={t.id}
                className="flex items-center gap-2 pl-2.5 pr-1.5 py-1 bg-[#FFFDF7] border-2 border-[#1D2B4F] text-xs font-mono shadow-[2px_2px_0_#1D2B4F]"
              >
                <span className="font-bold text-[#1D2B4F]">
                  [L{t.grade}] {t.title}
                </span>
                <span className="text-[10px] text-[#6B7A94]">
                  ({t._count?.lessons || 0} bài)
                </span>
                <div className="flex items-center gap-1 border-l border-[#E7DEC9] pl-1.5 ml-0.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(t)}
                    title={`Chỉnh sửa ${t.title}`}
                    className="p-1 hover:text-[#C1432E] text-[#1D2B4F] hover:bg-[#FBF6EC] transition-all"
                  >
                    <Edit3 size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(t)}
                    title={`Xóa ${t.title}`}
                    className="p-1 hover:text-white hover:bg-[#C1432E] text-[#C1432E] transition-all"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Thêm / Chỉnh sửa Unit */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-[#1D2B4F]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[8px_8px_0_#1D2B4F] max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="border-b-2 border-dashed border-[#D8CDAE] pb-3 flex items-center justify-between">
              <h4 className="text-xl font-bold text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
                {modalMode === 'CREATE' ? 'Tạo mới Unit / Chủ đề' : 'Chỉnh sửa Unit / Chủ đề'}
              </h4>
              <span className="text-[11px] font-mono text-[#C1432E] font-bold">
                {modalMode === 'CREATE' ? '[THÊM MỚI]' : '[CẬP NHẬT]'}
              </span>
            </div>

            {errorMsg && (
              <div className="p-3 bg-[#FBEBE8] border border-[#C1432E] text-[#C1432E] text-xs font-mono flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveTopic} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1">
                  Tên Unit / Chủ đề <span className="text-[#C1432E]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Unit 1 - Family Life, Chuyên đề Mệnh đề quan hệ..."
                  className="w-full px-3.5 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold focus:bg-white focus:outline-none shadow-[2px_2px_0_#1D2B4F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                    Thứ tự hiển thị
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={order}
                    onChange={(e) => setOrder(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full px-3 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold focus:bg-white focus:outline-none shadow-[2px_2px_0_#1D2B4F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1">
                  Mô tả khái quát Unit
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả mục tiêu của Unit hoặc các chủ đề ngữ pháp trọng tâm..."
                  className="w-full px-3.5 py-2 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-medium focus:bg-white focus:outline-none shadow-[2px_2px_0_#1D2B4F] resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#E7DEC9]">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 bg-[#FFFDF7] text-[#1D2B4F] border-2 border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#E7DEC9] shadow-[2px_2px_0_#1D2B4F] transition-all disabled:opacity-50"
                >
                  HỦY BỎ
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#C1432E] text-white border-2 border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#A83724] shadow-[3px_3px_0_#1D2B4F] transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      ĐANG LƯU...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={13} />
                      {modalMode === 'CREATE' ? 'TẠO UNIT' : 'LƯU THAY ĐỔI'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xác nhận Xóa Unit */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[#1D2B4F]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[8px_8px_0_#C1432E] max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-[#FBEBE8] border-2 border-[#C1432E] text-[#C1432E] flex items-center justify-center shrink-0">
                <AlertCircle size={22} />
              </div>
              <div className="space-y-1">
                <h4 className="text-lg font-bold text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
                  Xóa toàn bộ Unit này?
                </h4>
                <p className="text-xs text-[#6B7A94] font-mono leading-relaxed">
                  Bạn có chắc chắn muốn xóa Unit:
                </p>
                <p className="text-xs font-bold text-[#C1432E] font-mono bg-[#FBF6EC] p-2 border border-[#E7DEC9]">
                  "{deleteTarget.title}" (Lớp {deleteTarget.grade})
                </p>
              </div>
            </div>

            <div className="p-3 bg-[#FEF3C7] border border-[#D97706] text-[#D97706] text-xs font-mono">
              ⚠️ Cảnh báo: Việc xóa Unit sẽ xóa tất cả {deleteTarget._count?.lessons || 0} bài học con thuộc Unit này.
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 bg-[#FFFDF7] text-[#1D2B4F] border-2 border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#E7DEC9] shadow-[2px_2px_0_#1D2B4F] transition-all disabled:opacity-50"
              >
                HỦY BỎ
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteTopic}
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
