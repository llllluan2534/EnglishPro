'use client'

import { useState, useCallback } from 'react'
import { LessonContent, Vocabulary } from '@prisma/client'
import MultipleChoice from './MultipleChoice'
import FlashcardSetBlock from './FlashcardSetBlock'
import { cn } from '@/lib/utils'
import { ChevronRight, ChevronLeft, CheckCircle2, BookOpen, Volume2, Headphones } from 'lucide-react'

interface LessonViewerProps {
  contents: LessonContent[]
  vocabularies?: Vocabulary[]
  onComplete: (score?: number) => void
  prevLessonId?: string
  nextLessonId?: string
  topicId?: string
}

export default function LessonViewer({
  contents,
  vocabularies,
  onComplete,
  prevLessonId,
  nextLessonId,
  topicId,
}: LessonViewerProps) {
  const [currentPage, setCurrentPage] = useState(0)
  const [answers, setAnswers] = useState<Record<string, boolean>>({})

  // 1. Phân loại blocks: Gộp phần Audio, Text (bài đọc), Video, Ảnh và Từ vựng vào chung 1 trang học liệu
  const audioBlocks = contents.filter((b) => b.type === 'audio')
  const textBlocks = contents.filter((b) => b.type === 'text')
  const mediaBlocks = contents.filter((b) => ['video', 'image'].includes(b.type))
  const quizBlocks = contents.filter((b) => ['multiple_choice', 'flashcard_set'].includes(b.type))

  const hasStudyMaterial =
    audioBlocks.length > 0 ||
    textBlocks.length > 0 ||
    mediaBlocks.length > 0 ||
    (vocabularies && vocabularies.length > 0)

  // Danh sách các trang:
  // - Trang 0 (Study Page): Toàn bộ Audio bài nghe + Văn bản bài đọc / bảng biểu + Video + Từ vựng nằm CHUNG 1 TRANG
  // - Các trang sau (nếu có): Từng câu hỏi trắc nghiệm kiểm tra
  type PageItem = { type: 'study' } | { type: 'quiz'; block: LessonContent; quizIndex: number }
  const pages: PageItem[] = []

  if (hasStudyMaterial || contents.length === 0) {
    pages.push({ type: 'study' })
  }
  quizBlocks.forEach((block, idx) => {
    pages.push({ type: 'quiz', block, quizIndex: idx })
  })

  const totalPages = Math.max(1, pages.length)
  const isLastPage = currentPage >= totalPages - 1
  const currentPageItem = pages[currentPage] || pages[0]

  const playAudio = useCallback((word: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(word)
      utterance.lang = 'en-US'
      utterance.rate = 0.9
      window.speechSynthesis.speak(utterance)
    }
  }, [])

  const handleNext = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage((c) => c + 1)
      window.scrollTo(0, 0)
    } else {
      let score = undefined
      const answeredKeys = Object.keys(answers)
      if (answeredKeys.length > 0) {
        const correctAnswers = Object.values(answers).filter(Boolean).length
        score = (correctAnswers / answeredKeys.length) * 100
      }
      onComplete(score)
    }
  }

  const handlePrev = () => {
    if (currentPage > 0) {
      setCurrentPage((c) => c - 1)
      window.scrollTo(0, 0)
    } else if (prevLessonId && topicId) {
      window.location.href = `/learn/${topicId}/${prevLessonId}`
    }
  }

  const handleNextLesson = () => {
    if (nextLessonId && topicId) {
      window.location.href = `/learn/${topicId}/${nextLessonId}`
    }
  }

  const canGoPrev = currentPage > 0 || !!prevLessonId
  const canGoNext = !isLastPage || !!nextLessonId

  const renderSingleBlock = (block: LessonContent) => {
    const data = block.content as any

    switch (block.type) {
      case 'text':
        return (
          <div
            key={block.id}
            className="prose prose-blue max-w-none text-gray-700 leading-relaxed prose-table:border-collapse prose-table:w-full prose-table:my-4 prose-table:border-2 prose-table:border-[#1D2B4F] prose-table:bg-[#FFFDF7] prose-table:shadow-[4px_4px_0_#1D2B4F] prose-th:bg-[#1D2B4F] prose-th:text-[#FBF6EC] prose-th:font-mono prose-th:font-bold prose-th:text-xs prose-th:uppercase prose-th:tracking-wider prose-th:p-3 prose-th:border prose-th:border-[#3A4A72] prose-th:text-left prose-td:border prose-td:border-[#D8CDAE] prose-td:p-3 prose-td:text-sm prose-td:text-[#1D2B4F]"
            dangerouslySetInnerHTML={{ __html: data.html }}
          />
        )
      case 'audio': {
        const audioIdx = audioBlocks.findIndex((b) => b.id === block.id)
        const hasMultiple = audioBlocks.length > 1
        const audioTitle = data.title || (hasMultiple ? `Bài nghe ${audioIdx + 1}` : 'Bài nghe (Audio)')
        const audioDesc = data.description || 'Bấm phát để vừa nghe vừa theo dõi bài đọc bên dưới'

        return (
          <div
            key={block.id}
            className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] p-5 mb-6 animate-in fade-in"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-2 border-b-2 border-dashed border-[#E7DEC9]">
              <div className="flex items-center gap-2">
                {hasMultiple && (
                  <span className="px-2 py-0.5 bg-[#1D2B4F] text-[#FBF6EC] font-mono text-[10px] font-bold uppercase tracking-wider">
                    Audio {String(audioIdx + 1).padStart(2, '0')}
                  </span>
                )}
                <h3 className="font-mono font-bold text-[#1D2B4F] text-sm flex items-center gap-2">
                  <Headphones size={18} className="text-[#C1432E]" />
                  <span>{audioTitle}</span>
                </h3>
              </div>
              {audioDesc && (
                <span className="text-[11px] font-mono text-[#6B7A94]">
                  {audioDesc}
                </span>
              )}
            </div>
            <audio controls className="w-full">
              <source src={data.url} type="audio/mpeg" />
              Trình duyệt của bạn không hỗ trợ thẻ audio.
            </audio>
            {data.transcript && (
              <div className="mt-3 pt-3 border-t border-dashed border-[#E7DEC9] text-sm text-[#6B7A94] italic font-serif">
                <strong>Transcript: </strong> {data.transcript}
              </div>
            )}
          </div>
        )
      }
      case 'image':
        return (
          <div key={block.id} className="space-y-3 mb-8">
            <img
              src={data.url}
              alt={data.caption || 'Lesson image'}
              className="rounded-[2rem] border-4 border-white shadow-xl w-full object-cover"
            />
            {data.caption && (
              <p className="text-center text-sm font-medium text-gray-400 italic">{data.caption}</p>
            )}
          </div>
        )
      case 'video':
        return (
          <div key={block.id} className="aspect-video rounded-[2.5rem] overflow-hidden border-8 border-white shadow-2xl bg-black mb-8">
            <iframe
              src={data.url}
              className="w-full h-full"
              allowFullScreen
              title="Lesson Video"
            />
          </div>
        )
      case 'multiple_choice':
        return (
          <MultipleChoice
            key={block.id}
            questionText={data.question}
            options={data.options}
            explanation={data.explanation}
            onAnswer={(isCorrect) => {
              setAnswers((prev) => ({ ...prev, [block.id]: isCorrect }))
            }}
          />
        )
      case 'flashcard_set':
        return <FlashcardSetBlock key={block.id} cards={data.cards} />
      default:
        return (
          <div key={block.id} className="p-4 bg-orange-50 text-orange-600 rounded-2xl border border-orange-100 font-medium">
            Định dạng nội dung [{block.type}] chưa hỗ trợ.
          </div>
        )
    }
  }

  const progress = ((currentPage + 1) / totalPages) * 100

  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-12">
      {/* Progress Bar (Chỉ hiện khi bài học có nhiều trang câu hỏi trắc nghiệm) */}
      {totalPages > 1 && (
        <div className="sticky top-6 z-10">
          <div className="bg-[#FFFDF7] p-4 border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F]">
            <div className="flex justify-between text-[11px] font-bold uppercase tracking-[0.15em] text-[#C1432E] mb-3 font-mono">
              <span>
                {currentPageItem.type === 'study' ? 'Phần 1: Bài giảng & Học liệu' : `Câu hỏi trắc nghiệm ${currentPageItem.quizIndex + 1}/${quizBlocks.length}`}
              </span>
              <span>
                Trang {currentPage + 1}/{totalPages} ({Math.round(progress)}%)
              </span>
            </div>
            <div className="h-2 w-full bg-[#FBF6EC] border border-[#1D2B4F] overflow-hidden">
              <div
                className="h-full bg-[#1D2B4F] transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
        {currentPageItem.type === 'study' ? (
          // TRANG HỌC LIỆU CHUNG: Audio ở đầu, Bài đọc text ngay bên dưới, Video/Ảnh và Từ vựng trên CÙNG 1 TRANG
          <div className="space-y-6">
            {/* 1. Khung nghe Audio ở đầu trang */}
            {audioBlocks.map((block) => renderSingleBlock(block))}

            {/* 2. Văn bản bài đọc, bảng biểu, lý thuyết */}
            {textBlocks.map((block) => renderSingleBlock(block))}

            {/* 3. Video / Ảnh minh họa bổ trợ (nếu có) */}
            {mediaBlocks.map((block) => renderSingleBlock(block))}

            {/* 4. Khối Tổng hợp Từ vựng trọng tâm của bài học */}
            {vocabularies && vocabularies.length > 0 && (
              <div className="pt-8 border-t-2 border-dashed border-[#D8CDAE] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
                  <div>
                    <h3
                      className="text-2xl font-bold text-[#1D2B4F] flex items-center gap-2.5"
                      style={{ fontFamily: "'Fraunces', serif" }}
                    >
                      <BookOpen size={24} className="text-[#C1432E]" />
                      Tổng hợp Từ vựng trọng tâm ({vocabularies.length} từ)
                    </h3>
                    <p className="text-xs text-[#6B7A94] mt-1 font-mono">
                      Bấm vào biểu tượng loa để nghe phát âm chuẩn tiếng Anh
                    </p>
                  </div>
                  {topicId && (
                    <a
                      href={`/flashcards?topicId=${topicId}`}
                      className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#FFFDF7] border-2 border-[#1D2B4F] text-xs font-mono font-bold text-[#1D2B4F] shadow-[3px_3px_0_#C1432E] hover:bg-[#FBF6EC] hover:translate-x-0.5 hover:translate-y-0.5 transition-all w-fit shrink-0"
                    >
                      <span>Ôn thẻ Flashcard</span>
                      <span className="text-[#C1432E] font-bold">&rarr;</span>
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {vocabularies.map((vocab, vIdx) => (
                    <div
                      key={vocab.id || vIdx}
                      className="p-4 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="w-5 h-5 flex items-center justify-center bg-[#1D2B4F] text-white text-[10px] font-mono font-bold shrink-0">
                            {vIdx + 1}
                          </span>
                          <strong
                            className="text-base font-bold text-[#1D2B4F] tracking-wide"
                            style={{ fontFamily: "'Fraunces', serif" }}
                          >
                            {vocab.word}
                          </strong>
                          {vocab.partOfSpeech && (
                            <span className="text-[#1D2B4F] text-[10px] font-mono font-bold uppercase bg-[#E7DEC9] px-1.5 py-0.5 border border-[#1D2B4F]">
                              {vocab.partOfSpeech}
                            </span>
                          )}
                        </div>

                        {/* Nút nghe phát âm */}
                        <button
                          type="button"
                          onClick={() => playAudio(vocab.word)}
                          className="p-1.5 rounded-full bg-[#FBF6EC] border border-[#1D2B4F] text-[#1D2B4F] hover:bg-[#C1432E] hover:text-white transition-all shadow-[1px_1px_0_#1D2B4F] cursor-pointer shrink-0"
                          title="Nghe phát âm chuẩn (US)"
                          aria-label={`Phát âm từ ${vocab.word}`}
                        >
                          <Volume2 size={14} />
                        </button>
                      </div>

                      {vocab.pronunciation && (
                        <div className="text-[#C1432E] font-mono font-bold text-[11px] bg-[#FDF0ED] px-2 py-0.5 border border-[#C1432E]/30 w-fit">
                          {vocab.pronunciation}
                        </div>
                      )}

                      <div className="text-[#1D2B4F] font-medium text-xs pt-1">
                        <span className="text-[#6B7A94] font-mono mr-1.5">Nghĩa:</span>
                        <span className="font-semibold">{vocab.definition}</span>
                      </div>

                      {vocab.example && (
                        <div className="text-[11px] text-[#6B7A94] italic bg-[#FBF6EC] p-2.5 border-l-2 border-[#C1432E] mt-1.5 font-serif">
                          &ldquo;{vocab.example}&rdquo;
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          // TRANG CÂU HỎI TRẮC NGHIỆM
          renderSingleBlock(currentPageItem.block)
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-[34px] border-t border-[#E7DEC9]">
        <div className="flex items-center gap-4">
          <button
            onClick={handlePrev}
            disabled={!canGoPrev}
            className="h-[52px] md:h-[60px] px-6 md:px-8 flex items-center justify-center gap-2 border-2 border-[#1D2B4F] text-[#1D2B4F] bg-[#FFFDF7] hover:bg-[#FBF6EC] disabled:opacity-40 disabled:pointer-events-none transition-all shadow-[2px_2px_0_#1D2B4F] font-bold uppercase text-xs md:text-sm tracking-widest font-mono"
          >
            <ChevronLeft size={16} />
            {currentPage > 0 ? 'Quay lại học liệu' : 'Bài trước'}
          </button>

          {!isLastPage && (
            <button
              onClick={handleNext}
              className="h-[52px] md:h-[60px] px-6 md:px-8 flex items-center justify-center gap-2 border-2 border-[#1D2B4F] text-[#1D2B4F] bg-[#FFFDF7] hover:bg-[#FBF6EC] transition-all shadow-[2px_2px_0_#1D2B4F] font-bold uppercase text-xs md:text-sm tracking-widest font-mono"
            >
              Làm trắc nghiệm
              <ChevronRight size={16} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          {isLastPage && (
            <button
              onClick={() => {
                let score = undefined
                const answeredKeys = Object.keys(answers)
                if (answeredKeys.length > 0) {
                  const correctAnswers = Object.values(answers).filter(Boolean).length
                  score = (correctAnswers / answeredKeys.length) * 100
                }
                onComplete(score)
              }}
              className="h-[52px] md:h-[60px] px-6 md:px-8 flex items-center justify-center gap-3 font-bold uppercase text-xs md:text-sm tracking-widest font-mono transition-all border-2 border-[#1D2B4F] bg-[#C1432E] text-white hover:bg-[#A53826] shadow-[3px_3px_0_#1D2B4F]"
            >
              <CheckCircle2 size={16} />
              Hoàn thành bài học
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
