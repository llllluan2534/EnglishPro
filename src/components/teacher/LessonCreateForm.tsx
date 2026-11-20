'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import AudioUploader from '@/components/teacher/AudioUploader'
import { 
  BookOpen, Save, Eye, Music, Globe,
  CheckCircle2, Loader2, Sparkles, Mic, FileText,
  AlertCircle, HelpCircle, Layers, ArrowLeft, Video,
  Clock, Hash, FolderTree, Check, Plus, Trash2, Volume2,
  Wifi, WifiOff, RotateCcw, Pin
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { sanitizeTableHtml } from '@/lib/sanitizeTableHtml'

// TipTap Editor client-side only
const RichTextEditor = dynamic(() => import('@/components/teacher/RichTextEditor'), {
  ssr: false,
  loading: () => (
    <div className="border-2 border-[#1D2B4F] bg-[#FFFDF7] shadow-[4px_4px_0_#1D2B4F] flex flex-col items-center justify-center p-12 gap-3" style={{ minHeight: 320 }}>
      <Loader2 className="animate-spin text-[#C1432E]" size={30} />
      <span className="font-mono text-xs text-[#6B7A94] uppercase tracking-wider">Đang tải trình soạn thảo văn bản...</span>
    </div>
  ),
})

export type SkillType = 'READING' | 'LISTENING' | 'WRITING' | 'SPEAKING' | 'GRAMMAR' | 'VOCABULARY'
export type DifficultyType = 'EASY' | 'MEDIUM' | 'HARD'

export interface VocabularyItem {
  id?: string
  word: string
  pronunciation?: string
  partOfSpeech?: string
  definition: string
  example?: string
}

export interface TopicOption {
  id: string
  title: string
  grade: number
}

export interface FormData {
  topicName: string
  topicGrade: number
  title: string
  description: string
  skill: SkillType
  difficulty: DifficultyType
  order: number
  duration: number
  htmlContent: string
  audioUrl: string | null
  videoUrl: string
}

export interface LessonAudioItem {
  id?: string
  url: string
  title: string
  description?: string
  transcript?: string
}

export interface InitialLessonData {
  id: string
  title: string
  description?: string | null
  skill: SkillType
  difficulty: DifficultyType
  order: number
  duration?: number | null
  htmlContent: string
  audioUrl?: string | null
  audios?: LessonAudioItem[]
  videoUrl?: string
  status?: string
  vocabularies?: VocabularyItem[]
}

const SKILLS: { id: SkillType; label: string; en: string; icon: React.ReactNode; color: string; desc: string }[] = [
  { id: 'READING',    label: 'Kỹ năng Đọc',   en: 'Reading',    icon: <BookOpen size={16} />,  color: '#1D2B4F', desc: 'Bài đọc, đoạn văn hiểu, từ vựng theo ngữ cảnh' },
  { id: 'LISTENING',  label: 'Kỹ năng Nghe',  en: 'Listening',  icon: <Music size={16} />,     color: '#6B46C1', desc: 'Hội thoại, audio đính kèm, script bài nghe' },
  { id: 'SPEAKING',   label: 'Kỹ năng Nói',   en: 'Speaking',   icon: <Mic size={16} />,       color: '#059669', desc: 'Luyện phát âm, ngữ điệu, mẫu câu giao tiếp' },
  { id: 'WRITING',    label: 'Kỹ năng Viết',  en: 'Writing',    icon: <Globe size={16} />,     color: '#2563EB', desc: 'Viết luận, viết lại câu, cấu trúc diễn đạt' },
  { id: 'GRAMMAR',    label: 'Ngữ pháp',      en: 'Grammar',    icon: <FileText size={16} />,  color: '#C1432E', desc: 'Quy tắc ngữ pháp, công thức và ví dụ minh họa' },
  { id: 'VOCABULARY', label: 'Từ vựng',       en: 'Vocabulary', icon: <Layers size={16} />,    color: '#D97706', desc: 'Chủ đề từ mới, collocations, phrasal verbs' },
]

const DIFFICULTIES: { id: DifficultyType; label: string; desc: string; badge: string }[] = [
  { id: 'EASY',   label: 'Dễ (Cơ bản)',      desc: 'Học sinh nắm kiến thức nền tảng',     badge: 'bg-[#DCE9E3] text-[#4C7A6B] border-[#4C7A6B]' },
  { id: 'MEDIUM', label: 'Trung bình (Vận dụng)', desc: 'Mức độ tiêu chuẩn đề thi phổ thông', badge: 'bg-[#FEF3C7] text-[#D97706] border-[#D97706]' },
  { id: 'HARD',   label: 'Khó (Nâng cao)',    desc: 'Phân loại học sinh giỏi, câu hỏi bẫy', badge: 'bg-[#F3DAD3] text-[#C1432E] border-[#C1432E]' },
]

export interface HighSchoolSection {
  num: string
  name: string
  skill: SkillType
  order: number
  desc: string
}

export const HIGH_SCHOOL_SECTIONS: HighSchoolSection[] = [
  { num: 'I',    name: 'Getting Started',             skill: 'LISTENING', order: 1, desc: 'Hội thoại nhập môn, mở đầu chủ đề Unit' },
  { num: 'II',   name: 'Language',                    skill: 'GRAMMAR',   order: 2, desc: 'Phát âm (Pronunciation), Từ vựng & Ngữ pháp' },
  { num: 'III',  name: 'Reading',                     skill: 'READING',   order: 3, desc: 'Đọc hiểu chuyên sâu theo chủ đề' },
  { num: 'IV',   name: 'Speaking',                    skill: 'SPEAKING',  order: 4, desc: 'Thực hành nói, trao đổi quan điểm & thuyết trình' },
  { num: 'V',    name: 'Listening',                   skill: 'LISTENING', order: 5, desc: 'Nghe hiểu hội thoại, bài phỏng vấn & tin tức' },
  { num: 'VI',   name: 'Writing',                     skill: 'WRITING',   order: 6, desc: 'Rèn luyện kỹ năng viết đoạn văn/bài luận' },
  { num: 'VII',  name: 'Communication and Culture',  skill: 'READING',   order: 7, desc: 'Giao tiếp thực tế và kiến thức văn hóa (CLIL)' },
  { num: 'VIII', name: 'Looking Back',                skill: 'GRAMMAR',   order: 8, desc: 'Ôn tập, củng cố ngữ pháp và từ vựng Unit' },
  { num: 'IX',   name: 'Project',                     skill: 'WRITING',   order: 9, desc: 'Dự án học tập thực tế & làm việc nhóm' },
]

export default function LessonCreateForm({
  topicId: initialTopicId,
  availableTopics = [],
  initialLesson,
}: {
  topicId: string
  availableTopics?: TopicOption[]
  initialLesson?: InitialLessonData
}) {
  const router = useRouter()
  const isEditMode = Boolean(initialLesson?.id)

  const defaultTopic = availableTopics.find(t => t.id === initialTopicId)

  const [form, setForm] = useState<FormData>({
    topicName: defaultTopic ? defaultTopic.title : '',
    topicGrade: defaultTopic ? defaultTopic.grade : 10,
    title: initialLesson?.title || '',
    description: initialLesson?.description || '',
    skill: initialLesson?.skill || 'READING',
    difficulty: initialLesson?.difficulty || 'MEDIUM',
    order: initialLesson?.order || 1,
    duration: initialLesson?.duration || 45,
    htmlContent: initialLesson?.htmlContent || '',
    audioUrl: initialLesson?.audioUrl || null,
    videoUrl: initialLesson?.videoUrl || '',
  })

  // Danh sách nhiều file âm thanh cho từng phần học (Activity 1, Activity 2...)
  const [audios, setAudios] = useState<LessonAudioItem[]>(() => {
    if (initialLesson?.audios && initialLesson.audios.length > 0) {
      return initialLesson.audios
    }
    if (initialLesson?.audioUrl) {
      return [
        {
          url: initialLesson.audioUrl,
          title: 'Bài nghe chính (Audio)',
          description: 'Bấm phát để vừa nghe vừa theo dõi bài đọc',
          transcript: '',
        },
      ]
    }
    return []
  })

  const handleAddAudio = () => {
    setAudios((prev) => [
      ...prev,
      {
        url: '',
        title: `Track ${String(prev.length + 1).padStart(2, '0')}: Activity ${prev.length + 1}`,
        description: '',
        transcript: '',
      },
    ])
  }

  // Hàm gỡ audio ra khỏi nội dung bài đọc TipTap và HTML bài giảng nếu lỡ tải lên/chèn nhầm
  const handleRemoveAudioFromContent = (audioUrl: string) => {
    if (!audioUrl) return
    // 1. Gửi sự kiện cho TipTap Editor xóa node customAudio tương ứng
    window.dispatchEvent(
      new CustomEvent('remove-audio-from-tiptap', {
        detail: { src: audioUrl },
      })
    )

    // 2. Đồng thời loại bỏ block audio trong htmlContent của form
    setForm((prev) => {
      if (!prev.htmlContent || !prev.htmlContent.includes(audioUrl)) return prev
      try {
        const parser = new DOMParser()
        const doc = parser.parseFromString(prev.htmlContent, 'text/html')
        const matchingElements = doc.querySelectorAll(`[data-src="${audioUrl}"], audio[src="${audioUrl}"]`)
        matchingElements.forEach((el) => {
          const wrapper = el.closest('[data-audio-player="true"]') || el
          wrapper.remove()
        })
        return {
          ...prev,
          htmlContent: doc.body.innerHTML,
        }
      } catch (err) {
        return prev
      }
    })
  }

  const handleUpdateAudio = (idx: number, patch: Partial<LessonAudioItem>) => {
    // Nếu gỡ file hoặc đổi file audio khác mà file cũ đã chèn vào bài đọc -> tự động gỡ file cũ khỏi bài đọc
    if (patch.url !== undefined) {
      const oldUrl = audios[idx]?.url
      if (oldUrl && oldUrl !== patch.url && form.htmlContent?.includes(oldUrl)) {
        handleRemoveAudioFromContent(oldUrl)
      }
    }
    setAudios((prev) => prev.map((a, i) => (i === idx ? { ...a, ...patch } : a)))
  }

  const handleRemoveAudio = (idx: number) => {
    const target = audios[idx]
    if (target?.url && form.htmlContent?.includes(target.url)) {
      handleRemoveAudioFromContent(target.url)
    }
    setAudios((prev) => prev.filter((_, i) => i !== idx))
  }

  const [rawVocabText, setRawVocabText] = useState<string>(() => {
    if (initialLesson?.vocabularies && initialLesson.vocabularies.length > 0) {
      return initialLesson.vocabularies
        .map((v) => {
          const parts = [v.word]
          if (v.pronunciation) parts.push(v.pronunciation)
          if (v.partOfSpeech) parts.push(`(${v.partOfSpeech})`)
          parts.push(`: ${v.definition}`)
          if (v.example) parts.push(`- ${v.example}`)
          return parts.join(' ')
        })
        .join('\n')
    }
    return ''
  })

  // Hàm chuyển text nhiều dòng thành mảng VocabularyItem thông minh
  const parseRawTextToVocab = (text: string): VocabularyItem[] => {
    const rawLines = text.split('\n').map((l) => l.trim())
    const results: VocabularyItem[] = []

    for (let i = 0; i < rawLines.length; i++) {
      let line = rawLines[i]
      if (!line) continue

      // Bỏ qua các tiêu đề mục hoặc dòng không phải từ vựng
      if (/^(từ vựng liên quan|liên quan|cụm từ liên quan|collocation|idiom)/i.test(line) && !line.includes(':')) {
        continue
      }

      // Xóa số thứ tự đầu dòng nếu có (VD: "10. Homemaker" -> "Homemaker", "1/ Homemaker" -> "Homemaker")
      line = line.replace(/^\d+[\.\)\/\-]\s*/, '').trim()

      // Nếu dòng bắt đầu bằng "Ví dụ:" hoặc "Example:", gắn vào từ vựng trước đó
      if (/^(ví dụ|vd|example|eg|ex)[\s\:\-]/i.test(line)) {
        if (results.length > 0) {
          const cleanEx = line.replace(/^(ví dụ|vd|example|eg|ex)[\s\:\-]\s*/i, '').trim()
          if (!results[results.length - 1].example) {
            results[results.length - 1].example = cleanEx
          }
        }
        continue
      }

      let example = ''
      let rest = line

      if (rest.includes(' - ')) {
        const seg = rest.split(' - ')
        rest = seg[0].trim()
        example = seg.slice(1).join(' - ').trim()
      }

      let wordPart = rest
      let defPart = ''

      if (rest.includes(':')) {
        const seg = rest.split(':')
        wordPart = seg[0].trim()
        defPart = seg.slice(1).join(':').trim()
      } else if (rest.includes('=')) {
        const seg = rest.split('=')
        wordPart = seg[0].trim()
        defPart = seg.slice(1).join('=').trim()
      } else if (rest.includes(' - ')) {
        const seg = rest.split(' - ')
        wordPart = seg[0].trim()
        defPart = seg.slice(1).join(' - ').trim()
      } else {
        const words = rest.split(/\s+/)
        wordPart = words[0] || ''
        defPart = words.slice(1).join(' ') || ''
      }

      let pronunciation = ''
      const ipaMatch = wordPart.match(/\/(.*?)\//)
      if (ipaMatch) {
        pronunciation = `/${ipaMatch[1]}/`
        wordPart = wordPart.replace(/\/(.*?)\//, '').trim()
      }

      let partOfSpeech = 'n.'
      const posMatch = wordPart.match(/\((n|v|adj|adv|prep|conj|phrase|idiom|pron|num)\.?\)/i)
      if (posMatch) {
        partOfSpeech = `${posMatch[1].toLowerCase()}.`
        wordPart = wordPart.replace(posMatch[0], '').trim()
      }

      // Chỉ thêm nếu có từ vựng và không phải tiêu đề nhãn
      if (wordPart.trim()) {
        results.push({
          word: wordPart.trim(),
          pronunciation,
          partOfSpeech,
          definition: defPart.trim(),
          example,
        })
      }
    }

    return results
  }

  // Danh sách từ vựng được tự động phân tích tức thì từ rawVocabText
  const parsedVocabularies = useMemo(() => {
    return parseRawTextToVocab(rawVocabText)
  }, [rawVocabText])

  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const currentSkill = SKILLS.find((s) => s.id === form.skill)!

  // Khóa lưu nháp trong localStorage theo từng bài học / chủ đề
  const DRAFT_KEY = useMemo(() => {
    return initialLesson?.id
      ? `draft_lesson_edit_${initialLesson.id}`
      : `draft_lesson_new_${initialTopicId || 'default'}`
  }, [initialLesson?.id, initialTopicId])

  const [draftRestoredAt, setDraftRestoredAt] = useState<string | null>(null)
  const [lastSavedDraftTime, setLastSavedDraftTime] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState<boolean>(true)
  const [networkBanner, setNetworkBanner] = useState<'online' | 'offline' | null>(null)
  const isInitialMount = useRef(true)

  // 1. Tự động khôi phục bản nháp từ localStorage khi mở/refresh trang
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (!raw) return
      const draft = JSON.parse(raw)
      if (draft && draft.form) {
        const hasContent = Boolean(
          draft.form.htmlContent ||
          draft.form.title ||
          draft.rawVocabText ||
          draft.form.description ||
          (draft.audios && draft.audios.length > 0)
        )
        if (hasContent) {
          setForm(draft.form)
          if (Array.isArray(draft.audios)) {
            setAudios(draft.audios)
          }
          if (typeof draft.rawVocabText === 'string') {
            setRawVocabText(draft.rawVocabText)
          }
          const timeStr = draft.savedAt
            ? new Date(draft.savedAt).toLocaleTimeString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })
            : 'gần đây'
          setDraftRestoredAt(timeStr)
          setLastSavedDraftTime(timeStr)
        }
      }
    } catch (err) {
      console.warn('[DRAFT_RESTORE_ERROR]', err)
    }
  }, [DRAFT_KEY])

  // 2. Tự động lưu bản nháp vào localStorage mỗi khi người dùng soạn bài (debounce 600ms)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }

    const hasAnyContent = Boolean(
      form.title || form.htmlContent || rawVocabText || form.audioUrl || form.description || audios.length > 0
    )
    if (!hasAnyContent) return

    const timer = setTimeout(() => {
      try {
        const now = new Date()
        localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            form,
            audios,
            rawVocabText,
            savedAt: now.toISOString(),
          })
        )
        setLastSavedDraftTime(
          now.toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        )
      } catch (err) {
        console.warn('[DRAFT_SAVE_ERROR]', err)
      }
    }, 600)

    return () => clearTimeout(timer)
  }, [form, rawVocabText, DRAFT_KEY])

  // 3. Theo dõi tình trạng kết nối mạng (online / offline) để bảo vệ dữ liệu khi gặp sự cố mạng
  useEffect(() => {
    if (typeof window === 'undefined') return

    setIsOnline(navigator.onLine)

    const handleOnline = () => {
      setIsOnline(true)
      setNetworkBanner('online')
      // Lưu tức thì bản nháp để đảm bảo an toàn
      try {
        const now = new Date()
        localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            form,
            rawVocabText,
            savedAt: now.toISOString(),
          })
        )
        setLastSavedDraftTime(
          now.toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        )
      } catch (e) {}

      const timer = setTimeout(() => setNetworkBanner(null), 4000)
      return () => clearTimeout(timer)
    }

    const handleOffline = () => {
      setIsOnline(false)
      setNetworkBanner('offline')
      // Khi mất mạng: Ngay lập tức lưu trạng thái hiện tại vào localStorage
      try {
        const now = new Date()
        localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            form,
            rawVocabText,
            savedAt: now.toISOString(),
          })
        )
        setLastSavedDraftTime(
          now.toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        )
      } catch (e) {}
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [DRAFT_KEY, form, rawVocabText])

  // 4. Cảnh báo trước khi tải lại trang hoặc đóng tab nếu có dữ liệu chưa lưu lên server
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const hasUnsavedContent = Boolean(form.title || form.htmlContent || rawVocabText)
      if (hasUnsavedContent && !saved) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [form, rawVocabText, saved])

  // 5. Xóa bản nháp và quay lại trạng thái ban đầu của bài học
  const handleClearDraft = () => {
    if (window.confirm('Bạn có chắc muốn xóa bản nháp và quay về nội dung ban đầu?')) {
      try {
        localStorage.removeItem(DRAFT_KEY)
      } catch (e) {}
      setDraftRestoredAt(null)
      setForm({
        topicName: defaultTopic ? defaultTopic.title : '',
        topicGrade: defaultTopic ? defaultTopic.grade : 10,
        title: initialLesson?.title || '',
        description: initialLesson?.description || '',
        skill: initialLesson?.skill || 'READING',
        difficulty: initialLesson?.difficulty || 'MEDIUM',
        order: initialLesson?.order || 1,
        duration: initialLesson?.duration || 45,
        htmlContent: initialLesson?.htmlContent || '',
        audioUrl: initialLesson?.audioUrl || null,
        videoUrl: initialLesson?.videoUrl || '',
      })
      if (initialLesson?.vocabularies && initialLesson.vocabularies.length > 0) {
        setRawVocabText(
          initialLesson.vocabularies
            .map((v) => {
              const parts = [v.word]
              if (v.pronunciation) parts.push(v.pronunciation)
              if (v.partOfSpeech) parts.push(`(${v.partOfSpeech})`)
              parts.push(`: ${v.definition}`)
              if (v.example) parts.push(`- ${v.example}`)
              return parts.join(' ')
            })
            .join('\n')
        )
      } else {
        setRawVocabText('')
      }
    }
  }

  const removeVocabLine = (index: number) => {
    const targetVocab = parsedVocabularies[index]
    if (!targetVocab) return
    const lines = rawVocabText.split('\n')
    const newLines = lines.filter((l) => !l.toLowerCase().includes(targetVocab.word.toLowerCase()))
    setRawVocabText(newLines.join('\n'))
  }

  const buildBlocks = () => {
    const blocks = []
    // Lọc các file audio hợp lệ (có URL)
    const validAudios = audios.filter((a) => a.url && a.url.trim())

    // Nếu audio đã được chèn trực tiếp vào trong nội dung bài viết (htmlContent),
    // ta KHÔNG tạo thêm khối audio riêng biệt ở đầu bài nữa để tránh bị lặp lại hoặc nằm sai chỗ!
    const html = form.htmlContent || ''
    const standaloneAudios = validAudios.filter(
      (audio) => !html.includes(audio.url.trim())
    )

    // 1. Các khối audio bài nghe độc lập (chưa chèn vào bài viết)
    standaloneAudios.forEach((audio, idx) => {
      blocks.push({
        order: idx,
        type: 'audio',
        content: {
          url: audio.url.trim(),
          title: audio.title?.trim() || `Bài nghe ${idx + 1}`,
          description: audio.description?.trim() || '',
          transcript: audio.transcript?.trim() || '',
        },
      })
    })

    // 2. Khối văn bản bài học (chứa nội dung bài đọc và các audio inline đã chèn)
    if (form.htmlContent) {
      blocks.push({
        order: standaloneAudios.length,
        type: 'text',
        content: { html: sanitizeTableHtml(form.htmlContent) },
      })
    }

    // 3. Khối video bổ trợ (nếu có)
    if (form.videoUrl) {
      blocks.push({
        order: standaloneAudios.length + 1,
        type: 'video',
        content: { url: form.videoUrl },
      })
    }
    return blocks
  }

  const handleSave = async (status: 'DRAFT' | 'PUBLISHED') => {
    // Tự động fallback tiêu đề bài giảng nếu người dùng chưa kịp gõ
    let lessonTitle = form.title.trim()
    if (!lessonTitle) {
      if (form.topicName.trim()) {
        lessonTitle = `${form.topicName.trim()} - Từ vựng trọng tâm`
      } else {
        lessonTitle = `Bài giảng Tiếng Anh Lớp ${form.topicGrade}`
      }
    }

    setError(null)
    setSaving(true)
    setSaved(false)

    try {
      const endpoint = isEditMode ? `/api/teacher/lessons/${initialLesson!.id}` : '/api/teacher/lessons'
      const method = isEditMode ? 'PUT' : 'POST'

      const matchedTopic = availableTopics.find(
        t => t.title.trim().toLowerCase() === form.topicName.trim().toLowerCase() && t.grade === form.topicGrade
      )

      // Lọc các từ vựng hợp lệ (có điền từ và nghĩa)
      const validVocabularies = parsedVocabularies
        .filter((v) => v.word.trim() && v.definition.trim())
        .map((v) => ({
          word: v.word.trim(),
          pronunciation: v.pronunciation?.trim() || null,
          partOfSpeech: v.partOfSpeech?.trim() || null,
          definition: v.definition.trim(),
          example: v.example?.trim() || null,
        }))

      if (!form.title.trim()) {
        setForm((f) => ({ ...f, title: lessonTitle }))
      }

      const payload: any = {
        title: lessonTitle,
        description: form.description.trim() || undefined,
        skill: form.skill,
        difficulty: form.difficulty,
        order: Number(form.order) || 1,
        duration: Number(form.duration) || 45,
        status,
        blocks: buildBlocks(),
        vocabularies: validVocabularies,
        topicName: form.topicName.trim() || undefined,
        grade: form.topicGrade,
      }

      if (matchedTopic) {
        payload.topicId = matchedTopic.id
      }

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Có lỗi xảy ra khi lưu bài giảng')
      }

      setSaved(true)
      try {
        localStorage.removeItem(DRAFT_KEY)
      } catch (e) {}
      setTimeout(() => {
        router.push('/teacher/lessons')
        router.refresh()
      }, 900)
    } catch (err: any) {
      setError(err.message || 'Lưu bài giảng thất bại')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* Cảnh báo mất kết nối mạng */}
      {!isOnline && (
        <div className="p-3.5 bg-[#F3DAD3] border-2 border-[#C1432E] text-[#C1432E] flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-[4px_4px_0_#C1432E] animate-in fade-in">
          <div className="flex items-center gap-2.5 text-xs font-mono font-bold">
            <WifiOff size={18} className="shrink-0 animate-pulse" />
            <span>
              ⚠️ Đang mất kết nối mạng! Toàn bộ nội dung bạn đang soạn vẫn được tự động lưu an toàn trên máy.
            </span>
          </div>
          <span className="text-[10px] font-mono font-bold uppercase bg-white px-2 py-0.5 border border-[#C1432E] self-start sm:self-auto">
            Offline Safe Mode
          </span>
        </div>
      )}

      {/* Thông báo phục hồi mạng */}
      {networkBanner === 'online' && (
        <div className="p-3.5 bg-[#DCE9E3] border-2 border-[#4C7A6B] text-[#4C7A6B] flex items-center justify-between shadow-[4px_4px_0_#4C7A6B] animate-in fade-in">
          <div className="flex items-center gap-2.5 text-xs font-mono font-bold">
            <Wifi size={18} className="shrink-0" />
            <span>✓ Đã có kết nối mạng trở lại! Mọi nội dung đang soạn được giữ nguyên vẹn.</span>
          </div>
          <button
            type="button"
            onClick={() => setNetworkBanner(null)}
            className="text-xs hover:opacity-70 px-1 font-bold"
            title="Đóng thông báo"
          >
            ✕
          </button>
        </div>
      )}

      {/* Thông báo đã khôi phục bản nháp sau khi reload / mất mạng */}
      {draftRestoredAt && (
        <div className="p-3.5 bg-[#FFF4D6] border-2 border-[#E3A73B] text-[#1D2B4F] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[3px_3px_0_#1D2B4F] animate-in fade-in">
          <div className="flex items-center gap-2.5 text-xs font-mono">
            <span className="text-base">⚡</span>
            <span>
              <strong>Đã tự động khôi phục nội dung đang soạn dở</strong> (Lưu lúc {draftRestoredAt}). Bạn có thể yên tâm tiếp tục soạn bài.
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleClearDraft}
              className="text-[11px] font-mono font-bold text-[#C1432E] underline hover:text-[#1D2B4F] flex items-center gap-1"
              title="Xóa bản nháp này để quay lại bản gốc"
            >
              <RotateCcw size={12} /> Hủy & Xóa bản nháp
            </button>
            <button
              type="button"
              onClick={() => setDraftRestoredAt(null)}
              className="text-xs text-[#6B7A94] hover:text-[#1D2B4F] px-1 font-bold"
              title="Đóng thông báo"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Top Action Bar */}
      <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-4 md:p-5 shadow-[4px_4px_0_#1D2B4F] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="w-3 h-3 rounded-full bg-[#E3A73B] border border-[#1D2B4F] inline-block animate-pulse" />
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#1D2B4F]">
            {isEditMode ? 'Chế độ Cập nhật Giáo án' : 'Chế độ Soạn giáo trình điện tử'}
          </span>
          {lastSavedDraftTime ? (
            <span className="text-[11px] font-mono text-[#4C7A6B] flex items-center gap-1 bg-[#DCE9E3] px-2 py-0.5 border border-[#4C7A6B]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4C7A6B]" />
              Nháp tự lưu lúc {lastSavedDraftTime}
            </span>
          ) : (
            <span className="text-[11px] font-mono text-[#6B7A94] hidden md:inline">• Tự động lưu nháp chống mất điện/mất mạng</span>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setPreview(!preview)}
            className="px-3.5 py-2 bg-[#FFFDF7] text-[#1D2B4F] text-xs font-mono font-bold border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#E7DEC9] transition-all flex items-center gap-1.5"
          >
            <Eye size={14} />
            {preview ? 'QUAY LẠI SOẠN' : 'XEM TRƯỚC BÀI'}
          </button>

          <button
            type="button"
            onClick={() => handleSave('DRAFT')}
            disabled={saving}
            className="px-4 py-2 bg-[#FFFDF7] text-[#1D2B4F] text-xs font-mono font-bold border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#E7DEC9] transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            LƯU BẢN NHÁP
          </button>

          <button
            type="button"
            onClick={() => handleSave('PUBLISHED')}
            disabled={saving}
            className="px-5 py-2 bg-[#C1432E] text-white text-xs font-mono font-bold border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] hover:bg-[#A83724] hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            {saved ? (
              <>
                <CheckCircle2 size={15} />
                {isEditMode ? 'ĐÃ CẬP NHẬT!' : 'ĐÃ XUẤT BẢN!'}
              </>
            ) : saving ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                ĐANG LƯU...
              </>
            ) : (
              <>
                <Sparkles size={15} />
                {isEditMode ? 'LƯU & XUẤT BẢN' : 'XUẤT BẢN BÀI HỌC'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Thông báo lỗi */}
      {error && (
        <div className="p-4 bg-[#F3DAD3] border-2 border-[#C1432E] text-[#C1432E] font-bold text-xs flex items-center gap-2.5 shadow-[3px_3px_0_#C1432E]">
          <AlertCircle size={18} className="shrink-0" />
          <span className="font-mono">{error}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. THIẾT LẬP CHUNG: CHỦ ĐỀ, TIÊU ĐỀ & PHÂN LOẠI */}
      {/* ======================================================== */}
      <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-6 md:p-8 shadow-[6px_6px_0_#1D2B4F] space-y-6">
        <div className="border-b-2 border-dashed border-[#E7DEC9] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold font-serif text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
              1. Thông tin tổng quan bài giảng
            </h2>
            <p className="text-xs text-[#6B7A94] mt-1">
              Xác định chủ đề kiến thức, đặt tiêu đề gợi mở và phân loại mục tiêu học tập
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-[#FBF6EC] border border-[#1D2B4F] text-[11px] font-mono font-bold text-[#1D2B4F]">
              Độ khó: {DIFFICULTIES.find((d) => d.id === form.difficulty)?.label.split(' ')[0]}
            </span>
          </div>
        </div>

        <div className="space-y-5">
          {/* Chủ đề giáo trình & Khối lớp */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5 flex items-center gap-1.5">
                <FolderTree size={14} className="text-[#C1432E]" />
                Chủ đề giáo trình (Topic / Unit)
              </label>
              <input
                type="text"
                list="topics-datalist"
                value={form.topicName}
                onChange={(e) => setForm((f) => ({ ...f, topicName: e.target.value }))}
                placeholder="Nhập tên chủ đề (VD: Unit 1 - Family Life, Chuyên đề Câu bị động...)"
                className="w-full px-4 py-3 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F] focus:outline-none focus:bg-white"
              />
              <datalist id="topics-datalist">
                {availableTopics.map((top) => (
                  <option key={top.id} value={top.title}>
                    [Lớp {top.grade}] {top.title}
                  </option>
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
                Khối lớp áp dụng
              </label>
              <select
                value={form.topicGrade}
                onChange={(e) => setForm((f) => ({ ...f, topicGrade: Number(e.target.value) }))}
                className="w-full px-3 py-3 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F] focus:outline-none focus:bg-white"
              >
                <option value={10}>Khối lớp 10</option>
                <option value={11}>Khối lớp 11</option>
                <option value={12}>Khối lớp 12</option>
              </select>
            </div>
          </div>

          {/* Chọn nhanh theo chuẩn 9 phần SGK THPT (Global Success) */}
          <div className="p-4 bg-[#F5EFE0] border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="text-xs font-mono font-bold uppercase text-[#1D2B4F] flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#C1432E]" />
                Chọn nhanh theo form chuẩn 9 phần THPT (Global Success):
              </span>
              <span className="text-[11px] font-mono text-[#6B7A94]">
                Bấm vào để tự động điền Tiêu đề & Kỹ năng
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-1.5">
              {HIGH_SCHOOL_SECTIONS.map((sec) => {
                const isSelected = form.title.startsWith(`${sec.num}. ${sec.name}`)
                return (
                  <button
                    key={sec.num}
                    type="button"
                    title={`${sec.num}. ${sec.name} (${sec.desc})`}
                    onClick={() => {
                      setForm((f) => ({
                        ...f,
                        title: `${sec.num}. ${sec.name}`,
                        order: sec.order,
                        skill: sec.skill,
                      }))
                    }}
                    className={cn(
                      'p-2 text-left border text-xs font-mono transition-all flex flex-col justify-between h-[68px]',
                      isSelected
                        ? 'bg-[#1D2B4F] text-white border-[#1D2B4F] shadow-[2px_2px_0_#C1432E] font-bold'
                        : 'bg-[#FFFDF7] text-[#1D2B4F] border-[#1D2B4F] hover:bg-[#E7DEC9]'
                    )}
                  >
                    <span className={cn('text-[10px] font-bold', isSelected ? 'text-[#E3A73B]' : 'text-[#C1432E]')}>
                      {sec.num}.
                    </span>
                    <span className="font-semibold text-[11px] leading-tight line-clamp-2">
                      {sec.name}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tiêu đề bài học */}
          <div>
            <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5 flex items-center justify-between">
              <span>Tiêu đề bài học (Lesson Title) <span className="text-[#C1432E]">*</span></span>
              <span className="text-[11px] font-mono text-[#6B7A94] lowercase">
                Tự động điền theo Unit nếu để trống
              </span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder={form.topicName ? `${form.topicName} - Từ vựng trọng tâm` : "VD: 1. Getting Started hoặc Từ vựng Unit 1..."}
              className="w-full px-4 py-3 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-sm font-bold focus:outline-none focus:bg-white shadow-[2px_2px_0_#1D2B4F] transition-all"
            />
          </div>

          {/* ======================================================== */}
          {/* TỔNG HỢP TỪ VỰNG TRỌNG TÂM (VOCABULARY SUMMARY) */}
          {/* ======================================================== */}
          <div className="p-6 bg-[#F5EFE0] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-dashed border-[#D8CDAE] pb-4">
              <div>
                <span className="text-sm font-mono font-bold uppercase text-[#1D2B4F] flex items-center gap-2">
                  <BookOpen size={17} className="text-[#C1432E]" />
                  Tổng hợp Từ vựng trọng tâm (Vocabulary Summary)
                </span>
                <p className="text-xs text-[#6B7A94] mt-1 font-mono">
                  Tự do nhập bao nhiêu từ tùy thích (hệ thống tự động phân tách từ vựng, phiên âm, loại từ và nghĩa)
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                <span className="px-3 py-1.5 bg-[#1D2B4F] text-white text-xs font-mono font-bold border-2 border-[#1D2B4F] shadow-[2px_2px_0_#C1432E]">
                  Đã nhận diện: {parsedVocabularies.filter(v => v.word).length} từ
                </span>
              </div>
            </div>

            {/* GỘP CHUNG TÍNH NĂNG: KHUNG NHẬP TỰ DO & XEM TRƯỚC TỨC THÌ */}
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-mono text-[#6B7A94]">
                <span>
                  ⚡ Mỗi dòng 1 từ. Định dạng tự nhiên: <code className="text-[#C1432E] font-bold">từ_vựng : nghĩa</code> hoặc <code className="text-[#C1432E] font-bold">từ /phiên_âm/ (loại_từ) : nghĩa - ví dụ</code>
                </span>
                <span className="text-[11px] text-[#6B7A94] italic hidden md:inline">
                  (Tự động phân tách tức thì không cần chuyển tab)
                </span>
              </div>

              <textarea
                rows={7}
                value={rawVocabText}
                onChange={(e) => setRawVocabText(e.target.value)}
                placeholder={`household chores /haʊshəʊld tʃɔːz/ (n) : công việc nhà - We divide household chores equally.
groceries /ˈɡrəʊsəri/ (n) : thực phẩm, hàng tạp hóa - Mom bought groceries at the market.
heavy lifting (phrase) : công việc nặng nhọc - Dad usually does the heavy lifting.
responsible /rɪˈspɒnsəbl/ (adj) : có trách nhiệm - Be responsible for your actions.
strengthen /ˈstreŋkθn/ (v) : củng cố, gắn kết - Sharing chores strengthens family bonds.`}
                className="w-full p-4 bg-[#FFFDF7] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono leading-relaxed shadow-[3px_3px_0_#1D2B4F] focus:outline-none focus:bg-white resize-y transition-all"
                style={{ minHeight: '160px' }}
              />

              <div className="p-3 bg-[#FFFDF7] border border-[#1D2B4F] text-[11px] font-mono text-[#6B7A94]">
                💡 <strong>Mẹo:</strong> Thầy/cô có thể sao chép trực tiếp cả danh sách từ vựng từ sách, tài liệu Word/Excel rồi dán vào khung trên. Các thẻ từ vựng bên dưới sẽ tự động nhận diện và cập nhật theo thời gian thực!
              </div>

              {/* Danh sách thẻ từ vựng đã nhận diện xem trước ngay bên dưới */}
              {parsedVocabularies.filter(v => v.word.trim()).length > 0 && (
                <div className="space-y-3 pt-2 border-t-2 border-dashed border-[#1D2B4F]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-[#1D2B4F] uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles size={13} className="text-[#C1432E]" />
                      Bảng từ vựng đã nhận diện ({parsedVocabularies.filter(v => v.word.trim()).length} từ):
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {parsedVocabularies.filter(v => v.word.trim()).map((vocab, vIdx) => (
                      <div
                        key={vIdx}
                        className="p-3 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] flex items-start justify-between gap-3 text-xs font-mono"
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-sm text-[#1D2B4F]">{vocab.word}</span>
                            {vocab.pronunciation && (
                              <span className="text-[#C1432E] font-medium text-[11px] bg-[#FDF0ED] px-1.5 py-0.5 border border-[#C1432E]/30">
                                {vocab.pronunciation}
                              </span>
                            )}
                            {vocab.partOfSpeech && (
                              <span className="text-[#1D2B4F] text-[10px] font-bold uppercase bg-[#E7DEC9] px-1.5 py-0.5">
                                {vocab.partOfSpeech}
                              </span>
                            )}
                          </div>
                          <div className="text-[#1D2B4F] font-medium">
                            <span className="text-[#6B7A94] mr-1">Nghĩa:</span>
                            {vocab.definition || <span className="text-[#C1432E] italic">(Chưa có nghĩa)</span>}
                          </div>
                          {vocab.example && (
                            <div className="text-[11px] text-[#6B7A94] italic truncate">
                              Ví dụ: &ldquo;{vocab.example}&rdquo;
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => removeVocabLine(vIdx)}
                          className="p-1 text-[#6B7A94] hover:text-[#C1432E] hover:bg-[#F3DAD3] transition-all shrink-0"
                          title="Xóa từ này khỏi danh sách"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mô tả ngắn */}
          <div>
            <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
              Mô tả ngắn / Mục tiêu cần đạt
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Khái quát nội dung cốt lõi: Nắm vững cấu trúc câu điều kiện loại 2, 20 từ vựng chủ đề môi trường..."
              className="w-full px-4 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-medium focus:outline-none focus:bg-white shadow-[2px_2px_0_#1D2B4F] transition-all resize-none"
            />
          </div>

          {/* Hàng 2 ô: Thứ tự hiển thị & Thời lượng dự kiến */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5 flex items-center gap-1.5">
                <Hash size={13} className="text-[#1D2B4F]" />
                Thứ tự bài học trong Unit
              </label>
              <input
                type="number"
                min={1}
                value={form.order}
                onChange={(e) => setForm((f) => ({ ...f, order: Math.max(1, parseInt(e.target.value) || 1) }))}
                className="w-full px-3 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F] focus:outline-none focus:bg-white"
              />
              <span className="text-[11px] font-mono text-[#6B7A94] mt-1 block">Bài số 1, 2, 3... theo tiến trình sách</span>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5 flex items-center gap-1.5">
                <Clock size={13} className="text-[#1D2B4F]" />
                Thời lượng học ước lượng (Phút)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={form.duration}
                  onChange={(e) => setForm((f) => ({ ...f, duration: Math.max(5, parseInt(e.target.value) || 45) }))}
                  className="w-full px-3 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F] focus:outline-none focus:bg-white"
                />
                <span className="absolute right-3 top-2.5 text-xs font-mono text-[#6B7A94]">Phút</span>
              </div>
              <span className="text-[11px] font-mono text-[#6B7A94] mt-1 block">Khuyến nghị: 45 phút cho 1 tiết học tiêu chuẩn</span>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. CHỌN KỸ NĂNG & MỨC ĐỘ PHÂN HÓA */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kỹ năng (chiếm 2 cột) */}
        <div className="lg:col-span-2 bg-[#FFFDF7] border-2 border-[#1D2B4F] p-6 shadow-[6px_6px_0_#1D2B4F] space-y-4">
          <div className="border-b-2 border-dashed border-[#E7DEC9] pb-3">
            <h3 className="text-lg font-bold font-serif text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
              2. Kỹ năng trọng tâm (Core Skill)
            </h3>
            <p className="text-xs text-[#6B7A94] mt-0.5">
              Chọn kỹ năng sư phạm mà bài học này tập trung huấn luyện cho học sinh
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {SKILLS.map((s) => {
              const active = form.skill === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, skill: s.id }))}
                  className={cn(
                    'p-3.5 text-left border-2 transition-all flex flex-col justify-between gap-2.5',
                    active
                      ? 'bg-[#1D2B4F] text-white border-[#1D2B4F] shadow-[3px_3px_0_#C1432E] -translate-x-0.5 -translate-y-0.5'
                      : 'bg-[#FBF6EC] text-[#1D2B4F] border-[#E7DEC9] hover:border-[#1D2B4F] hover:bg-[#FFFDF7]'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={cn('p-1.5 border', active ? 'bg-[#C1432E] border-white text-white' : 'bg-white border-[#1D2B4F] text-[#1D2B4F]')}>
                        {s.icon}
                      </span>
                      <div>
                        <div className="text-xs font-mono font-bold uppercase leading-tight">{s.label}</div>
                        <div className={cn('text-[10px] font-mono', active ? 'text-[#D8CDAE]' : 'text-[#6B7A94]')}>{s.en}</div>
                      </div>
                    </div>
                    {active && <Check size={14} className="text-[#E3A73B]" />}
                  </div>
                  <p className={cn('text-[11px] leading-snug line-clamp-2', active ? 'text-slate-200' : 'text-[#6B7A94]')}>
                    {s.desc}
                  </p>
                </button>
              )
            })}
          </div>
        </div>

        {/* Độ khó (chiếm 1 cột) */}
        <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-6 shadow-[6px_6px_0_#1D2B4F] space-y-4">
          <div className="border-b-2 border-dashed border-[#E7DEC9] pb-3">
            <h3 className="text-lg font-bold font-serif text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
              3. Độ khó
            </h3>
            <p className="text-xs text-[#6B7A94] mt-0.5">
              Mức độ phân hóa năng lực
            </p>
          </div>

          <div className="space-y-2.5">
            {DIFFICULTIES.map((d) => {
              const active = form.difficulty === d.id
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, difficulty: d.id }))}
                  className={cn(
                    'w-full p-3 text-left border-2 transition-all flex items-center justify-between',
                    active
                      ? 'bg-[#1D2B4F] text-white border-[#1D2B4F] shadow-[3px_3px_0_#C1432E]'
                      : 'bg-[#FBF6EC] text-[#1D2B4F] border-[#E7DEC9] hover:border-[#1D2B4F]'
                  )}
                >
                  <div>
                    <div className="text-xs font-mono font-bold uppercase">{d.label}</div>
                    <div className={cn('text-[11px]', active ? 'text-slate-300' : 'text-[#6B7A94]')}>
                      {d.desc}
                    </div>
                  </div>
                  {active && <Check size={16} className="text-[#E3A73B] shrink-0 ml-2" />}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3. NỘI DUNG BÀI HỌC VÀ HỌC LIỆU ĐA PHƯƠNG TIỆN */}
      {/* ======================================================== */}
      <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-6 md:p-8 shadow-[6px_6px_0_#1D2B4F] space-y-6">
        <div className="border-b-2 border-dashed border-[#E7DEC9] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold font-serif text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
              4. Biên soạn nội dung & Học liệu đa phương tiện
            </h2>
            <p className="text-xs text-[#6B7A94] mt-1">
              Soạn thảo văn bản học liệu phong phú, tích hợp hình ảnh minh họa, file âm thanh audio và video bài giảng
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#1D2B4F] text-white border-2 border-[#1D2B4F] font-mono text-xs font-bold shadow-[2px_2px_0_#C1432E]">
              {currentSkill.icon}
              {currentSkill.label}
            </span>
          </div>
        </div>

        {/* Trình soạn thảo văn bản hoặc Chế độ xem trước */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-bold uppercase text-[#1D2B4F]">
              {preview ? 'Bản xem trước văn bản học liệu' : 'Soạn thảo giáo trình (Lý thuyết, Ví dụ, Chú giải)'}
            </span>
            <span className="text-[11px] font-mono text-[#6B7A94]">
              Hỗ trợ bôi đậm, gạch chân, trích dẫn, ảnh minh họa
            </span>
          </div>

          {preview ? (
            <div className="p-6 bg-[#FBF6EC] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] min-h-[340px]">
              <div
                className="prose max-w-none text-sm text-[#1D2B4F] leading-relaxed prose-table:border-collapse prose-table:w-full prose-table:my-4 prose-table:border-2 prose-table:border-[#1D2B4F] prose-table:bg-[#FFFDF7] prose-table:shadow-[4px_4px_0_#1D2B4F] prose-th:bg-[#1D2B4F] prose-th:text-[#FBF6EC] prose-th:font-mono prose-th:font-bold prose-th:text-xs prose-th:uppercase prose-th:tracking-wider prose-th:p-3 prose-th:border prose-th:border-[#3A4A72] prose-th:text-left prose-td:border prose-td:border-[#D8CDAE] prose-td:p-3 prose-td:text-sm prose-td:text-[#1D2B4F]"
                dangerouslySetInnerHTML={{
                  __html: sanitizeTableHtml(form.htmlContent) || '<p class="text-[#6B7A94] italic font-mono">Chưa có nội dung lý thuyết nào được soạn thảo.</p>',
                }}
              />
            </div>
          ) : (
            <>
              <RichTextEditor
                content={form.htmlContent}
                placeholder="Bắt đầu soạn thảo nội dung bài học: Lý thuyết ngữ pháp, từ vựng theo chủ đề, bài đọc hiểu tiếng Anh..."
                onChange={(html) => setForm((f) => ({ ...f, htmlContent: html }))}
                minHeight={340}
                availableAudios={audios
                  .filter((a) => a.url && a.url.trim())
                  .map((a) => ({
                    url: a.url.trim(),
                    title: a.title?.trim() || 'Bài nghe (Audio)',
                    description: a.description?.trim() || '',
                  }))}
              />
              <div className="mt-2.5 p-3 bg-[#FBF6EC] border border-[#1D2B4F] flex items-center justify-between gap-3 text-xs font-mono">
                <span className="text-[#1D2B4F] flex items-center gap-1.5 font-medium">
                  <span className="text-base"></span>
                  <span>
                    <strong>Mẹo gắn Audio vào đúng chỗ:</strong> Đặt con trỏ chuột ở đoạn văn cần nghe (ví dụ dưới dòng 1.1 hoặc 1.2), rồi bấm biểu tượng <strong>🎧</strong> trên thanh công cụ soạn thảo hoặc bấm nút <strong> Chèn vào bài đọc</strong> ở danh sách file bên dưới.
                  </span>
                </span>
              </div>
            </>
          )}
        </div>

        {/* Audio Block (Hỗ trợ nhiều file âm thanh kèm tiêu đề / nhãn cho từng hoạt động) */}
        <div className="pt-4 border-t-2 border-dashed border-[#E7DEC9] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-mono font-bold uppercase text-[#1D2B4F] flex items-center gap-1.5">
                <Music size={14} className="text-[#6B46C1]" />
                Tệp âm thanh Audio bài giảng ({audios.length} file)
              </span>
              <p className="text-[11px] font-mono text-[#6B7A94] mt-0.5">
                Mỗi file audio có thể đặt tiêu đề và mô tả riêng (vd: <em>Track 1 - Activity 1: Listen and Read</em>, <em>Track 2 - Pronunciation</em>...) giúp học sinh biết chính xác file nào dùng cho phần nào.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddAudio}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#FFFDF7] text-[#1D2B4F] border-2 border-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#C1432E] hover:bg-[#FBF6EC] hover:translate-x-0.5 hover:translate-y-0.5 transition-all self-start sm:self-auto cursor-pointer shrink-0"
            >
              <Plus size={14} className="text-[#C1432E]" />
              <span>THÊM FILE AUDIO</span>
            </button>
          </div>

          {audios.length === 0 ? (
            <div className="p-6 bg-[#FBF6EC] border-2 border-dashed border-[#D8CDAE] text-center space-y-2">
              <p className="text-xs font-mono text-[#6B7A94]">Chưa có file âm thanh nào được thêm cho bài học này.</p>
              <button
                type="button"
                onClick={handleAddAudio}
                className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#C1432E] hover:underline cursor-pointer"
              >
                <Plus size={14} /> Thêm file âm thanh đầu tiên
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {audios.map((audio, idx) => {
                const isAttached = Boolean(audio.url && form.htmlContent?.includes(audio.url))
                return (
                  <div
                    key={audio.id || idx}
                    className="p-3 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] space-y-2.5 transition-all"
                  >
                    {/* Hàng 1: Badge số + Tên Track + Trạng thái gắn vào bài + Nút xóa */}
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="w-5 h-5 flex items-center justify-center bg-[#1D2B4F] text-white font-bold text-[10px]">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-[#1D2B4F] uppercase">Audio #{idx + 1}</span>
                        {audio.url ? (
                          isAttached ? (
                            <span className="px-2 py-0.5 bg-[#DCE9E3] text-[#4C7A6B] border border-[#4C7A6B] text-[10px] font-bold inline-flex items-center gap-1">
                              ✓ ĐÃ GẮN VÀO BÀI ĐỌC
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-[#FEF3C7] text-[#D97706] border border-[#D97706] text-[10px] font-bold inline-flex items-center gap-1">
                              ⚠️ CHƯA GẮN VÀO BÀI
                            </span>
                          )
                        ) : (
                          <span className="px-1.5 py-0.5 bg-[#F1EFEA] text-[#6B7A94] text-[10px]">
                            Chưa chọn file
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAudio(idx)}
                        className="text-[#6B7A94] hover:text-[#C1432E] hover:underline font-mono text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        title="Xóa audio này"
                      >
                        <Trash2 size={13} />
                        <span className="hidden sm:inline">Xóa</span>
                      </button>
                    </div>

                    {/* Hàng 2: Nhập Tiêu đề & Ghi chú (dạng 1 hàng chia 2 cột, placeholder trực quan) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={audio.title}
                        onChange={(e) => handleUpdateAudio(idx, { title: e.target.value })}
                        placeholder="Tiêu đề audio (VD: Track 01: Activity 1...)"
                        className="w-full px-2.5 py-1.5 bg-[#FBF6EC] border border-[#1D2B4F] text-xs font-mono font-medium placeholder:text-[#6B7A94] focus:bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        value={audio.description || ''}
                        onChange={(e) => handleUpdateAudio(idx, { description: e.target.value })}
                        placeholder="Ghi chú vị trí (VD: Dùng cho bài đọc trang 8...)"
                        className="w-full px-2.5 py-1.5 bg-[#FBF6EC] border border-[#1D2B4F] text-xs font-mono font-medium placeholder:text-[#6B7A94] focus:bg-white focus:outline-none"
                      />
                    </div>

                    {/* Hàng 3: Trình tải & nghe Audio mini + Nút ghim & Gỡ khỏi bài đọc */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <AudioUploader
                          value={audio.url}
                          onChange={(url) => handleUpdateAudio(idx, { url: url || '' })}
                          compact
                        />
                      </div>
                      {audio.url && (
                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              window.dispatchEvent(
                                new CustomEvent('insert-audio-to-tiptap', {
                                  detail: {
                                    src: audio.url,
                                    title: audio.title || `Track ${idx + 1}`,
                                    description: audio.description || '',
                                  },
                                })
                              )
                            }}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#1D2B4F] text-white text-xs font-mono font-bold border border-[#1D2B4F] shadow-[1.5px_1.5px_0_#C1432E] hover:bg-[#2A3C6B] hover:translate-x-0.5 hover:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                            title="Bấm để chèn trình phát audio này vào ngay vị trí con trỏ đang soạn trong bài đọc"
                          >
                            <Pin size={12} className="text-[#E3A73B]" />
                            <span>{isAttached ? 'Chèn thêm' : 'Ghim vào bài đọc'}</span>
                          </button>

                          {isAttached && (
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm('Bạn có chắc muốn gỡ phần nghe này khỏi bài đọc không?')) {
                                  handleRemoveAudioFromContent(audio.url)
                                }
                              }}
                              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-[#FFF0ED] text-[#C1432E] hover:bg-[#C1432E] hover:text-white text-xs font-mono font-bold border border-[#C1432E] shadow-[1.5px_1.5px_0_#C1432E] hover:translate-x-0.5 hover:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                              title="Xóa/gỡ phần nghe này ra khỏi nội dung bài đọc nếu lỡ tải lên hoặc chèn nhầm"
                            >
                              <Trash2 size={12} />
                              <span>Gỡ khỏi bài</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Video Block bổ trợ */}
        <div className="pt-4 border-t-2 border-dashed border-[#E7DEC9] space-y-3">
          <label className="block">
            <span className="text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5 flex items-center gap-1.5">
              <Video size={14} className="text-[#C1432E]" />
              URL Video giảng dạy bổ trợ (YouTube / Vimeo / Cloud)
            </span>
            <input
              type="url"
              value={form.videoUrl}
              onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-4 py-3 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-medium focus:outline-none focus:bg-white shadow-[2px_2px_0_#1D2B4F]"
            />
          </label>
          <p className="text-[11px] font-mono text-[#6B7A94]">
            Hệ thống sẽ tự động nhúng khung phát video để học sinh vừa nghe giảng vừa xem tài liệu minh họa.
          </p>

          {form.videoUrl && (
            <div className="border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] overflow-hidden bg-black max-w-2xl">
              <iframe
                src={form.videoUrl.replace('watch?v=', 'embed/')}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full aspect-video"
              />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Save & Guide Bar */}
      <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-6 shadow-[6px_6px_0_#1D2B4F] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#FBF6EC] border-2 border-[#1D2B4F] flex items-center justify-center text-[#1D2B4F] font-bold shrink-0">
            💡
          </div>
          <div>
            <div className="text-xs font-mono font-bold uppercase text-[#1D2B4F]">Lưu ý quan trọng trước khi xuất bản</div>
            <div className="text-[11px] font-mono text-[#6B7A94] mt-0.5">
              Sau khi tạo bài giảng, bạn có thể bổ sung câu hỏi ôn luyện tương tác và ngân hàng từ vựng trong trang quản lý chi tiết bài học.
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto shrink-0 flex-wrap">
          {lastSavedDraftTime && (
            <span className="text-[11px] font-mono text-[#4C7A6B] flex items-center gap-1 bg-[#DCE9E3] px-2 py-1 border border-[#4C7A6B]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4C7A6B]" />
              Nháp tự lưu: {lastSavedDraftTime}
            </span>
          )}
          <Link
            href="/teacher/lessons"
            className="px-4 py-2.5 border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold bg-[#FFFDF7] hover:bg-[#E7DEC9] transition-all"
          >
            HỦY BỎ
          </Link>
          <button
            type="button"
            onClick={() => handleSave('DRAFT')}
            disabled={saving}
            className="px-4 py-2.5 bg-[#FFFDF7] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F] hover:bg-[#E7DEC9] transition-all disabled:opacity-50"
          >
            LƯU BẢN NHÁP
          </button>
          <button
            type="button"
            onClick={() => handleSave('PUBLISHED')}
            disabled={saving}
            className="px-6 py-2.5 bg-[#C1432E] text-white text-xs font-mono font-bold border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] hover:bg-[#A83724] hover:translate-x-0.5 hover:translate-y-0.5 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {isEditMode ? 'CẬP NHẬT BÀI GIẢNG' : 'HOÀN TẤT & XUẤT BẢN'}
          </button>
        </div>
      </div>
    </div>
  )
}
