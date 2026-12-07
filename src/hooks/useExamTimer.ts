'use client'

import { useEffect, useState, useRef } from 'react'

interface UseExamTimerOptions {
  durationMinutes: number
  startedAt?: number | null
  isPaused?: boolean
  onTimeUp: () => void
  onTick?: (secondsLeft: number) => void
}

export function useExamTimer({
  durationMinutes,
  startedAt,
  isPaused = false,
  onTimeUp,
  onTick,
}: UseExamTimerOptions) {
  const computeRemaining = () => {
    const totalSeconds = Math.max(1, durationMinutes * 60)
    if (!startedAt) return totalSeconds
    const elapsed = Math.floor((Date.now() - startedAt) / 1000)
    return Math.max(0, totalSeconds - elapsed)
  }

  const [secondsLeft, setSecondsLeft] = useState<number>(computeRemaining)
  const isTimeUpTriggered = useRef(false)
  const onTimeUpRef = useRef(onTimeUp)
  const onTickRef = useRef(onTick)

  onTimeUpRef.current = onTimeUp
  onTickRef.current = onTick

  useEffect(() => {
    const remaining = computeRemaining()
    setSecondsLeft(remaining)
    isTimeUpTriggered.current = false
  }, [durationMinutes, startedAt])

  useEffect(() => {
    if (isPaused) return

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isPaused])

  useEffect(() => {
    onTickRef.current?.(secondsLeft)

    if (secondsLeft === 0 && !isTimeUpTriggered.current) {
      isTimeUpTriggered.current = true
      onTimeUpRef.current()
    }
  }, [secondsLeft])

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  const isCritical = secondsLeft <= 60 && secondsLeft > 0
  const isWarning = secondsLeft <= 300 && secondsLeft > 60

  return {
    secondsLeft,
    formattedTime,
    isCritical,
    isWarning,
  }
}

