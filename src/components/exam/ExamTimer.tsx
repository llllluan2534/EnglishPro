'use client'

import { Clock, AlertTriangle } from 'lucide-react'
import { useExamTimer } from '@/hooks/useExamTimer'

interface ExamTimerProps {
  durationMinutes: number
  startedAt?: number | null
  onTimeUp: () => void
  onTick?: (secondsLeft: number) => void
  isPaused?: boolean
}

export default function ExamTimer({
  durationMinutes,
  startedAt,
  onTimeUp,
  onTick,
  isPaused = false,
}: ExamTimerProps) {
  const { formattedTime, isCritical, isWarning } = useExamTimer({
    durationMinutes,
    startedAt,
    isPaused,
    onTimeUp,
    onTick,
  })

  return (
    <div
      className={`flex items-center gap-2.5 px-4 py-2 border-2 transition-all font-mono font-bold text-sm shadow-[2px_2px_0_#1D2B4F] ${
        isCritical
          ? 'bg-[#F3DAD3] text-[#C1432E] border-[#C1432E] animate-pulse'
          : isWarning
          ? 'bg-[#FDF4E2] text-[#E3A73B] border-[#E3A73B]'
          : 'bg-[#FFFDF7] text-[#1D2B4F] border-[#1D2B4F]'
      }`}
      style={{ fontFamily: "'JetBrains Mono', monospace" }}
    >
      {isCritical ? (
        <AlertTriangle size={18} className="text-[#C1432E]" />
      ) : (
        <Clock size={18} className="text-[#1D2B4F]" />
      )}
      <div className="flex flex-col">
        <span className="text-[10px] uppercase tracking-wider text-[#6B7A94] leading-none mb-0.5">
          {isCritical ? 'SẮP HẾT GIỜ!' : 'THỜI GIAN CÒN LẠI'}
        </span>
        <span className="text-base tracking-widest leading-none">{formattedTime}</span>
      </div>
    </div>
  )
}
