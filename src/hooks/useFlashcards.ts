'use client'

import { useState, useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export interface FlashcardVocabulary {
  id: string
  word: string
  pronunciation?: string | null
  partOfSpeech?: string | null
  definition: string
  example?: string | null
  imageUrl?: string | null
  audioUrl?: string | null
  topic?: {
    grade?: number
    title?: string
  } | null
}

export interface DueFlashcardItem {
  id: string
  userId: string
  vocabularyId: string
  vocabulary: FlashcardVocabulary
  repetition?: number
  repetitions?: number
  interval: number
  easeFactor: number
  nextReviewAt: string | Date
}

export function useFlashcards(topicId?: string, limit = 20) {
  const queryClient = useQueryClient()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [sessionStats, setSessionStats] = useState({ correct: 0, total: 0 })
  const [isRevealed, setIsRevealed] = useState(false)
  const [typedWord, setTypedWord] = useState('')

  const playPronunciation = useCallback((word: string, audioUrl?: string | null) => {
    if (typeof window === 'undefined') return

    if (audioUrl) {
      const audio = new Audio(audioUrl)
      audio.play().catch(() => {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel()
          const utterance = new SpeechSynthesisUtterance(word)
          utterance.lang = 'en-US'
          utterance.rate = 0.9
          window.speechSynthesis.speak(utterance)
        }
      })
      return
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(word)
      utterance.lang = 'en-US'
      utterance.rate = 0.9
      window.speechSynthesis.speak(utterance)
    }
  }, [])

  const { data, isLoading, isError, refetch } = useQuery<{
    cards: DueFlashcardItem[]
    total: number
  }>({
    queryKey: ['flashcards-due', topicId, limit],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: String(limit) })
      if (topicId) params.set('topicId', topicId)
      const res = await fetch(`/api/flashcards/due?${params}`)
      if (!res.ok) {
        throw new Error('Không thể tải danh sách flashcard')
      }
      return res.json()
    },
  })

  const reviewMutation = useMutation({
    mutationFn: async ({
      vocabularyId,
      quality,
    }: {
      vocabularyId: string
      quality: number
    }) => {
      const res = await fetch('/api/flashcards/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vocabularyId, quality }),
      })
      if (!res.ok) {
        throw new Error('Không thể lưu kết quả ôn tập')
      }
      return res.json()
    },
    onSuccess: (_, { quality }) => {
      setSessionStats((prev) => ({
        correct: quality >= 3 ? prev.correct + 1 : prev.correct,
        total: prev.total + 1,
      }))
      setCurrentIndex((prev) => prev + 1)
      setIsRevealed(false)
      setTypedWord('')
    },
  })

  const cards = data?.cards ?? []
  const currentCard = cards[currentIndex]
  const isDone = !isLoading && cards.length > 0 && currentIndex >= cards.length

  const handleRate = useCallback(
    (quality: number) => {
      if (!currentCard) return
      reviewMutation.mutate({
        vocabularyId: currentCard.vocabularyId,
        quality,
      })
    },
    [currentCard, reviewMutation]
  )

  const handleRestart = useCallback(() => {
    setCurrentIndex(0)
    setSessionStats({ correct: 0, total: 0 })
    setIsRevealed(false)
    setTypedWord('')
    queryClient.invalidateQueries({ queryKey: ['flashcards-due', topicId] })
  }, [queryClient, topicId])

  return {
    cards,
    currentCard,
    currentIndex,
    sessionStats,
    isRevealed,
    setIsRevealed,
    typedWord,
    setTypedWord,
    isLoading,
    isError,
    isDone,
    isSubmitting: reviewMutation.isPending,
    playPronunciation,
    handleRate,
    handleRestart,
    refetch,
  }
}

