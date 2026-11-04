'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Edit3, Trash2, X, Save, AlertCircle, CheckCircle2, Loader2, Plus } from 'lucide-react'

interface QuestionOption {
  id?: string
  text: string
  isCorrect: boolean
  order: number
}

interface QuestionData {
  id: string
  skill: string
  type: string
  difficulty: string
  points: number
  questionText: string
  passage?: string
  explanation?: string | null
  options: QuestionOption[]
  usedInExamsCount: number
}

interface QuestionActionsProps {
  question: QuestionData
  canModify: boolean
}

export default function QuestionActions({ question, canModify }: QuestionActionsProps) {
  const router = useRouter()
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Edit form state
  const [skill, setSkill] = useState(question.skill)
  const [difficulty, setDifficulty] = useState(question.difficulty)
  const [points, setPoints] = useState(question.points)
  const [text, setText] = useState(question.questionText)
  const [passage, setPassage] = useState(question.passage || '')
  const [explanation, setExplanation] = useState(question.explanation || '')
  const [options, setOptions] = useState<QuestionOption[]>(() => 
    question.options.map(o => ({ ...o }))
  )

  const handleOptionTextChange = (idx: number, newText: string) => {
    setOptions(prev => {
      const next = [...prev]
      next[idx] = { ...next[idx], text: newText }
      return next
    })
  }

  const handleCorrectOptionChange = (idx: number) => {
    setOptions(prev =>
      prev.map((opt, i) => ({
        ...opt,
        isCorrect: i === idx,
      }))
    )
  }

  const handleAddOption = () => {
    if (options.length >= 6) return
    setOptions(prev => [
      ...prev,
      {
        text: '',
        isCorrect: false,
        order: prev.length,
      }
    ])
  }

  const handleRemoveOption = (idx: number) => {
    if (options.length <= 2) {
      alert('Câu hỏi phải có ít nhất 2 phương án trả lời')
      return
    }
    const filtered = options.filter((_, i) => i !== idx)
    // Nếu vô tình xóa đáp án đúng, chọn phương án đầu làm đáp án đúng
    if (!filtered.some(o => o.isCorrect)) {
      filtered[0].isCorrect = true
    }
    setOptions(filtered)
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) {
      setErrorMsg('Vui lòng nhập nội dung câu hỏi')
      return
    }
    if (options.filter(o => o.text.trim()).length < 2) {
      setErrorMsg('Vui lòng nhập ít nhất 2 phương án trả lời')
      return
    }
    if (!options.some(o => o.isCorrect)) {
      setErrorMsg('Vui lòng chọn 1 đáp án đúng')
      return
    }

    setIsUpdating(true)
    setErrorMsg(null)

    try {
      const res = await fetch(`/api/teacher/questions/${question.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skill,
          difficulty,
          points: Number(points) || 1,
          content: {
            text: text.trim(),
            ...(passage.trim() ? { passage: passage.trim() } : {}),
          },
          explanation: explanation.trim() || null,
          options: options.map((opt, idx) => ({
            text: opt.text.trim(),
            isCorrect: opt.isCorrect,
            order: idx,
          })),
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Cập nhật câu hỏi thất bại')
      }

      setShowEditModal(false)
      router.refresh()
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi hệ thống khi cập nhật câu hỏi')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    setErrorMsg(null)
    try {
      const res = await fetch(`/api/teacher/questions/${question.id}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Xóa câu hỏi thất bại')
      }

      setShowDeleteConfirm(false)
      router.refresh()
    } catch (err: any) {
      alert(err.message || 'Lỗi hệ thống khi xóa câu hỏi')
      setShowDeleteConfirm(false)
    } finally {
      setIsDeleting(false)
    }
  }

  if (!canModify) return null

  const letters = ['A', 'B', 'C', 'D', 'E', 'F']

  return (
    <>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setShowEditModal(true)}
          className="p-1.5 bg-[#FFFDF7] text-[#4C7A6B] border border-[#4C7A6B] hover:bg-[#DCE9E3] transition-all shadow-[1px_1px_0_#4C7A6B]"
          title="Chỉnh sửa câu hỏi"
        >
          <Edit3 size={14} />
        </button>

        <button
          type="button"
          onClick={() => setShowDeleteConfirm(true)}
          className="p-1.5 bg-[#FFFDF7] text-[#C1432E] border border-[#C1432E] hover:bg-[#F3DAD3] transition-all shadow-[1px_1px_0_#C1432E]"
          title="Xóa câu hỏi"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Modal xác nhận xóa */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-[#1D2B4F]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-3 border-[#1D2B4F] shadow-[8px_8px_0_#1D2B4F] p-6 max-w-md w-full space-y-4">
            <div className="flex items-center gap-3 text-[#C1432E]">
              <AlertCircle size={26} />
              <h3 className="font-serif font-bold text-lg text-[#1D2B4F]">Xác nhận xóa câu hỏi?</h3>
            </div>
            <p className="text-xs text-[#6B7A94] leading-relaxed">
              Bạn có chắc chắn muốn xóa câu hỏi này khỏi ngân hàng câu hỏi? Thao tác không thể hoàn tác.
              {question.usedInExamsCount > 0 && (
                <strong className="block mt-2 text-[#C1432E]">
                  Cảnh báo: Câu hỏi này đang được sử dụng trong {question.usedInExamsCount} đề thi!
                </strong>
              )}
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
                onClick={handleDelete}
                className="px-4 py-2 bg-[#C1432E] text-white border-2 border-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F] hover:bg-[#A83825] flex items-center gap-1.5"
              >
                {isDeleting ? 'ĐANG XÓA...' : 'ĐỒNG Ý XÓA'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Chỉnh sửa câu hỏi */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-[#1D2B4F]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#FFFDF7] border-3 border-[#1D2B4F] shadow-[10px_10px_0_#1D2B4F] p-6 md:p-8 max-w-2xl w-full my-8 max-h-[90vh] overflow-y-auto space-y-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b-2 border-[#E7DEC9] pb-4">
              <div>
                <span className="text-[11px] font-mono font-bold text-[#C1432E] uppercase tracking-wider block">
                  Ngân hàng câu hỏi
                </span>
                <h3 className="font-serif font-bold text-xl text-[#1D2B4F]">
                  Chỉnh sửa Câu hỏi
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="p-1.5 hover:bg-[#E7DEC9] border border-[#1D2B4F]"
              >
                <X size={18} />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 bg-[#F3DAD3] border-2 border-[#C1432E] text-[#C1432E] text-xs font-bold flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs font-sans">
              {/* Meta: Kỹ năng & Độ khó & Điểm */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-mono font-bold text-[#1D2B4F] block mb-1">Kỹ năng:</label>
                  <select
                    value={skill}
                    onChange={e => setSkill(e.target.value)}
                    className="w-full p-2 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs font-bold"
                  >
                    <option value="READING">Reading (Đọc hiểu)</option>
                    <option value="GRAMMAR">Grammar (Ngữ pháp)</option>
                    <option value="VOCABULARY">Vocabulary (Từ vựng)</option>
                    <option value="LISTENING">Listening (Luyện nghe)</option>
                    <option value="WRITING">Writing (Viết)</option>
                    <option value="SPEAKING">Speaking (Nói)</option>
                  </select>
                </div>

                <div>
                  <label className="font-mono font-bold text-[#1D2B4F] block mb-1">Độ khó:</label>
                  <select
                    value={difficulty}
                    onChange={e => setDifficulty(e.target.value)}
                    className="w-full p-2 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs font-bold"
                  >
                    <option value="EASY">Dễ (Easy)</option>
                    <option value="MEDIUM">Trung bình (Medium)</option>
                    <option value="HARD">Khó (Hard)</option>
                  </select>
                </div>

                <div>
                  <label className="font-mono font-bold text-[#1D2B4F] block mb-1">Điểm số:</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={points}
                    onChange={e => setPoints(parseFloat(e.target.value) || 1)}
                    className="w-full p-2 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs font-bold"
                  />
                </div>
              </div>

              {/* Đoạn văn nếu có */}
              {(skill === 'READING' || passage) && (
                <div>
                  <label className="font-mono font-bold text-[#1D2B4F] block mb-1">
                    Đoạn văn đọc hiểu (Passage - tùy chọn):
                  </label>
                  <textarea
                    rows={4}
                    value={passage}
                    onChange={e => setPassage(e.target.value)}
                    placeholder="Nhập đoạn văn đọc hiểu nếu câu hỏi này nằm trong bài đọc..."
                    className="w-full p-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs"
                  />
                </div>
              )}

              {/* Nội dung câu hỏi */}
              <div>
                <label className="font-mono font-bold text-[#1D2B4F] block mb-1">
                  Nội dung câu hỏi: <span className="text-[#C1432E]">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder="Nhập câu hỏi (ví dụ: She has lived here ___ 2010.)..."
                  className="w-full p-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs font-medium"
                />
              </div>

              {/* Phương án trả lời */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="font-mono font-bold text-[#1D2B4F]">
                    Các phương án trả lời (chọn nút tròn để đánh dấu đáp án đúng):
                  </label>
                  {options.length < 6 && (
                    <button
                      type="button"
                      onClick={handleAddOption}
                      className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#4C7A6B] hover:underline"
                    >
                      <Plus size={13} /> Thêm phương án
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {options.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCorrectOptionChange(idx)}
                        className={`w-7 h-7 shrink-0 flex items-center justify-center font-mono font-bold text-xs border-2 transition-all ${
                          opt.isCorrect
                            ? 'bg-[#4C7A6B] text-white border-[#4C7A6B] shadow-[1px_1px_0_#1D2B4F]'
                            : 'bg-[#FFFDF7] text-[#1D2B4F] border-[#1D2B4F] hover:bg-[#E7DEC9]'
                        }`}
                        title={opt.isCorrect ? 'Đáp án đúng' : 'Nhấp để chọn làm đáp án đúng'}
                      >
                        {letters[idx] || idx + 1}
                      </button>

                      <input
                        type="text"
                        value={opt.text}
                        onChange={e => handleOptionTextChange(idx, e.target.value)}
                        placeholder={`Phương án ${letters[idx] || idx + 1}`}
                        className={`flex-1 p-2 border-2 text-xs font-sans ${
                          opt.isCorrect ? 'bg-[#DCE9E3] border-[#4C7A6B]' : 'bg-[#FFFDF7] border-[#1D2B4F]'
                        }`}
                      />

                      {options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(idx)}
                          className="p-2 text-[#C1432E] hover:bg-[#F3DAD3] border border-transparent hover:border-[#C1432E]"
                          title="Xóa phương án này"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Lời giải thích */}
              <div className="pt-2">
                <label className="font-mono font-bold text-[#1D2B4F] block mb-1">
                  Giải thích đáp án chi tiết (Explanation):
                </label>
                <textarea
                  rows={2}
                  value={explanation}
                  onChange={e => setExplanation(e.target.value)}
                  placeholder="Giải thích vì sao chọn đáp án này..."
                  className="w-full p-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t-2 border-[#E7DEC9]">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#E7DEC9]"
                >
                  HỦY BỎ
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-6 py-2.5 bg-[#1D2B4F] text-white border-2 border-[#1D2B4F] text-xs font-mono font-bold shadow-[3px_3px_0_#C1432E] hover:bg-[#2A3C6B] flex items-center gap-2"
                >
                  {isUpdating ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  {isUpdating ? 'ĐANG LƯU...' : 'LƯU THAY ĐỔI'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
