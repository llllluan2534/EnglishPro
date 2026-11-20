'use client'

import { useState, useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, RotateCcw, Loader2, Volume2, Sparkles, AlertCircle, ArrowRight } from 'lucide-react'

interface FlashCardDeckProps {
  topicId?: string
}

export default function FlashCardDeck({ topicId }: FlashCardDeckProps) {
  const queryClient = useQueryClient()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [sessionStats, setSessionStats] = useState({ correct: 0, total: 0 })
  const [isRevealed, setIsRevealed] = useState(false)
  const [typedWord, setTypedWord] = useState('')

  const playPronunciation = useCallback((word: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(word)
      utterance.lang = 'en-US'
      utterance.rate = 0.9
      window.speechSynthesis.speak(utterance)
    }
  }, [])

  const { data, isLoading } = useQuery({
    queryKey: ['flashcards-due', topicId],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: '20' })
      if (topicId) params.set('topicId', topicId)
      const res = await fetch(`/api/flashcards/due?${params}`)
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
  const isDone = !isLoading && currentIndex >= cards.length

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

  const handleRestart = () => {
    setCurrentIndex(0)
    setSessionStats({ correct: 0, total: 0 })
    setIsRevealed(false)
    setTypedWord('')
    queryClient.invalidateQueries({ queryKey: ['flashcards-due', topicId] })
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-[#1D2B4F]">
        <Loader2 className="animate-spin mb-4 text-[#C1432E]" size={42} />
        <p className="font-bold font-mono text-sm tracking-wider uppercase">Đang tải bộ thẻ...</p>
      </div>
    )
  }

  if (cards.length === 0) {
    return (
      <div className="text-center py-16 bg-[#FFFDF7] border-2 border-dashed border-[#1D2B4F] shadow-[6px_6px_0_#E7DEC9] px-6 max-w-lg w-full mb-12 mx-auto">
        <div className="w-16 h-16 bg-[#DCE9E3] border-2 border-[#4C7A6B] flex items-center justify-center mx-auto mb-4 shadow-[2px_2px_0_#1D2B4F]">
          <CheckCircle2 className="text-[#4C7A6B]" size={32} />
        </div>
        <h2 className="text-2xl font-bold font-serif text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
          Đã hoàn thành ôn tập!
        </h2>
        <p className="text-[#6B7A94] mt-2 text-sm max-w-xs mx-auto">
          Bạn đã hoàn thành toàn bộ thẻ ôn tập hiện tại. Hệ thống sẽ tự động lên lịch nhắc lại cho phiên sau!
        </p>
      </div>
    )
  }

  if (isDone) {
    const accuracy =
      sessionStats.total > 0
        ? Math.round((sessionStats.correct / sessionStats.total) * 100)
        : 0
    return (
      <div className="text-center py-12 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[6px_6px_0_#1D2B4F] px-8 max-w-md w-full mx-auto relative mb-12">
        <div className="w-16 h-16 bg-[#FBF6EC] border-2 border-[#1D2B4F] shadow-[2px_2px_0_#C1432E] flex items-center justify-center mx-auto mb-5">
          <Sparkles className="text-[#C1432E]" size={30} />
        </div>
        <h2 className="text-3xl font-bold text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
          Xuất sắc!
        </h2>
        <p className="text-[#6B7A94] mt-2 text-sm">Bạn đã hoàn thành phiên ôn tập flashcard này.</p>

        <div className="grid grid-cols-2 gap-3 mt-8">
          <div className="border-2 border-[#1D2B4F] bg-[#FFFDF7] p-4 shadow-[2px_2px_0_#1D2B4F]">
            <p className="text-3xl font-bold text-[#1D2B4F] font-mono">{accuracy}%</p>
            <p className="text-[11px] text-[#6B7A94] font-mono font-bold tracking-wider mt-1 uppercase">Độ chính xác</p>
          </div>
          <div className="border-2 border-[#1D2B4F] bg-[#FFFDF7] p-4 shadow-[2px_2px_0_#1D2B4F]">
            <p className="text-3xl font-bold text-[#4C7A6B] font-mono">{sessionStats.correct}/{cards.length}</p>
            <p className="text-[11px] text-[#6B7A94] font-mono font-bold tracking-wider mt-1 uppercase">Từ nhớ tốt</p>
          </div>
        </div>

        <button
          onClick={handleRestart}
          className="mt-8 flex items-center justify-center gap-2 w-full py-3.5 bg-[#1D2B4F] text-white font-mono font-bold text-xs uppercase tracking-wider border-2 border-[#1D2B4F] shadow-[4px_4px_0_#C1432E] hover:bg-[#2A3C6B] hover:translate-x-0.5 hover:translate-y-0.5 transition-all cursor-pointer"
        >
          <RotateCcw size={16} />
          <span>ÔN LẠI BỘ THẺ NÀY</span>
        </button>
      </div>
    )
  }

  const isAnswerCorrect =
    typedWord.toLowerCase().trim() === currentCard.vocabulary.word.toLowerCase().trim()

  return (
    <div className="flex flex-col items-center mb-14 w-full">
      {/* Progress Ticket bar */}
      <div className="w-full max-w-[560px] flex items-center justify-between pb-3 mb-5 border-b border-dashed border-[#D8CDAE] text-xs font-mono font-bold text-[#6B7A94]">
        <div className="flex items-center gap-2">
          <span className="text-[#1D2B4F]">THẺ</span>
          <span className="px-2 py-0.5 bg-[#1D2B4F] text-white text-[11px]">
            {String(currentIndex + 1).padStart(2, '0')} / {cards.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-28 sm:w-40 h-2.5 bg-[#E7DEC9] border border-[#1D2B4F] overflow-hidden">
            <div
              className="h-full bg-[#4C7A6B] transition-all duration-300"
              style={{ width: `${Math.round(((currentIndex) / cards.length) * 100)}%` }}
            />
          </div>
          <span className="text-[#4C7A6B]">
            {sessionStats.correct} đúng
          </span>
        </div>
      </div>

      {/* Card */}
      <div className="w-full max-w-[560px] bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] p-6 sm:p-8 flex flex-col justify-between min-h-[320px] mb-6">
        {/* Card Header */}
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-dashed border-[#E7DEC9]">
            <span
              className="px-2.5 py-0.5 text-xs font-mono font-bold bg-[#FBF6EC] text-[#1D2B4F] border border-[#1D2B4F]"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              {String(currentIndex + 1).padStart(2, '0')}/{cards.length}
            </span>

            <span
              className="text-[11px] font-mono tracking-widest text-[#6B7A94] uppercase font-bold"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              ÔN TẬP TỪ VỰNG
            </span>

            {currentCard.vocabulary.topic?.grade ? (
              <span
                className="px-2.5 py-0.5 text-xs font-mono font-bold bg-[#1D2B4F] text-white"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                LỚP {currentCard.vocabulary.topic.grade}
              </span>
            ) : (
              <span className="w-12" />
            )}
          </div>

          {/* Card Body */}
          <div className="text-center my-auto py-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#6B7A94] font-bold block mb-1">
              Định nghĩa / Nghĩa tiếng Việt
            </span>
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#1D2B4F] leading-snug mb-5"
              style={{ fontFamily: "'Fraunces', serif" }}
            >
              {currentCard.vocabulary.definition}
            </h2>

            {isRevealed ? (
              <div className="space-y-4 pt-2">
                {/* Từ tiếng Anh & Phát âm */}
                <div className="flex items-center justify-center gap-3">
                  <span
                    className="text-3xl sm:text-4xl font-bold text-[#C1432E] tracking-wide"
                    style={{ fontFamily: "'Fraunces', serif" }}
                  >
                    {currentCard.vocabulary.word}
                  </span>
                  <button
                    type="button"
                    onClick={() => playPronunciation(currentCard.vocabulary.word)}
                    className="w-10 h-10 border-2 border-[#1D2B4F] bg-[#FFFDF7] hover:bg-[#FBF6EC] flex items-center justify-center shadow-[2px_2px_0_#1D2B4F] active:translate-x-0.5 active:translate-y-0.5 transition-all cursor-pointer"
                    title="Nghe phát âm"
                  >
                    <Volume2 size={20} className="text-[#C1432E]" />
                  </button>
                </div>

                {/* Phiên âm IPA */}
                {currentCard.vocabulary.pronunciation && (
                  <div
                    className="text-sm sm:text-base font-mono text-[#6B7A94]"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {currentCard.vocabulary.pronunciation}
                  </div>
                )}

                {/* Hộp so sánh đáp án */}
                <div
                  className={`p-3 border-2 font-mono text-xs text-left mt-4 ${
                    isAnswerCorrect
                      ? 'bg-[#DCE9E3] border-[#4C7A6B] text-[#2E5A4C]'
                      : 'bg-[#FBEAE8] border-[#C1432E] text-[#9A2D1B]'
                  }`}
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  <div className="flex items-center gap-1.5 font-bold mb-1">
                    {isAnswerCorrect ? (
                      <>
                        <CheckCircle2 size={14} className="text-[#4C7A6B]" />
                        <span>CHÍNH XÁC:</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle size={14} className="text-[#C1432E]" />
                        <span>CẦN LƯU Ý:</span>
                      </>
                    )}
                  </div>
                  <div>
                    Bạn đã nhập: <b className="text-sm underline">{typedWord || '(để trống)'}</b>
                  </div>
                  {!isAnswerCorrect && (
                    <div className="mt-1 text-[#1D2B4F]">
                      Đáp án chuẩn: <b className="text-sm font-bold">{currentCard.vocabulary.word}</b>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (typedWord.trim()) {
                    setIsRevealed(true)
                    playPronunciation(currentCard.vocabulary.word)
                  }
                }}
                className="flex flex-col items-center gap-3 w-full max-w-[420px] mx-auto mt-2"
              >
                <input
                  type="text"
                  value={typedWord}
                  onChange={(e) => setTypedWord(e.target.value)}
                  placeholder="Nhập từ vựng tiếng Anh..."
                  autoFocus
                  className="w-full px-4 py-3 text-base sm:text-lg font-mono font-bold text-center border-2 border-[#1D2B4F] bg-[#FFFDF7] text-[#1D2B4F] placeholder:text-[#A0AEC0] placeholder:font-normal placeholder:text-sm shadow-[2px_2px_0_#D8CDAE] focus:shadow-[3px_3px_0_#1D2B4F] focus:outline-none transition-all"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                />

                <button
                  type="submit"
                  disabled={!typedWord.trim()}
                  className="inline-flex items-center justify-center gap-2 px-8 py-2.5 bg-[#1D2B4F] text-white font-mono font-bold text-xs uppercase tracking-wider border-2 border-[#1D2B4F] shadow-[3px_3px_0_#C1432E] hover:bg-[#2A3C6B] hover:translate-x-0.5 hover:translate-y-0.5 active:translate-x-1 active:translate-y-1 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  <span>Kiểm tra</span>
                  <ArrowRight size={13} />
                </button>
              </form>
            )}
          </div>
        </div>

      {/* Hàng nút đánh giá (Rating Buttons) */}
      <div
        className={`flex flex-wrap items-center justify-center gap-3 w-full max-w-[560px] transition-all duration-300 ${
          isRevealed ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none select-none'
        }`}
      >
        <button
          type="button"
          onClick={() => handleRate(1)}
          disabled={reviewMutation.isPending}
          className="flex-1 min-w-[120px] py-2.5 px-3 bg-[#FFFDF7] text-[#C1432E] text-xs font-mono font-bold border-2 border-[#C1432E] shadow-[2px_2px_0_#C1432E] hover:bg-[#C1432E] hover:text-white transition-all cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          ↺ Khó &middot; Lại
        </button>

        <button
          type="button"
          onClick={() => handleRate(3)}
          disabled={reviewMutation.isPending}
          className="flex-1 min-w-[120px] py-2.5 px-3 bg-[#FFFDF7] text-[#D97706] text-xs font-mono font-bold border-2 border-[#D97706] shadow-[2px_2px_0_#D97706] hover:bg-[#D97706] hover:text-white transition-all cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          ⚡ Tạm ổn
        </button>

        <button
          type="button"
          onClick={() => handleRate(5)}
          disabled={reviewMutation.isPending}
          className="flex-1 min-w-[120px] py-2.5 px-3 bg-[#4C7A6B] text-white text-xs font-mono font-bold border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#3D6357] transition-all cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
        >
          ✓ Dễ &middot; Nhớ rồi
        </button>
      </div>
    </div>
  )
}
