'use client'

import { ArrowUp, ArrowDown, GripVertical, RotateCcw } from 'lucide-react'

interface OrderingQuestionProps {
  items: string[]
  value: string[]
  onChange: (newOrder: string[]) => void
  instruction?: string
  disabled?: boolean
}

export default function OrderingQuestion({
  items,
  value,
  onChange,
  instruction,
  disabled = false,
}: OrderingQuestionProps) {
  const currentList = value && value.length === items.length ? value : items

  const moveItem = (index: number, direction: -1 | 1) => {
    if (disabled) return
    const targetIdx = index + direction
    if (targetIdx < 0 || targetIdx >= currentList.length) return

    const updated = [...currentList]
    const temp = updated[index]
    updated[index] = updated[targetIdx]
    updated[targetIdx] = temp
    onChange(updated)
  }

  const handleReset = () => {
    if (disabled) return
    onChange([...items])
  }

  return (
    <div className="space-y-3 mb-8">
      <div className="flex items-center justify-between text-xs font-mono text-[#6B7A94]">
        <span>
          {instruction || 'Sử dụng nút mũi tên lên/xuống để sắp xếp các mục theo thứ tự đúng:'}
        </span>
        {!disabled && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#1D2B4F] bg-[#FFFDF7] text-[#1D2B4F] hover:bg-[#E7DEC9] font-bold cursor-pointer shrink-0"
          >
            <RotateCcw size={12} /> Đặt lại
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        {currentList.map((item, idx) => (
          <div
            key={`${item}-${idx}`}
            className="flex items-center justify-between gap-3 p-3.5 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[3px_3px_0_#E7DEC9]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <GripVertical size={16} className="text-[#6B7A94] shrink-0" />
              <span className="w-7 h-7 bg-[#1D2B4F] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span className="text-sm font-medium text-[#1D2B4F] leading-relaxed">{item}</span>
            </div>

            {!disabled && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, -1)}
                  className="p-1.5 border border-[#1D2B4F] bg-[#FBF6EC] text-[#1D2B4F] hover:bg-[#1D2B4F] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title="Di chuyển lên"
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  disabled={idx === currentList.length - 1}
                  onClick={() => moveItem(idx, 1)}
                  className="p-1.5 border border-[#1D2B4F] bg-[#FBF6EC] text-[#1D2B4F] hover:bg-[#1D2B4F] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title="Di chuyển xuống"
                >
                  <ArrowDown size={14} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

