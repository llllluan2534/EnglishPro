'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, Plus, Trash2, CheckCircle2, HelpCircle,
  FileText, Upload, Sparkles, BookOpen, Clock, Award,
  Save, AlertCircle, Copy, ChevronDown, ChevronUp,
  FileUp, Check, X, RefreshCw
} from 'lucide-react'
import FormattedText from '@/components/common/FormattedText'

interface QuestionSummary {
  id: string
  skill: string
  type: string
  difficulty: string
  text: string
  points: number
}

interface OptionItem {
  text: string
  isCorrect: boolean
  order: number
}

interface ExamQuestionItem {
  id?: string // nếu có sẵn từ ngân hàng
  tempId: string
  skill: 'READING' | 'LISTENING' | 'GRAMMAR' | 'VOCABULARY' | 'WRITING'
  type: 'MULTIPLE_CHOICE' | 'SHORT_ANSWER'
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  points: number
  text: string
  passage?: string
  options: OptionItem[]
  explanation?: string
  isFromBank?: boolean
}

interface InitialExamData {
  id: string
  title: string
  description?: string | null
  type: string
  grade: number
  duration: number
  passingScore?: number | null
  status: string
  isPublic?: boolean
  startAt?: string | null
  endAt?: string | null
  maxAttempts?: number | null
  showResult?: boolean
  assignedGrades?: number[]
  assignedUserIds?: string[]
  questions: Array<{
    id?: string
    skill: string
    type: string
    difficulty: string
    points: number
    text: string
    passage?: string
    options: OptionItem[]
    explanation?: string
    isFromBank?: boolean
  }>
}

interface CreateExamFormProps {
  availableQuestions: QuestionSummary[]
  initialExam?: InitialExamData
}

export default function CreateExamForm({ availableQuestions, initialExam }: CreateExamFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isEditMode = Boolean(initialExam?.id)

  // Form chung
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const [title, setTitle] = useState(initialExam?.title || '')
  const [description, setDescription] = useState(initialExam?.description || '')
  const [type, setType] = useState(initialExam?.type || 'NATIONAL_MOCK')
  const [grade, setGrade] = useState(initialExam?.grade ? String(initialExam.grade) : '12')
  const [duration, setDuration] = useState(initialExam?.duration ? String(initialExam.duration) : '50')
  const [passingScore, setPassingScore] = useState(initialExam?.passingScore !== undefined && initialExam?.passingScore !== null ? String(initialExam.passingScore) : '5')
  const [status, setStatus] = useState(initialExam?.status || 'PUBLISHED')

  // Giai đoạn 3: Cài đặt giờ thi & Giới hạn làm bài
  const [isPublic, setIsPublic] = useState(initialExam?.isPublic !== undefined ? initialExam.isPublic : true)
  // Helper format ISO string to "YYYY-MM-DDTHH:mm" for datetime-local input
  const formatDatetimeLocal = (isoStr?: string | null) => {
    if (!isoStr) return ''
    try {
      const d = new Date(isoStr)
      if (isNaN(d.getTime())) return ''
      const pad = (n: number) => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
    } catch {
      return ''
    }
  }

  const [startAt, setStartAt] = useState(formatDatetimeLocal(initialExam?.startAt))
  const [endAt, setEndAt] = useState(formatDatetimeLocal(initialExam?.endAt))
  const [maxAttempts, setMaxAttempts] = useState(initialExam?.maxAttempts ? String(initialExam.maxAttempts) : '')
  const [showResult, setShowResult] = useState(initialExam?.showResult !== undefined ? initialExam.showResult : true)
  const [assignedGrades, setAssignedGrades] = useState<number[]>(initialExam?.assignedGrades || [])

  // Danh sách câu hỏi trong đề
  const [questions, setQuestions] = useState<ExamQuestionItem[]>(() => {
    if (initialExam?.questions && initialExam.questions.length > 0) {
      return initialExam.questions.map((q, idx) => ({
        id: q.id,
        tempId: q.id ? `init_${q.id}` : `manual_${Date.now()}_${idx}`,
        skill: (q.skill || 'READING') as any,
        type: (q.type === 'SHORT_ANSWER' ? 'SHORT_ANSWER' : 'MULTIPLE_CHOICE') as any,
        difficulty: (q.difficulty || 'MEDIUM') as any,
        points: q.points || 1,
        text: q.text,
        passage: q.passage,
        options: q.options || [],
        explanation: q.explanation || '',
        isFromBank: q.isFromBank || false,
      }))
    }
    return []
  })

  // Chế độ nhập đề: 'FILE' | 'PASTE' | 'BANK'
  const [importMode, setImportMode] = useState<'FILE' | 'PASTE' | 'BANK'>('FILE')
  const [isScanning, setIsScanning] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [pasteText, setPasteText] = useState('')
  const [scanResultNotice, setScanResultNotice] = useState<string | null>(null)
  const [showSampleGuide, setShowSampleGuide] = useState(false)
  const [rawExtractedPreview, setRawExtractedPreview] = useState<string | null>(null)
  const [showExtractedModal, setShowExtractedModal] = useState(false)

  // Bank selection state
  const [bankSearch, setBankSearch] = useState('')
  const [bankSkillFilter, setBankSkillFilter] = useState('ALL')
  const [selectedBankIds, setSelectedBankIds] = useState<string[]>([])

  // Collapsed questions state (thu gọn/mở rộng từng câu)
  const [collapsedMap, setCollapsedMap] = useState<{ [key: string]: boolean }>({})

  // Helper: render văn bản có định dạng **bold**, *italic*, <u>underline</u>
  const renderFormattedText = (text: string) => {
    return <FormattedText text={text} />
  }

  // Helper: kiểm tra đáp án có dài không (>25 ký tự hoặc có xuống dòng thì hiển thị dọc A-B-C-D)
  const optionsAreWide = (opts: OptionItem[]) =>
    opts.some(o => (o.text || '').length > 25 || (o.text || '').includes('\n'))

  // ==========================================
  // XỬ LÝ SCAN TỰ ĐỘNG TỪ FILE HOẶC TEXT
  // ==========================================
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0])
      setScanResultNotice(null)
      setError(null)
    }
  }

  const handleScanFile = async () => {
    if (!selectedFile) {
      setError('Vui lòng chọn file Word (.docx), PDF (.pdf) hoặc Text (.txt)')
      return
    }

    setIsScanning(true)
    setError(null)
    setScanResultNotice(null)

    const ext = selectedFile.name.split('.').pop()?.toLowerCase()

    try {
      let extractedText = ''

      // 1. Nếu là file PDF: Dùng Mozilla PDF.js trích xuất trực tiếp
      if (ext === 'pdf') {
        const getPdfJs = async () => {
          if ((window as any).pdfjsLib) return (window as any).pdfjsLib
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script')
            script.src = '/vendor/pdfjs/pdf.min.js'
            script.onload = () => resolve()
            script.onerror = () => reject(new Error('Không thể tải bộ đọc PDF. Vui lòng thử lại.'))
            document.head.appendChild(script)
          })
          return (window as any).pdfjsLib
        }

        const pdfjsLib = await getPdfJs()
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.js'

        const arrayBuffer = await selectedFile.arrayBuffer()
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
        const pdf = await loadingTask.promise

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum)
          const textContent = await page.getTextContent()

          let lastY: number | null = null
          let pageText = ''
          for (const item of textContent.items as any[]) {
            if (!item.str) continue
            // Nếu tọa độ Y thay đổi > 6px -> ngắt dòng mới
            if (lastY !== null && Math.abs(item.transform[5] - lastY) > 6) {
              pageText += '\n'
            } else if (pageText.length > 0 && !pageText.endsWith(' ') && !pageText.endsWith('\n')) {
              pageText += ' '
            }
            pageText += item.str
            lastY = item.transform[5]
          }
          extractedText += pageText + '\n\n'
        }

        if (!extractedText.trim() || extractedText.trim().length < 30) {
          throw new Error('Tệp PDF này là bản scan hình ảnh (không chứa văn bản có thể trích xuất). Bạn vui lòng dùng file Word (.docx) hoặc sao chép và dán trực tiếp nội dung vào tab "Dán nhanh văn bản".')
        }
      } else if (ext === 'docx') {
        // Gửi file Word (.docx) trực tiếp lên server để bảo lưu 100% định dạng gạch chân <u> (underline)
        // thông qua bóc tách Word XML server-side, KHÔNG dùng mammoth.extractRawText vì sẽ làm mất hết underline
        extractedText = ''
      }

      let res: Response
      if (extractedText.trim()) {
        // Gửi text đã giải nén Unicode sạch sẽ
        res = await fetch('/api/teacher/exams/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: extractedText, fileName: selectedFile.name }),
        })
      } else {
        // Fallback gửi file nguyên bản
        const formData = new FormData()
        formData.append('file', selectedFile)
        res = await fetch('/api/teacher/exams/scan', {
          method: 'POST',
          body: formData,
        })
      }

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Quét file đề thi không thành công')
      }

      if (!data.questions || data.questions.length === 0) {
        // Nếu có text nhưng chưa nhận diện được câu hỏi: Đưa text vào tab dán nhanh để giáo viên xem
        if (extractedText.trim()) {
          setPasteText(extractedText)
        }
        setError(data.warning || 'Không tìm thấy câu hỏi nào hợp lệ trong tệp. Nội dung đã được chuyển sang tab "Dán nhanh văn bản" để bạn xem và chỉnh sửa.')
        setIsScanning(false)
        return
      }

      // Chuyển đổi sang format của danh sách câu hỏi
      const newItems: ExamQuestionItem[] = data.questions.map((q: any, idx: number) => ({
        tempId: 'scanned_' + Date.now() + '_' + idx,
        skill: q.skill || 'READING',
        type: q.type === 'SHORT_ANSWER' ? 'SHORT_ANSWER' : 'MULTIPLE_CHOICE',
        difficulty: q.difficulty || 'MEDIUM',
        points: q.points || 1,
        text: q.text,
        passage: q.passage,
        options: q.options || [],
        explanation: q.explanation || '',
      }))

      setQuestions(prev => [...prev, ...newItems])
      setRawExtractedPreview(extractedText || data.rawTextPreview || null)
      setScanResultNotice(`Đã quét thành công ${newItems.length} câu hỏi từ tệp "${selectedFile.name}"!`)

      // Tự động gợi ý tiêu đề đề thi nếu chưa có
      if (!title.trim()) {
        const cleanName = selectedFile.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
        setTitle(cleanName)
      }
    } catch (err: any) {
      setError(err.message || 'Lỗi khi quét file đề thi')
    } finally {
      setIsScanning(false)
    }
  }

  const handleScanPasteText = async () => {
    if (!pasteText.trim()) {
      setError('Vui lòng dán nội dung đề thi vào ô văn bản')
      return
    }

    setIsScanning(true)
    setError(null)
    setScanResultNotice(null)

    try {
      const res = await fetch('/api/teacher/exams/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: pasteText }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Quét nội dung không thành công')
      }

      if (!data.questions || data.questions.length === 0) {
        setError(data.warning || 'Không nhận diện được câu hỏi nào từ văn bản đã dán')
        setIsScanning(false)
        return
      }

      const newItems: ExamQuestionItem[] = data.questions.map((q: any, idx: number) => ({
        tempId: 'paste_' + Date.now() + '_' + idx,
        skill: q.skill || 'READING',
        type: q.type === 'SHORT_ANSWER' ? 'SHORT_ANSWER' : 'MULTIPLE_CHOICE',
        difficulty: q.difficulty || 'MEDIUM',
        points: q.points || 1,
        text: q.text,
        passage: q.passage,
        options: q.options || [],
        explanation: q.explanation || '',
      }))

      setQuestions(prev => [...prev, ...newItems])
      setRawExtractedPreview(pasteText)
      setScanResultNotice(`Đã quét thành công ${newItems.length} câu hỏi từ văn bản dán!`)
      setPasteText('')
    } catch (err: any) {
      setError(err.message || 'Lỗi khi quét văn bản đề thi')
    } finally {
      setIsScanning(false)
    }
  }

  // ==========================================
  // THAO TÁC CÂU HỎI TRỰC TIẾP
  // ==========================================
  const handleAddNewQuestion = () => {
    const newItem: ExamQuestionItem = {
      tempId: 'manual_' + Date.now(),
      skill: 'READING',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'MEDIUM',
      points: 1,
      text: `Question ${questions.length + 1}: `,
      options: [
        { text: '', isCorrect: true, order: 0 },
        { text: '', isCorrect: false, order: 1 },
        { text: '', isCorrect: false, order: 2 },
        { text: '', isCorrect: false, order: 3 },
      ],
      explanation: '',
    }
    setQuestions(prev => [...prev, newItem])
  }

  const handleUpdateQuestion = (index: number, field: keyof ExamQuestionItem, value: any) => {
    setQuestions(prev => prev.map((q, i) => i === index ? { ...q, [field]: value } : q))
  }

  const handleSetCorrectOption = (qIndex: number, optIndex: number) => {
    setQuestions(prev => prev.map((q, i) => {
      if (i !== qIndex) return q
      const newOpts = q.options.map((opt, oIdx) => ({
        ...opt,
        isCorrect: oIdx === optIndex,
      }))
      return { ...q, options: newOpts }
    }))
  }

  const handleUpdateOptionText = (qIndex: number, optIndex: number, text: string) => {
    setQuestions(prev => prev.map((q, i) => {
      if (i !== qIndex) return q
      const newOpts = q.options.map((opt, oIdx) => oIdx === optIndex ? { ...opt, text } : opt)
      return { ...q, options: newOpts }
    }))
  }

  const handleAddOption = (qIndex: number) => {
    setQuestions(prev => prev.map((q, i) => {
      if (i !== qIndex) return q
      if (q.options.length >= 6) return q
      return {
        ...q,
        options: [...q.options, { text: '', isCorrect: false, order: q.options.length }]
      }
    }))
  }

  const handleRemoveOption = (qIndex: number, optIndex: number) => {
    setQuestions(prev => prev.map((q, i) => {
      if (i !== qIndex) return q
      if (q.options.length <= 2) return q
      const filtered = q.options.filter((_, oIdx) => oIdx !== optIndex)
      // Nếu phương án bị xóa là phương án đúng, gán lại phương án đầu tiên
      if (!filtered.some(o => o.isCorrect)) {
        filtered[0].isCorrect = true
      }
      return { ...q, options: filtered }
    }))
  }

  const handleDeleteQuestion = (index: number) => {
    setQuestions(prev => prev.filter((_, i) => i !== index))
  }

  const handleDuplicateQuestion = (index: number) => {
    const target = questions[index]
    const dup: ExamQuestionItem = {
      ...target,
      tempId: 'dup_' + Date.now(),
      text: target.text + ' (Bản sao)',
      options: target.options.map(o => ({ ...o })),
    }
    const nextList = [...questions]
    nextList.splice(index + 1, 0, dup)
    setQuestions(nextList)
  }

  const handleClearAllQuestions = () => {
    if (confirm('Bạn có chắc chắn muốn xóa toàn bộ câu hỏi trong đề này?')) {
      setQuestions([])
      setSelectedBankIds([])
    }
  }

  // ==========================================
  // THÊM TỪ NGÂN HÀNG CÂU HỎI
  // ==========================================
  const handleAddFromBank = () => {
    const selectedItems = availableQuestions.filter(q => selectedBankIds.includes(q.id))
    const mapped: ExamQuestionItem[] = selectedItems.map(q => ({
      id: q.id,
      tempId: 'bank_' + q.id,
      skill: q.skill as any,
      type: 'MULTIPLE_CHOICE',
      difficulty: q.difficulty as any,
      points: q.points || 1,
      text: q.text,
      options: [
        { text: 'Phương án A', isCorrect: true, order: 0 },
        { text: 'Phương án B', isCorrect: false, order: 1 },
      ],
      isFromBank: true,
    }))

    // Tránh trùng lặp
    const existingBankIds = new Set(questions.filter(q => q.isFromBank && q.id).map(q => q.id))
    const toAdd = mapped.filter(m => !existingBankIds.has(m.id))

    setQuestions(prev => [...prev, ...toAdd])
    setScanResultNotice(`Đã thêm ${toAdd.length} câu hỏi từ Ngân hàng vào đề thi!`)
    setSelectedBankIds([])
  }

  // ==========================================
  // LƯU VÀ XUẤT BẢN ĐỀ THI
  // ==========================================
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!title.trim()) {
      setError('Vui lòng nhập tiêu đề đề thi')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    if (questions.length === 0) {
      setError('Đề thi cần có ít nhất 1 câu hỏi. Vui lòng quét từ file, dán văn bản hoặc thêm câu hỏi thủ công.')
      window.scrollTo({ top: 300, behavior: 'smooth' })
      return
    }

    // Kiểm tra tính hợp lệ của từng câu
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      if (!q.isFromBank) {
        if (!q.text.trim()) {
          setError(`Câu số ${i + 1} chưa có nội dung câu hỏi`)
          return
        }
        if (q.type === 'SHORT_ANSWER') {
          // Đáp án có thể để trống, giáo viên điền sau
          continue
        }
        const hasOptions = q.options.filter(o => o.text.trim()).length >= 2
        if (!hasOptions) {
          setError(`Câu số ${i + 1} phải có ít nhất 2 phương án trả lời`)
          return
        }
        const hasCorrect = q.options.some(o => o.isCorrect && o.text.trim())
        if (!hasCorrect) {
          setError(`Câu số ${i + 1} chưa được chọn đáp án đúng`)
          return
        }
      }
    }

    setLoading(true)
    setError(null)

    try {
      // Phân loại: câu hỏi mới tự soạn/quét và câu hỏi lấy từ ngân hàng
      const newQuestions = questions.filter(q => !q.isFromBank).map(q => ({
        skill: q.skill,
        type: q.type,
        difficulty: q.difficulty,
        points: q.points,
        text: q.text,
        passage: q.passage,
        options: q.options.map(o => ({
          text: o.text,
          isCorrect: o.isCorrect,
          order: o.order,
        })),
        explanation: q.explanation,
      }))

      const questionIds = questions.filter(q => q.isFromBank && q.id).map(q => q.id!)

      const endpoint = isEditMode ? `/api/teacher/exams/${initialExam!.id}` : '/api/teacher/exams'
      const method = isEditMode ? 'PUT' : 'POST'

      const payload = {
        title,
        description,
        type,
        grade: parseInt(grade),
        duration: parseInt(duration),
        passingScore: parseFloat(passingScore),
        status,
        isPublic: Boolean(isPublic),
        startAt: startAt ? new Date(startAt).toISOString() : null,
        endAt: endAt ? new Date(endAt).toISOString() : null,
        maxAttempts: maxAttempts && parseInt(maxAttempts) > 0 ? parseInt(maxAttempts) : null,
        showResult: Boolean(showResult),
        assignedGrades: !isPublic ? assignedGrades : [],
        newQuestions,
        questionIds,
      }

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || (isEditMode ? 'Có lỗi khi cập nhật đề thi' : 'Có lỗi khi tạo đề thi'))
      }

      router.push(`/teacher/exams/${isEditMode ? initialExam!.id : ''}`)
      router.refresh()
    } catch (err: any) {
      setError(err.message || (isEditMode ? 'Không thể cập nhật đề thi' : 'Không thể tạo đề thi'))
      setLoading(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const letters = ['A', 'B', 'C', 'D', 'E', 'F']

  return (
    <form onSubmit={handleSubmit} className="space-y-8" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* Thông báo lỗi */}
      {error && (
        <div className="p-4 bg-[#F3DAD3] border-2 border-[#C1432E] text-[#C1432E] font-bold text-xs flex items-center justify-between gap-3 shadow-[3px_3px_0_#C1432E]">
          <div className="flex items-center gap-2">
            <HelpCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="p-1 hover:bg-[#C1432E] hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Thông báo thành công từ scan */}
      {scanResultNotice && (
        <div className="p-4 bg-[#DCE9E3] border-2 border-[#4C7A6B] text-[#4C7A6B] font-bold text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[3px_3px_0_#4C7A6B]">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>{scanResultNotice}</span>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            {rawExtractedPreview && (
              <button
                type="button"
                onClick={() => setShowExtractedModal(true)}
                className="px-2.5 py-1 bg-white border border-[#4C7A6B] text-[#4C7A6B] text-[11px] font-mono hover:bg-[#4C7A6B] hover:text-white transition-colors"
              >
                👁️ Xem văn bản đã đọc
              </button>
            )}
            <button type="button" onClick={() => setScanResultNotice(null)} className="p-1 hover:bg-[#4C7A6B] hover:text-white transition-colors">
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Modal xem trước văn bản gốc đã trích xuất */}
      {showExtractedModal && rawExtractedPreview && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[8px_8px_0_#1D2B4F] max-w-3xl w-full max-h-[85vh] flex flex-col">
            <div className="p-4 bg-[#FBF6EC] border-b-2 border-[#1D2B4F] flex items-center justify-between">
              <div className="font-bold font-serif text-base text-[#1D2B4F]">
                Văn bản gốc trích xuất từ file ({rawExtractedPreview.length} ký tự)
              </div>
              <button
                type="button"
                onClick={() => setShowExtractedModal(false)}
                className="p-1 hover:bg-[#C1432E] hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 font-mono text-xs text-[#1D2B4F] whitespace-pre-wrap leading-relaxed bg-[#FBF6EC]">
              {rawExtractedPreview}
            </div>
            <div className="p-4 bg-[#FFFDF7] border-t-2 border-[#1D2B4F] flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-[#6B7A94]">
                Bạn có thể sao chép văn bản này hoặc chuyển sang tab &quot;Dán nhanh văn bản&quot; để tự sửa.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPasteText(rawExtractedPreview)
                    setImportMode('PASTE')
                    setShowExtractedModal(false)
                  }}
                  className="px-3 py-1.5 bg-[#1D2B4F] text-white text-xs font-mono font-bold hover:bg-[#2A3C6B]"
                >
                  Chuyển sang tab Dán nhanh
                </button>
                <button
                  type="button"
                  onClick={() => setShowExtractedModal(false)}
                  className="px-3 py-1.5 border border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#E7DEC9]"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. THÔNG TIN CHUNG CỦA ĐỀ THI */}
      {/* ======================================================== */}
      <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-6 md:p-8 shadow-[6px_6px_0_#1D2B4F] space-y-6">
        <div className="border-b-2 border-dashed border-[#E7DEC9] pb-4">
          <h2 className="text-2xl font-bold font-serif text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
            1. Thông tin chung của đề thi
          </h2>
          <p className="text-xs text-[#6B7A94] mt-1">
            Thiết lập tiêu đề, phân loại, khối lớp và thời gian làm bài theo quy chuẩn
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
              Tiêu đề đề thi <span className="text-[#C1432E]">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="VD: Đề thi thử THPT Quốc Gia môn Tiếng Anh 2026 - Mã đề 101"
              className="w-full px-4 py-3 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-sm font-medium focus:outline-none focus:bg-white shadow-[2px_2px_0_#1D2B4F]"
            />
          </div>

          <div>
            <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
              Mô tả / Hướng dẫn làm bài
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Ghi chú về cấu trúc đề, thang điểm, hoặc lưu ý dặn dò thí sinh trước khi bấm bắt đầu làm bài..."
              className="w-full px-4 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-medium focus:outline-none focus:bg-white shadow-[2px_2px_0_#1D2B4F]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <div>
              <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
                Dạng đề thi
              </label>
              <select
                value={type}
                onChange={e => setType(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F]"
              >
                <option value="NATIONAL_MOCK">Thi thử THPT Quốc Gia</option>
                <option value="MID_TERM">Thi giữa học kỳ</option>
                <option value="FINAL_EXAM">Thi cuối học kỳ</option>
                <option value="MINI_TEST">Kiểm tra 15 phút</option>
                <option value="SKILL_PRACTICE">Luyện tập kỹ năng</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
                Khối lớp áp dụng
              </label>
              <select
                value={grade}
                onChange={e => setGrade(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F]"
              >
                <option value="12">Lớp 12 (Trọng tâm THPT)</option>
                <option value="11">Lớp 11</option>
                <option value="10">Lớp 10</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
                Thời gian làm bài
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="5"
                  max="180"
                  value={duration}
                  onChange={e => setDuration(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F]"
                />
                <span className="absolute right-3 top-2.5 text-xs font-mono text-[#6B7A94]">Phút</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
                Trạng thái xuất bản
              </label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F]"
              >
                <option value="PUBLISHED">Xuất bản ngay (Học sinh làm được)</option>
                <option value="DRAFT">Lưu bản nháp</option>
              </select>
            </div>
          </div>

          {/* Giai đoạn 3: Cài đặt giờ thi & Giới hạn làm bài */}
          <div className="pt-4 mt-2 border-t border-[#E7DEC9] space-y-4">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-[#C1432E]" />
              <h3 className="text-sm font-bold font-serif text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
                Cài đặt giờ thi & Giới hạn làm bài (Phase 3)
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
                  Mở đề lúc (startAt)
                </label>
                <input
                  type="datetime-local"
                  value={startAt}
                  onChange={e => setStartAt(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono shadow-[2px_2px_0_#1D2B4F]"
                />
                <span className="text-[10px] font-mono text-[#6B7A94] mt-1 block">Để trống = Mở tự do</span>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
                  Đóng đề lúc (endAt)
                </label>
                <input
                  type="datetime-local"
                  value={endAt}
                  onChange={e => setEndAt(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono shadow-[2px_2px_0_#1D2B4F]"
                />
                <span className="text-[10px] font-mono text-[#6B7A94] mt-1 block">Để trống = Không hết hạn</span>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
                  Số lần làm tối đa
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  placeholder="Không giới hạn"
                  value={maxAttempts}
                  onChange={e => setMaxAttempts(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono shadow-[2px_2px_0_#1D2B4F]"
                />
                <span className="text-[10px] font-mono text-[#6B7A94] mt-1 block">Ví dụ: 1 lần cho thi chính thức</span>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
                  Xem đáp án chi tiết
                </label>
                <select
                  value={showResult ? 'YES' : 'NO'}
                  onChange={e => setShowResult(e.target.value === 'YES')}
                  className="w-full px-3 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F]"
                >
                  <option value="YES">Xem ngay sau khi nộp</option>
                  <option value="NO">Ẩn đáp án (Chờ hết giờ thi chung)</option>
                </select>
                <span className="text-[10px] font-mono text-[#6B7A94] mt-1 block">Tránh lộ bài trong giờ thi</span>
              </div>
            </div>

            {/* Phân phối & Giao đề thi (ExamAssignment) */}
            <div className="p-4 bg-[#FBF6EC] border-2 border-[#1D2B4F] space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <span className="text-xs font-mono font-bold text-[#1D2B4F] uppercase">Chế độ giao bài:</span>
                  <p className="text-[11px] text-[#6B7A94]">
                    {isPublic
                      ? 'Đang mở công khai: Mọi học sinh đều có thể xem và tham gia thi thử.'
                      : 'Đang giao giới hạn: Chỉ những khối lớp hoặc học sinh được chọn mới thấy đề thi.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPublic(true)}
                    className={`px-3 py-1.5 text-xs font-mono font-bold border-2 transition-all ${
                      isPublic
                        ? 'bg-[#1D2B4F] text-white border-[#1D2B4F] shadow-[2px_2px_0_#C1432E]'
                        : 'bg-white text-[#1D2B4F] border-[#E7DEC9]'
                    }`}
                  >
                    Công khai (Tất cả)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPublic(false)
                      if (assignedGrades.length === 0) {
                        setAssignedGrades([parseInt(grade) || 12])
                      }
                    }}
                    className={`px-3 py-1.5 text-xs font-mono font-bold border-2 transition-all ${
                      !isPublic
                        ? 'bg-[#C1432E] text-white border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F]'
                        : 'bg-white text-[#1D2B4F] border-[#E7DEC9]'
                    }`}
                  >
                    Giao đích danh
                  </button>
                </div>
              </div>

              {!isPublic && (
                <div className="pt-3 border-t border-[#E7DEC9] space-y-2">
                  <label className="block text-[11px] font-mono font-bold uppercase text-[#1D2B4F]">
                    Giao bài cho Khối lớp:
                  </label>
                  <div className="flex items-center gap-4">
                    {[10, 11, 12].map(g => {
                      const isChecked = assignedGrades.includes(g)
                      return (
                        <label
                          key={g}
                          className={`flex items-center gap-2 px-3 py-1.5 border-2 text-xs font-mono font-bold cursor-pointer transition-all ${
                            isChecked
                              ? 'bg-[#4C7A6B] text-white border-[#4C7A6B] shadow-[2px_2px_0_#1D2B4F]'
                              : 'bg-white text-[#1D2B4F] border-[#E7DEC9]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              if (isChecked) {
                                setAssignedGrades(assignedGrades.filter(x => x !== g))
                              } else {
                                setAssignedGrades([...assignedGrades, g])
                              }
                            }}
                            className="hidden"
                          />
                          <span>Khối {g}</span>
                        </label>
                      )
                    })}
                  </div>
                  {assignedGrades.length === 0 && (
                    <span className="text-[11px] text-[#C1432E] font-mono block">
                      * Vui lòng chọn ít nhất 1 khối lớp để giao đề thi
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. CÔNG CỤ NHẬP & QUÉT ĐỀ THI TỰ ĐỘNG (DOCX, PDF, TEXT) */}
      {/* ======================================================== */}
      <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-6 md:p-8 shadow-[6px_6px_0_#1D2B4F] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-dashed border-[#E7DEC9] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={20} className="text-[#C1432E]" />
              <h2 className="text-2xl font-bold font-serif text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
                2. Nạp câu hỏi vào đề thi
              </h2>
            </div>
            <p className="text-xs text-[#6B7A94] mt-1">
              Tải file Word/PDF để tự động scan, dán văn bản nhanh hoặc chọn từ Ngân hàng câu hỏi
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowSampleGuide(!showSampleGuide)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold text-[#1D2B4F] border border-[#1D2B4F] bg-[#FBF6EC] hover:bg-[#E7DEC9] self-start sm:self-auto"
          >
            <HelpCircle size={14} />
            {showSampleGuide ? 'Đóng hướng dẫn mẫu' : 'Xem định dạng đề chuẩn'}
          </button>
        </div>

        {/* Hướng dẫn định dạng mẫu */}
        {showSampleGuide && (
          <div className="p-4 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs space-y-3 font-mono">
            <div className="font-bold text-[#C1432E] uppercase flex items-center gap-2">
              <CheckCircle2 size={15} /> Định dạng đề thi hệ thống hỗ trợ nhận diện tự động:
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] leading-relaxed">
              <div className="p-3 bg-white border border-[#E7DEC9]">
                <div className="font-bold text-[#1D2B4F] mb-1.5 underline">Kiểu 1: Đáp án & Lời giải đi liền câu</div>
                <pre className="whitespace-pre-wrap text-[#6B7A94]">
{`Câu 1: He was tired ______ he went to bed early.
A. so       B. but       C. although       D. because
Đáp án: A
Lời giải: Mệnh đề chỉ kết quả dùng liên từ "so".

Question 2: She has lived here ______ 2020.
A. for
B. since
C. in
D. at
Đáp án đúng: B`}
                </pre>
              </div>

              <div className="p-3 bg-white border border-[#E7DEC9]">
                <div className="font-bold text-[#1D2B4F] mb-1.5 underline">Kiểu 2: Bảng đáp án tổng hợp ở cuối đề</div>
                <pre className="whitespace-pre-wrap text-[#6B7A94]">
{`Câu 1: What is the main idea?
A. Text 1   B. Text 2   C. Text 3   D. Text 4
Câu 2: The word "it" refers to...
A. Dog      B. Cat      C. Bird     D. Fish

------------------------
BẢNG ĐÁP ÁN:
1.A   2.B   3.C   4.D`}
                </pre>
              </div>

              <div className="p-3 bg-white border border-[#4C7A6B]/50 md:col-span-2">
                <div className="font-bold text-[#4C7A6B] mb-1.5 flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 bg-[#4C7A6B] text-white text-[10px]">ĐẶC BIỆT</span>
                  <span>Kiểu 3: Dạng bài tập Gạch chân (Phát âm, Tìm lỗi sai, Từ đồng nghĩa/trái nghĩa)</span>
                </div>
                <div className="space-y-1 text-[#1D2B4F]">
                  <p>• <strong>File Word (.docx):</strong> Bạn chỉ cần bôi đen chữ cái/từ rồi bấm <u>Ctrl + U</u> (gạch chân). Hệ thống tự động chuyển thành nét gạch chân chuẩn.</p>
                  <p>• <strong>Dán văn bản (Paste):</strong> Bọc chữ cái cần gạch chân bằng thẻ <code>&lt;u&gt;...&lt;/u&gt;</code></p>
                  <div className="mt-2 p-2 bg-[#FBF6EC] border border-[#E7DEC9] text-[#6B7A94]">
                    <div>Ví dụ phát âm: A. cl&lt;u&gt;ea&lt;/u&gt;n &nbsp; B. pl&lt;u&gt;ea&lt;/u&gt;se &nbsp; C. h&lt;u&gt;ea&lt;/u&gt;d &nbsp; D. m&lt;u&gt;ea&lt;/u&gt;t</div>
                    <div>Ví dụ tìm lỗi sai: She &lt;u&gt;has lived&lt;/u&gt; (A) here &lt;u&gt;since&lt;/u&gt; (B) 10 years (C)...</div>
                  </div>
                </div>
              </div>

              {/* Kiểu 4: Viết lại câu / Bị động (REVISION / PASSIVE VOICE) */}
              <div className="p-3 bg-white border border-[#E3A73B]">
                <div className="font-bold text-[#1D2B4F] mb-1.5 flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 bg-[#E3A73B] text-white text-[10px]">KIỂU 4</span>
                  <span className="underline">Viết lại câu / Bị động (Passive Voice)</span>
                </div>
                <pre className="whitespace-pre-wrap text-[#6B7A94] text-[10.5px]">
{`REVISION UNIT 1+2
Change the following sentences into the passive voice.
1. Students are planting more trees around the school to improve the environment.
→ More trees are being planted around the school to improve the environment.
2. The local government built a new community centre last year.
→ A new community centre was built by the local government last year.
3. People have used this area for public activities for many years.
→ This area has been used for public activities for many years.`}
                </pre>
                <div className="text-[10px] text-[#C1432E] mt-2">
                  * Ghi chú: Dòng mũi tên <strong>→</strong> là đáp án câu viết lại. Có thể thêm A, B, C, D trắc nghiệm hoặc để học sinh tự điền.
                </div>
              </div>

              {/* Kiểu 5: Điền từ vào chỗ trống từ hộp từ (FILL IN THE BLANK FROM BOX) */}
              <div className="p-3 bg-white border border-[#2563EB]">
                <div className="font-bold text-[#1D2B4F] mb-1.5 flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 bg-[#2563EB] text-white text-[10px]">KIỂU 5</span>
                  <span className="underline">Điền từ vào ô trống từ Hộp từ vựng</span>
                </div>
                <pre className="whitespace-pre-wrap text-[#6B7A94] text-[10.5px]">
{`Fill in each blank with ONE suitable word or phrase from the box.
character – strengthen – gratitude – raise awareness – table manners

1. Taking care of younger children is an important ________ for older brothers and sisters in some families.
A. responsibility*  B. character  C. gratitude  D. table manners
2. Doing household chores can help children develop a responsible ________ and become more independent.
A. character*  B. values  C. carbon footprint  D. gratitude
3. Parents should teach their children important family ________ such as respect, honesty, and responsibility.
A. values*  B. table manners  C. strengthen  D. pick up`}
                </pre>
                <div className="text-[10px] text-[#2563EB] mt-2">
                  * Ghi chú: Kèm dấu <strong>*</strong> ngay sau đáp án đúng (VD: <code>A. responsibility*</code>) hoặc để Bảng đáp án ở cuối.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mode Selector Tabs */}
        <div className="flex border-b-2 border-[#1D2B4F] gap-2">
          <button
            type="button"
            onClick={() => setImportMode('FILE')}
            className={`px-4 py-2.5 font-mono text-xs font-bold border-t-2 border-l-2 border-r-2 transition-all flex items-center gap-2 ${
              importMode === 'FILE'
                ? 'bg-[#1D2B4F] text-white border-[#1D2B4F] -mb-[2px] shadow-[2px_0_0_#1D2B4F]'
                : 'bg-[#FBF6EC] text-[#1D2B4F] border-[#E7DEC9] hover:bg-[#E7DEC9]'
            }`}
          >
            <FileUp size={16} /> TẢI FILE ĐỀ THI (.DOCX / .PDF / .TXT)
          </button>

          <button
            type="button"
            onClick={() => setImportMode('PASTE')}
            className={`px-4 py-2.5 font-mono text-xs font-bold border-t-2 border-l-2 border-r-2 transition-all flex items-center gap-2 ${
              importMode === 'PASTE'
                ? 'bg-[#1D2B4F] text-white border-[#1D2B4F] -mb-[2px] shadow-[2px_0_0_#1D2B4F]'
                : 'bg-[#FBF6EC] text-[#1D2B4F] border-[#E7DEC9] hover:bg-[#E7DEC9]'
            }`}
          >
            <FileText size={16} /> DÁN NHANH VĂN BẢN
          </button>

          <button
            type="button"
            onClick={() => setImportMode('BANK')}
            className={`px-4 py-2.5 font-mono text-xs font-bold border-t-2 border-l-2 border-r-2 transition-all flex items-center gap-2 ${
              importMode === 'BANK'
                ? 'bg-[#1D2B4F] text-white border-[#1D2B4F] -mb-[2px] shadow-[2px_0_0_#1D2B4F]'
                : 'bg-[#FBF6EC] text-[#1D2B4F] border-[#E7DEC9] hover:bg-[#E7DEC9]'
            }`}
          >
            <BookOpen size={16} /> CHỌN TỪ NGÂN HÀNG ({availableQuestions.length})
          </button>
        </div>

        {/* TAB 1: UPLOAD FILE DOCX / PDF */}
        {importMode === 'FILE' && (
          <div className="space-y-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#1D2B4F] bg-[#FBF6EC] p-8 text-center cursor-pointer hover:bg-[#F3ECE0] transition-colors group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".docx,.pdf,.txt"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="w-14 h-14 mx-auto mb-3 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] flex items-center justify-center text-[#1D2B4F] group-hover:scale-105 transition-transform">
                <Upload size={24} />
              </div>

              <div className="font-bold text-sm text-[#1D2B4F]">
                {selectedFile ? (
                  <span className="text-[#4C7A6B] flex items-center justify-center gap-1.5 font-mono">
                    <CheckCircle2 size={16} /> Đã chọn tệp: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                  </span>
                ) : (
                  'Nhấp chuột hoặc kéo thả file đề thi vào đây'
                )}
              </div>
              <p className="text-xs text-[#6B7A94] mt-1 font-mono">
                Hỗ trợ tệp Microsoft Word (.docx), Adobe Acrobat (.pdf) hoặc tệp văn bản thuần (.txt)
              </p>
            </div>

            {selectedFile && (
              <div className="flex items-center justify-between gap-3 p-4 bg-[#FFFDF7] border-2 border-[#1D2B4F]">
                <div className="text-xs font-mono text-[#1D2B4F]">
                  Tệp sẵn sàng: <strong>{selectedFile.name}</strong>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null)
                      if (fileInputRef.current) fileInputRef.current.value = ''
                    }}
                    className="px-3 py-1.5 border border-[#1D2B4F] text-xs font-mono font-bold hover:bg-[#F3DAD3] text-[#C1432E]"
                  >
                    Hủy tệp
                  </button>

                  <button
                    type="button"
                    disabled={isScanning}
                    onClick={handleScanFile}
                    className="flex items-center gap-2 px-5 py-2 bg-[#C1432E] text-white font-mono font-bold text-xs border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#A83724] disabled:opacity-50"
                  >
                    {isScanning ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" />
                        ĐANG QUÉT VÀ BÓC TÁCH CÂU HỎI...
                      </>
                    ) : (
                      <>
                        <Sparkles size={14} />
                        QUÉT & TỰ ĐỘNG ĐIỀN VÀO ĐỀ THI
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PASTE TEXT */}
        {importMode === 'PASTE' && (
          <div className="space-y-4">
            <textarea
              rows={8}
              value={pasteText}
              onChange={e => setPasteText(e.target.value)}
              placeholder="Dán toàn bộ văn bản đề thi của bạn vào đây (bao gồm Câu hỏi, A. B. C. D., Đáp án, Lời giải)..."
              className="w-full p-4 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs font-mono focus:outline-none focus:bg-white shadow-[2px_2px_0_#1D2B4F] leading-relaxed"
            />

            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-[#6B7A94]">
                Hệ thống sẽ tự nhận diện câu hỏi, 4 phương án, đáp án đúng và lời giải chi tiết.
              </span>

              <button
                type="button"
                disabled={isScanning || !pasteText.trim()}
                onClick={handleScanPasteText}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#C1432E] text-white font-mono font-bold text-xs border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#A83724] disabled:opacity-50"
              >
                {isScanning ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    ĐANG PHÂN TÍCH VĂN BẢN...
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    QUÉT VĂN BẢN VÀO ĐỀ THI
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: CHỌN TỪ NGÂN HÀNG CÂU HỎI */}
        {importMode === 'BANK' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                placeholder="Tìm kiếm câu hỏi trong ngân hàng..."
                value={bankSearch}
                onChange={e => setBankSearch(e.target.value)}
                className="flex-1 min-w-[200px] px-3.5 py-2 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs text-[#1D2B4F] font-mono shadow-[2px_2px_0_#1D2B4F]"
              />

              <select
                value={bankSkillFilter}
                onChange={e => setBankSkillFilter(e.target.value)}
                className="px-3 py-2 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs font-mono font-bold text-[#1D2B4F]"
              >
                <option value="ALL">Tất cả kỹ năng</option>
                <option value="READING">Reading</option>
                <option value="LISTENING">Listening</option>
                <option value="GRAMMAR">Grammar</option>
                <option value="VOCABULARY">Vocabulary</option>
              </select>

              <button
                type="button"
                disabled={selectedBankIds.length === 0}
                onClick={handleAddFromBank}
                className="px-4 py-2 bg-[#4C7A6B] text-white font-mono font-bold text-xs border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#3C6457] disabled:opacity-50 flex items-center gap-1.5"
              >
                <Plus size={14} /> THÊM {selectedBankIds.length} CÂU ĐÃ CHỌN
              </button>
            </div>

            <div className="max-h-[350px] overflow-y-auto space-y-2 border-2 border-[#E7DEC9] p-2 bg-[#FBF6EC]">
              {availableQuestions
                .filter(q => (bankSkillFilter === 'ALL' || q.skill === bankSkillFilter) && (!bankSearch || q.text.toLowerCase().includes(bankSearch.toLowerCase())))
                .map(q => {
                  const isChecked = selectedBankIds.includes(q.id)
                  return (
                    <div
                      key={q.id}
                      onClick={() => {
                        setSelectedBankIds(prev => isChecked ? prev.filter(id => id !== q.id) : [...prev, q.id])
                      }}
                      className={`p-3 border cursor-pointer transition-colors flex items-start justify-between gap-3 text-xs ${
                        isChecked ? 'bg-[#DCE9E3] border-[#4C7A6B]' : 'bg-white border-[#E7DEC9] hover:border-[#1D2B4F]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 bg-[#1D2B4F] text-white">{q.skill}</span>
                          <span className="font-mono text-[10px] text-[#6B7A94]">{q.difficulty}</span>
                          <span className="font-mono text-[10px] text-[#E3A73B] font-bold">{q.points} điểm</span>
                        </div>
                        <p className="line-clamp-2 text-[#1D2B4F]">{q.text}</p>
                      </div>

                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="w-4 h-4 accent-[#4C7A6B] mt-1"
                      />
                    </div>
                  )
                })}
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 3. DANH SÁCH CÂU HỎI TRONG ĐỀ THI (LIVE QUESTION BUILDER) */}
      {/* ======================================================== */}
      <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-6 md:p-8 shadow-[6px_6px_0_#1D2B4F] space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-dashed border-[#E7DEC9] pb-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold font-serif text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
                3. Danh sách câu hỏi của Đề thi
              </h2>
              <span
                className="px-2.5 py-0.5 text-xs font-mono font-bold bg-[#C1432E] text-white border border-[#1D2B4F]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                {questions.length} CÂU
              </span>
            </div>
            <p className="text-xs text-[#6B7A94] mt-1">
              Bạn có thể trực tiếp sửa nội dung, đổi đáp án đúng, thêm lời giải hoặc bổ sung câu hỏi mới
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              onClick={handleAddNewQuestion}
              className="px-3.5 py-2 bg-[#4C7A6B] text-white text-xs font-mono font-bold border-2 border-[#1D2B4F] hover:bg-[#3C6457] shadow-[2px_2px_0_#1D2B4F] flex items-center gap-1.5"
            >
              <Plus size={15} /> THÊM CÂU THỦ CÔNG
            </button>

            {questions.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllQuestions}
                className="px-3 py-2 bg-white text-[#C1432E] text-xs font-mono font-bold border-2 border-[#E7DEC9] hover:border-[#C1432E] flex items-center gap-1"
              >
                <Trash2 size={14} /> Xóa tất cả
              </button>
            )}
          </div>
        </div>

        {/* Danh sách câu hỏi */}
        {questions.length === 0 ? (
          <div className="p-12 text-center border-2 border-dashed border-[#E7DEC9] bg-[#FBF6EC] space-y-3">
            <BookOpen size={36} className="mx-auto text-[#6B7A94] opacity-50" />
            <div className="font-serif text-lg font-bold text-[#1D2B4F]">Đề thi hiện chưa có câu hỏi nào</div>
            <p className="text-xs text-[#6B7A94] font-mono max-w-md mx-auto">
              Hãy tải lên tệp .docx/.pdf đề thi ở Mục 2 để hệ thống tự động bóc tách, dán văn bản hoặc bấm "Thêm câu thủ công".
            </p>
            <button
              type="button"
              onClick={handleAddNewQuestion}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-[#1D2B4F] text-white text-xs font-mono font-bold hover:bg-[#2A3C6B]"
            >
              <Plus size={14} /> THÊM CÂU HỎI ĐẦU TIÊN
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {(() => {
              // Gom các câu hỏi liên tiếp có chung đoạn văn Reading
              const groups: (
                | { type: 'READING_BLOCK'; passage: string; items: { q: ExamQuestionItem; qIdx: number }[] }
                | { type: 'SINGLE'; q: ExamQuestionItem; qIdx: number }
              )[] = []

              let currentReadingBlock: { passage: string; items: { q: ExamQuestionItem; qIdx: number }[] } | null = null

              questions.forEach((q, qIdx) => {
                if (q.passage && q.passage.trim()) {
                  if (currentReadingBlock && currentReadingBlock.passage === q.passage) {
                    currentReadingBlock.items.push({ q, qIdx })
                  } else {
                    if (currentReadingBlock) {
                      groups.push({
                        type: 'READING_BLOCK',
                        passage: currentReadingBlock.passage,
                        items: currentReadingBlock.items,
                      })
                    }
                    currentReadingBlock = { passage: q.passage, items: [{ q, qIdx }] }
                  }
                } else {
                  if (currentReadingBlock) {
                    groups.push({
                      type: 'READING_BLOCK',
                      passage: currentReadingBlock.passage,
                      items: currentReadingBlock.items,
                    })
                    currentReadingBlock = null
                  }
                  groups.push({ type: 'SINGLE', q, qIdx })
                }
              })

              if (currentReadingBlock) {
                const finalBlock: { passage: string; items: { q: ExamQuestionItem; qIdx: number }[] } = currentReadingBlock
                groups.push({
                  type: 'READING_BLOCK',
                  passage: finalBlock.passage,
                  items: finalBlock.items,
                })
              }

              return groups.map((group, gIdx) => {
                if (group.type === 'READING_BLOCK') {
                  const firstIdx = group.items[0].qIdx
                  const lastIdx = group.items[group.items.length - 1].qIdx
                  const groupIndices = group.items.map(it => it.qIdx)

                  return (
                    <div
                      key={`reading_group_${gIdx}`}
                      className="border-3 border-[#1D2B4F] bg-[#FAF5EC] shadow-[6px_6px_0_#1D2B4F] p-4 md:p-6 space-y-6"
                    >
                      {/* Reading Passage Header */}
                      <div className="p-4 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-2 border-dashed border-[#E7DEC9] pb-3">
                          <div className="flex items-center gap-2">
                            <BookOpen size={20} className="text-[#C1432E]" />
                            <h3 className="font-serif font-bold text-base md:text-lg text-[#1D2B4F]">
                              BÀI ĐỌC HIỂU (Áp dụng cho Câu {firstIdx + 1} - Câu {lastIdx + 1})
                            </h3>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 text-xs font-mono font-bold bg-[#4C7A6B] text-white">
                              {group.items.length} CÂU HỎI TRONG BÀI ĐỌC
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm('Bạn có chắc muốn tách bài đọc này ra khỏi các câu hỏi?')) {
                                  groupIndices.forEach(idx => handleUpdateQuestion(idx, 'passage', ''))
                                }
                              }}
                              className="text-xs font-mono text-[#C1432E] hover:underline"
                            >
                              Tách bài đọc
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1.5">
                            Nội dung bài đọc (Toàn bộ nhóm câu hỏi phía dưới sử dụng chung bài đọc này):
                          </label>
                          <textarea
                            rows={6}
                            value={group.passage}
                            onChange={e => {
                              const newPassage = e.target.value
                              groupIndices.forEach(idx => handleUpdateQuestion(idx, 'passage', newPassage))
                            }}
                            placeholder="Reading passage / announcement / advertisement text in English..."
                            className="w-full p-3.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs font-mono leading-relaxed focus:outline-none focus:bg-white"
                          />
                          {/<u>|\*\*|\*/.test(group.passage) && (
                            <div className="mt-2 p-2.5 bg-white border border-dashed border-[#1D2B4F]/30 text-xs leading-relaxed">
                              <div className="text-[10px] font-mono font-bold text-[#6B7A94] uppercase mb-1">
                                Xem trước gạch chân / in đậm trong bài đọc:
                              </div>
                              <FormattedText text={group.passage} as="div" className="whitespace-pre-line text-[#1D2B4F]" />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Danh sách các câu hỏi con của bài đọc */}
                      <div className="space-y-4 pl-2 md:pl-4 border-l-4 border-[#C1432E]">
                        <div className="text-xs font-mono font-bold uppercase text-[#6B7A94]">
                          Các câu hỏi thuộc bài đọc trên:
                        </div>

                        {group.items.map(({ q, qIdx }) => {
                          const isCollapsed = collapsedMap[q.tempId] || false

                          return (
                            <div
                              key={q.tempId}
                              className="border-2 border-[#1D2B4F] bg-[#FFFDF7] shadow-[3px_3px_0_#1D2B4F]"
                            >
                              <div className="p-3 bg-[#FBF6EC] border-b-2 border-[#1D2B4F] flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono font-bold text-xs bg-[#1D2B4F] text-white px-2 py-0.5">
                                    Câu {qIdx + 1}
                                  </span>

                                  <select
                                    value={q.difficulty}
                                    onChange={e => handleUpdateQuestion(qIdx, 'difficulty', e.target.value)}
                                    className="px-2 py-0.5 text-xs font-mono bg-white border border-[#1D2B4F] text-[#6B7A94]"
                                  >
                                    <option value="EASY">Dễ</option>
                                    <option value="MEDIUM">Trung bình</option>
                                    <option value="HARD">Khó</option>
                                  </select>

                                  <div className="flex items-center gap-1 text-xs font-mono">
                                    <span className="text-[#6B7A94]">Điểm:</span>
                                    <input
                                      type="number"
                                      step="0.1"
                                      min="0.1"
                                      max="10"
                                      value={q.points}
                                      onChange={e => handleUpdateQuestion(qIdx, 'points', parseFloat(e.target.value) || 1)}
                                      className="w-12 px-1 py-0.5 text-xs font-mono font-bold bg-white border border-[#1D2B4F] text-center"
                                    />
                                  </div>

                                  <span className="font-mono text-xs font-bold text-[#1D2B4F] truncate max-w-[200px] hidden sm:inline">
                                    {q.text}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    title="Nhân bản câu này"
                                    onClick={() => handleDuplicateQuestion(qIdx)}
                                    className="p-1 hover:bg-[#E7DEC9] text-[#1D2B4F]"
                                  >
                                    <Copy size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    title="Xóa câu hỏi này"
                                    onClick={() => handleDeleteQuestion(qIdx)}
                                    className="p-1 text-[#C1432E] hover:bg-[#F3DAD3]"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setCollapsedMap(prev => ({ ...prev, [q.tempId]: !isCollapsed }))}
                                    className="p-1 hover:bg-[#E7DEC9]"
                                  >
                                    {isCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                                  </button>
                                </div>
                              </div>

                              {!isCollapsed && (
                                <div className="p-4 space-y-3">
                                  <div>
                                    <label className="block text-[11px] font-mono font-bold text-[#1D2B4F] mb-1">
                                      Nội dung câu hỏi:
                                    </label>
                                    <input
                                      type="text"
                                      value={q.text}
                                      onChange={e => handleUpdateQuestion(qIdx, 'text', e.target.value)}
                                      className="w-full px-3 py-1.5 bg-[#FBF6EC] border border-[#1D2B4F] text-xs font-mono focus:outline-none"
                                    />
                                    {/<u>|\*\*|\*/.test(q.text) && (
                                      <div className="mt-1 px-2.5 py-1 bg-white border border-dashed border-[#1D2B4F]/30 text-xs text-[#1D2B4F] flex items-center gap-1.5">
                                        <span className="text-[10px] font-mono font-bold uppercase bg-[#1D2B4F] text-white px-1">Hiển thị:</span>
                                        <FormattedText text={q.text} />
                                      </div>
                                    )}
                                  </div>

                                  {/* Các phương án */}
                                  <div>
                                    <div className="flex items-center justify-between mb-1">
                                      <label className="text-[11px] font-mono font-bold text-[#1D2B4F]">
                                        Các phương án trả lời (chọn chữ cái ở đáp án đúng):
                                      </label>
                                    </div>
                                    <div className={`grid gap-2.5 ${optionsAreWide(q.options) ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'}`}>
                                      {q.options.map((opt, optIdx) => {
                                        const letter = letters[optIdx] || `${optIdx + 1}`
                                        return (
                                          <div
                                            key={optIdx}
                                            className={`flex items-center gap-2 p-2 border-2 transition-all ${
                                              opt.isCorrect
                                                ? 'bg-[#DCE9E3] border-[#4C7A6B] shadow-[2px_2px_0_#4C7A6B]'
                                                : 'bg-[#FBF6EC] border-[#1D2B4F]'
                                            }`}
                                          >
                                            <button
                                              type="button"
                                              onClick={() => handleSetCorrectOption(qIdx, optIdx)}
                                              className={`w-7 h-7 shrink-0 font-mono font-bold text-xs flex items-center justify-center border-2 transition-transform hover:scale-105 ${
                                                opt.isCorrect
                                                  ? 'bg-[#4C7A6B] text-white border-[#4C7A6B] shadow-sm'
                                                  : 'bg-white text-[#1D2B4F] border-[#1D2B4F]'
                                              }`}
                                              title="Đánh dấu đáp án đúng"
                                            >
                                              {letter}
                                            </button>
                                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                                              <input
                                                type="text"
                                                value={opt.text}
                                                onChange={e => handleUpdateOptionText(qIdx, optIdx, e.target.value)}
                                                placeholder={`Option ${letter}...`}
                                                className="w-full bg-transparent px-1 py-0.5 text-xs text-[#1D2B4F] font-mono focus:outline-none"
                                              />
                                              {/<u>|\*\*|\*/.test(opt.text) && (
                                                <div className="text-[11px] text-[#1D2B4F] px-1 bg-white/80 border-t border-dashed border-[#4C7A6B]/40 pt-0.5" title="Xem trước gạch chân">
                                                  <FormattedText text={opt.text} />
                                                </div>
                                              )}
                                            </div>
                                            {opt.isCorrect && (
                                              <span className="text-[10px] font-mono font-bold text-[#4C7A6B] px-1.5 py-0.5 bg-white border border-[#4C7A6B] shrink-0">
                                                ĐÚNG
                                              </span>
                                            )}
                                          </div>
                                        )
                                      })}
                                    </div>
                                  </div>

                                  {/* Lời giải chi tiết */}
                                  <div>
                                    <label className="block text-[11px] font-mono font-bold text-[#1D2B4F] mb-1">
                                      Lời giải chi tiết / Hướng dẫn giải:
                                    </label>
                                    <textarea
                                      rows={2}
                                      value={q.explanation || ''}
                                      onChange={e => handleUpdateQuestion(qIdx, 'explanation', e.target.value)}
                                      placeholder="Giải thích lý do chọn đáp án này..."
                                      className="w-full px-3 py-1.5 bg-[#FBF6EC] border border-[#1D2B4F] text-xs font-mono focus:outline-none"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                }

                // SINGLE QUESTION CARD
                const q = group.q
                const qIdx = group.qIdx
                const isCollapsed = collapsedMap[q.tempId] || false

                return (
                  <div
                    key={q.tempId}
                    className="border-2 border-[#1D2B4F] bg-[#FFFDF7] shadow-[4px_4px_0_#1D2B4F] transition-all"
                  >
                    <div className="p-4 bg-[#FBF6EC] border-b-2 border-[#1D2B4F] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono font-bold text-sm bg-[#1D2B4F] text-white px-2.5 py-0.5">
                          Câu {qIdx + 1}
                        </span>

                        <select
                          value={q.skill}
                          onChange={e => handleUpdateQuestion(qIdx, 'skill', e.target.value)}
                          className="px-2 py-0.5 text-xs font-mono font-bold bg-white border border-[#1D2B4F] text-[#1D2B4F]"
                        >
                          <option value="READING">Reading</option>
                          <option value="LISTENING">Listening</option>
                          <option value="GRAMMAR">Grammar</option>
                          <option value="VOCABULARY">Vocabulary</option>
                          <option value="WRITING">Writing</option>
                        </select>

                        <select
                          value={q.difficulty}
                          onChange={e => handleUpdateQuestion(qIdx, 'difficulty', e.target.value)}
                          className="px-2 py-0.5 text-xs font-mono bg-white border border-[#1D2B4F] text-[#6B7A94]"
                        >
                          <option value="EASY">Dễ</option>
                          <option value="MEDIUM">Trung bình</option>
                          <option value="HARD">Khó</option>
                        </select>

                        <div className="flex items-center gap-1 text-xs font-mono">
                          <span className="text-[#6B7A94]">Điểm:</span>
                          <input
                            type="number"
                            step="0.1"
                            min="0.1"
                            max="10"
                            value={q.points}
                            onChange={e => handleUpdateQuestion(qIdx, 'points', parseFloat(e.target.value) || 1)}
                            className="w-14 px-1.5 py-0.5 text-xs font-mono font-bold bg-white border border-[#1D2B4F] text-center"
                          />
                        </div>

                        {q.isFromBank && (
                          <span className="px-2 py-0.5 text-[10px] font-mono bg-[#E7DEC9] text-[#1D2B4F] font-bold">
                            Từ ngân hàng
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          title="Nhân bản câu này"
                          onClick={() => handleDuplicateQuestion(qIdx)}
                          className="p-1.5 text-[#1D2B4F] hover:bg-[#E7DEC9] border border-transparent hover:border-[#1D2B4F]"
                        >
                          <Copy size={14} />
                        </button>

                        <button
                          type="button"
                          title="Xóa câu hỏi này"
                          onClick={() => handleDeleteQuestion(qIdx)}
                          className="p-1.5 text-[#C1432E] hover:bg-[#F3DAD3] border border-transparent hover:border-[#C1432E]"
                        >
                          <Trash2 size={14} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setCollapsedMap(prev => ({ ...prev, [q.tempId]: !isCollapsed }))}
                          className="p-1.5 text-[#1D2B4F] hover:bg-[#E7DEC9] border border-transparent hover:border-[#1D2B4F]"
                        >
                          {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                        </button>
                      </div>
                    </div>

                    {!isCollapsed && (
                      <div className="p-4 md:p-6 space-y-4">
                        <div>
                          <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1">
                            Nội dung câu hỏi <span className="text-[#C1432E]">*</span>
                          </label>
                          <textarea
                            rows={2}
                            value={q.text}
                            onChange={e => handleUpdateQuestion(qIdx, 'text', e.target.value)}
                            placeholder={`Question ${qIdx + 1}: ...`}
                            className="w-full px-3.5 py-2.5 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs font-medium focus:outline-none focus:bg-white leading-relaxed"
                          />
                          {/<u>|\*\*|\*/.test(q.text) && (
                            <div className="mt-1.5 px-3 py-1.5 bg-white border border-dashed border-[#1D2B4F]/30 text-xs text-[#1D2B4F] flex items-center gap-2">
                              <span className="text-[10px] font-mono font-bold uppercase bg-[#1D2B4F] text-white px-1.5 py-0.5 shrink-0">
                                Hiển thị thực tế:
                              </span>
                              <FormattedText text={q.text} />
                            </div>
                          )}
                        </div>

                        {/* Options */}
                        {q.type === 'SHORT_ANSWER' ? (
                          <div className="space-y-2 pt-1">
                            <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F]">
                              Đáp án <span className="text-[#C1432E]">*</span> (học sinh tự điền/viết lại câu)
                            </label>
                            <input
                              type="text"
                              value={q.options[0]?.text || ''}
                              onChange={e => handleUpdateOptionText(qIdx, 0, e.target.value)}
                              placeholder="Nhập đáp án đúng..."
                              className="w-full px-3.5 py-2.5 bg-[#DCE9E3] border-2 border-[#4C7A6B] text-xs font-medium focus:outline-none focus:bg-white shadow-[2px_2px_0_#4C7A6B]"
                            />
                          </div>
                        ) : (
                        <div className="space-y-2.5 pt-1">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F]">
                              Các phương án trả lời <span className="text-[#C1432E]">*</span> (Chọn chấm tròn ở đáp án đúng)
                            </label>

                            {q.options.length < 6 && (
                              <button
                                type="button"
                                onClick={() => handleAddOption(qIdx)}
                                className="text-[11px] font-mono font-bold text-[#4C7A6B] hover:underline flex items-center gap-1"
                              >
                                <Plus size={13} /> Thêm phương án ({letters[q.options.length]})
                              </button>
                            )}
                          </div>

                          <div className={`grid gap-3 ${optionsAreWide(q.options) ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                            {q.options.map((opt, optIdx) => {
                              const letter = letters[optIdx] || `${optIdx + 1}`

                              return (
                                <div
                                  key={optIdx}
                                  className={`flex items-center gap-2 p-2 border-2 transition-all ${
                                    opt.isCorrect
                                      ? 'bg-[#DCE9E3] border-[#4C7A6B] shadow-[2px_2px_0_#4C7A6B]'
                                      : 'bg-[#FBF6EC] border-[#1D2B4F]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleSetCorrectOption(qIdx, optIdx)}
                                    className={`w-7 h-7 shrink-0 font-mono font-bold text-xs flex items-center justify-center border-2 transition-transform hover:scale-105 ${
                                      opt.isCorrect
                                        ? 'bg-[#4C7A6B] border-[#4C7A6B] text-white shadow-sm'
                                        : 'bg-white border-[#1D2B4F] text-[#1D2B4F]'
                                    }`}
                                  >
                                    {letter}
                                  </button>

                                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                                    <input
                                      type="text"
                                      value={opt.text}
                                      onChange={e => handleUpdateOptionText(qIdx, optIdx, e.target.value)}
                                      placeholder={`Option ${letter}...`}
                                      className="w-full bg-transparent px-1 py-0.5 text-xs text-[#1D2B4F] font-medium focus:outline-none"
                                    />
                                    {/<u>|\*\*|\*/.test(opt.text) && (
                                      <div className="text-[11px] text-[#1D2B4F] px-1 bg-white/80 border-t border-dashed border-[#4C7A6B]/40 pt-0.5" title="Xem trước gạch chân">
                                        <FormattedText text={opt.text} />
                                      </div>
                                    )}
                                  </div>

                                  {opt.isCorrect && (
                                    <span className="text-[10px] font-mono font-bold text-[#4C7A6B] px-1.5 py-0.5 bg-white border border-[#4C7A6B] shrink-0">
                                      ĐÚNG
                                    </span>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                        )}

                        {/* Lời giải */}
                        <div className="pt-1">
                          <label className="block text-xs font-mono font-bold uppercase text-[#1D2B4F] mb-1">
                            Lời giải chi tiết / Hướng dẫn giải
                          </label>
                          <textarea
                            rows={2}
                            value={q.explanation || ''}
                            onChange={e => handleUpdateQuestion(qIdx, 'explanation', e.target.value)}
                            placeholder="Giải thích lý do chọn đáp án này..."
                            className="w-full px-3 py-2 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-xs font-medium focus:outline-none focus:bg-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )
              })
            })()}
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 4. SUBMIT / BOTTOM BAR CỐ ĐỊNH */}
      {/* ======================================================== */}
      <div className="sticky bottom-4 z-20 flex items-center justify-between gap-4 p-5 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[6px_6px_0_#1D2B4F]">
        <Link
          href="/teacher/exams"
          className="flex items-center gap-2 px-5 py-2.5 bg-[#FFFDF7] text-[#1D2B4F] font-bold text-xs font-mono border-2 border-[#1D2B4F] hover:bg-[#E7DEC9] shadow-[2px_2px_0_#1D2B4F]"
        >
          <ArrowLeft size={16} /> HỦY BỎ
        </Link>

        <div className="flex items-center gap-4">
          <div className="hidden sm:block text-right font-mono text-xs">
            <span className="text-[#6B7A94]">Tổng cộng: </span>
            <strong className="text-[#1D2B4F] font-bold text-sm">{questions.length}</strong> câu hỏi
            <span className="mx-2 text-[#E7DEC9]">|</span>
            <span className="text-[#6B7A94]">Tổng điểm: </span>
            <strong className="text-[#C1432E] font-bold text-sm">
              {questions.reduce((acc, q) => acc + (q.points || 1), 0).toFixed(1)}
            </strong>
          </div>

          <button
            type="submit"
            disabled={loading || questions.length === 0}
            className="flex items-center gap-2.5 px-8 py-3 bg-[#C1432E] text-white font-bold text-sm font-mono border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] hover:bg-[#A83724] disabled:opacity-50 transition-all cursor-pointer"
          >
            <Save size={18} />
            {loading ? (isEditMode ? 'ĐANG CẬP NHẬT...' : 'ĐANG LƯU ĐỀ THI...') : (isEditMode ? `CẬP NHẬT ĐỀ THI (${questions.length} CÂU)` : `LƯU VÀ XUẤT BẢN ĐỀ THI (${questions.length} CÂU)`)}
          </button>
        </div>
      </div>
    </form>
  )
}
