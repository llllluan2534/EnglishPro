'use client'

import { useState } from 'react'
import { Link2, Unlink, RotateCcw } from 'lucide-react'
import type { MatchingPair } from '@/types/exam.types'

interface MatchingPairsProps {
  leftItems: string[]
  rightItems: string[]
  value: MatchingPair[]
  onChange: (pairs: MatchingPair[]) => void
  disabled?: boolean
}

const PAIR_COLORS = [
  'bg-[#DCE9E3] border-[#4C7A6B] text-[#1D2B4F]',
  'bg-[#FBEACB] border-[#E3A73B] text-[#1D2B4F]',
  'bg-[#E1E9F2] border-[#3D5A80] text-[#1D2B4F]',
  'bg-[#F3DAD3] border-[#C1432E] text-[#1D2B4F]',
  'bg-[#EDE9FE] border-[#6D28D9] text-[#1D2B4F]',
  'bg-[#FCE7F3] border-[#BE185D] text-[#1D2B4F]',
]

export default function MatchingPairs({
  leftItems,
  rightItems,
  value = [],
  onChange,
  disabled = false,
}: MatchingPairsProps) {
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null)

  const getPairIndexForLeft = (left: string) => value.findIndex((p) => p.left === left)
  const getPairIndexForRight = (right: string) => value.findIndex((p) => p.right === right)

  const handleSelectLeft = (left: string) => {
    if (disabled) return
    const existingIdx = getPairIndexForLeft(left)
    if (existingIdx !== -1) {
      // Bỏ nối cặp cũ nếu bấm lại
      onChange(value.filter((p) => p.left !== left))
      setSelectedLeft(null)
      return
    }
    setSelectedLeft(selectedLeft === left ? null : left)
  }

  const handleSelectRight = (right: string) => {
    if (disabled) return
    if (!selectedLeft) {
      // Nếu chưa chọn cột trái nhưng bấm vào mục cột phải đã nối -> gỡ nối
      const existingIdx = getPairIndexForRight(right)
      if (existingIdx !== -1) {
        onChange(value.filter((p) => p.right !== right))
      }
      return
    }

    // Xóa các cặp cũ liên quan đến selectedLeft hoặc right
    const filtered = value.filter((p) => p.left !== selectedLeft && p.right !== right)
    onChange([...filtered, { left: selectedLeft, right }])
    setSelectedLeft(null)
  }

  const handleReset = () => {
    if (disabled) return
    onChange([])
    setSelectedLeft(null)
  }

  return (
    <div className="space-y-4 mb-8">
      <div className="flex items-center justify-between text-xs font-mono text-[#6B7A94]">
        <span>
          Chọn 1 mục ở <b>Cột A</b> rồi chọn mục tương ứng ở <b>Cột B</b> để nối cặp ({value.length}/{leftItems.length})
        </span>
        {value.length > 0 && !disabled && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#1D2B4F] bg-[#FFFDF7] text-[#1D2B4F] hover:bg-[#E7DEC9] font-bold cursor-pointer"
          >
            <RotateCcw size={12} /> Làm lại
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Cột A (Left) */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#C1432E] pb-1 border-b border-dashed border-[#D8CDAE]">
            Cột A
          </div>
          {leftItems.map((item, idx) => {
            const pairIdx = getPairIndexForLeft(item)
            const isSelected = selectedLeft === item
            const colorClass =
              pairIdx !== -1
                ? PAIR_COLORS[pairIdx % PAIR_COLORS.length]
                : isSelected
                ? 'bg-[#1D2B4F] text-white border-[#1D2B4F] shadow-[3px_3px_0_#C1432E]'
                : 'bg-[#FFFDF7] text-[#1D2B4F] border-[#E7DEC9] hover:border-[#1D2B4F]'

            return (
              <button
                key={`left-${idx}`}
                type="button"
                disabled={disabled}
                onClick={() => handleSelectLeft(item)}
                className={`w-full text-left p-3.5 border-2 transition-all flex items-center justify-between gap-2 text-sm font-medium cursor-pointer ${colorClass}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-bold text-xs px-1.5 py-0.5 bg-black/10">
                    {idx + 1}
                  </span>
                  <span>{item}</span>
                </div>
                {pairIdx !== -1 && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 bg-white/80 border border-current shrink-0">
                    <Link2 size={11} /> #{pairIdx + 1}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Cột B (Right) */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#1D2B4F] pb-1 border-b border-dashed border-[#D8CDAE]">
            Cột B
          </div>
          {rightItems.map((item, idx) => {
            const pairIdx = getPairIndexForRight(item)
            const colorClass =
              pairIdx !== -1
                ? PAIR_COLORS[pairIdx % PAIR_COLORS.length]
                : selectedLeft
                ? 'bg-[#FFFDF7] text-[#1D2B4F] border-[#1D2B4F] border-dashed hover:bg-[#FBF6EC]'
                : 'bg-[#FFFDF7] text-[#1D2B4F] border-[#E7DEC9] hover:border-[#1D2B4F]'

            return (
              <button
                key={`right-${idx}`}
                type="button"
                disabled={disabled}
                onClick={() => handleSelectRight(item)}
                className={`w-full text-left p-3.5 border-2 transition-all flex items-center justify-between gap-2 text-sm font-medium cursor-pointer ${colorClass}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-bold text-xs px-1.5 py-0.5 bg-black/10">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{item}</span>
                </div>
                {pairIdx !== -1 && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 bg-white/80 border border-current shrink-0">
                    <Unlink size={11} /> #{pairIdx + 1}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

