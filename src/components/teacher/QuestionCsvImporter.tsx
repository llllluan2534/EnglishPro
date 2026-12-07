'use client'

import { useState } from 'react'
import { Upload, Download, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'

interface QuestionCsvImporterProps {
  onSuccess?: (importedCount: number) => void
}

const SAMPLE_CSV = `skill,type,difficulty,question,optionA,optionB,optionC,optionD,correctLetter,explanation,tags
GRAMMAR,MULTIPLE_CHOICE,EASY,"She ___ to school every day.",go,goes,going,gone,B,"Chủ ngữ ngôi thứ 3 số ít chia hiện tại đơn thêm -es.","tenses;present-simple"
VOCABULARY,MULTIPLE_CHOICE,MEDIUM,"Choose the closest meaning to 'enormous':",tiny,huge,weak,narrow,B,"Enormous = huge (khổng lồ).","synonyms;unit-1"`

function parseCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

export default function QuestionCsvImporter({ onSuccess }: QuestionCsvImporterProps) {
  const [importing, setImporting] = useState(false)
  const [summary, setSummary] = useState<{ count: number; error?: string } | null>(null)

  const handleDownloadTemplate = () => {
    const blob = new Blob(['\uFEFF' + SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'englishpro_questions_template.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImporting(true)
    setSummary(null)

    try {
      const text = await file.text()
      const lines = text
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .filter((l) => l.trim().length > 0)

      if (lines.length < 2) {
        throw new Error('File CSV cần có dòng tiêu đề và ít nhất 1 câu hỏi.')
      }

      const questions = lines.slice(1).map((line) => {
        const cols = parseCsvLine(line)
        const [
          skill = 'GRAMMAR',
          type = 'MULTIPLE_CHOICE',
          difficulty = 'MEDIUM',
          questionText = '',
          optA = '',
          optB = '',
          optC = '',
          optD = '',
          correctLetter = 'A',
          explanation = '',
          tagsRaw = '',
        ] = cols

        const letterIdx = ['A', 'B', 'C', 'D'].indexOf(correctLetter.toUpperCase())
        const options = [optA, optB, optC, optD]
          .filter((t) => t.length > 0)
          .map((t, idx) => ({
            text: t,
            isCorrect: idx === (letterIdx >= 0 ? letterIdx : 0),
            order: idx,
          }))

        return {
          skill: skill.toUpperCase(),
          type: type.toUpperCase(),
          difficulty: difficulty.toUpperCase(),
          content: { text: questionText },
          explanation: explanation || null,
          tags: tagsRaw
            ? tagsRaw
                .split(';')
                .map((t) => t.trim())
                .filter(Boolean)
            : [],
          status: 'PUBLISHED',
          points: 1,
          options,
        }
      })

      const res = await fetch('/api/teacher/questions/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Import thất bại')
      }

      setSummary({ count: data.importedCount })
      toast.success(`Đã import thành công ${data.importedCount} câu hỏi!`)
      onSuccess?.(data.importedCount)
    } catch (err: any) {
      setSummary({ count: 0, error: err.message })
      toast.error(err.message || 'Lỗi đọc file CSV')
    } finally {
      setImporting(false)
      e.target.value = ''
    }
  }

  return (
    <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] p-5 shadow-[4px_4px_0_#1D2B4F] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-mono font-bold text-sm text-[#1D2B4F] uppercase">
            Import câu hỏi hàng loạt từ CSV
          </h3>
          <p className="text-xs text-[#6B7A94] mt-0.5">
            Tải file mẫu chuẩn, điền câu hỏi trên Excel/Google Sheets và lưu dạng CSV UTF-8 để nhập nhanh.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-2 border-2 border-[#1D2B4F] bg-[#FBF6EC] text-[#1D2B4F] font-mono text-xs font-bold hover:bg-[#E7DEC9] cursor-pointer"
          >
            <Download size={14} /> Tải file mẫu CSV
          </button>

          <label className="inline-flex items-center gap-1.5 px-4 py-2 border-2 border-[#1D2B4F] bg-[#1D2B4F] text-white font-mono text-xs font-bold hover:bg-[#2A3C6B] cursor-pointer">
            {importing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            <span>{importing ? 'Đang nhập...' : 'Chọn file CSV'}</span>
            <input
              type="file"
              accept=".csv,text/csv"
              disabled={importing}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {summary && (
        <div
          className={`p-3 border-2 text-xs font-mono flex items-center gap-2 ${
            summary.error
              ? 'bg-[#F3DAD3] border-[#C1432E] text-[#C1432E]'
              : 'bg-[#DCE9E3] border-[#4C7A6B] text-[#2E5A4C]'
          }`}
        >
          {summary.error ? (
            <>
              <AlertCircle size={15} />
              <span>{summary.error}</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={15} />
              <span>Đã nhập thành công {summary.count} câu hỏi vào ngân hàng câu hỏi.</span>
            </>
          )}
        </div>
      )}
    </div>
  )
}

