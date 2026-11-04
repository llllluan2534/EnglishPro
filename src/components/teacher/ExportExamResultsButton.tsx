'use client'

import React, { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'

export interface StudentResultRow {
  index: number
  studentId: string
  name: string
  email: string
  grade: string
  score: number | string
  correctCount: number
  totalQuestions: number
  timeSpentFormatted: string
  submittedAtFormatted: string
  resultStatus: 'ĐẠT' | 'CHƯA ĐẠT'
}

interface ExportExamResultsButtonProps {
  examTitle: string
  examGrade: number
  data: StudentResultRow[]
}

export default function ExportExamResultsButton({
  examTitle,
  examGrade,
  data,
}: ExportExamResultsButtonProps) {
  const [isExporting, setIsExporting] = useState(false)

  const handleExportCSV = () => {
    try {
      setIsExporting(true)

      const headers = [
        'STT',
        'Mã học sinh',
        'Họ và tên',
        'Email',
        'Khối lớp',
        'Điểm số (Thang 10)',
        'Số câu đúng',
        'Tổng số câu',
        'Thời gian làm bài',
        'Thời gian nộp bài',
        'Kết quả',
      ]

      // Format CSV rows, escaping commas and quotes
      const escapeField = (val: string | number) => {
        const str = String(val ?? '')
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`
        }
        return str
      }

      const rows = data.map((item) => [
        escapeField(item.index),
        escapeField(item.studentId),
        escapeField(item.name),
        escapeField(item.email),
        escapeField(item.grade),
        escapeField(typeof item.score === 'number' ? item.score.toFixed(1) : item.score),
        escapeField(item.correctCount),
        escapeField(item.totalQuestions),
        escapeField(item.timeSpentFormatted),
        escapeField(item.submittedAtFormatted),
        escapeField(item.resultStatus),
      ])

      const csvContent =
        '\uFEFF' + // UTF-8 BOM for Microsoft Excel Windows compatibility
        [headers.join(','), ...rows.map((row) => row.join(','))].join('\r\n')

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      // Safe filename
      const sanitizedTitle = examTitle
        .replace(/[^a-zA-Z0-9_\u00C0-\u024F\u1EA0-\u1EF9]/gi, '_')
        .slice(0, 30)
      const today = new Date().toISOString().slice(0, 10)
      link.href = url
      link.setAttribute('download', `BangDiem_${sanitizedTitle}_Lop${examGrade}_${today}.csv`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Export error:', err)
      alert('Có lỗi xảy ra khi xuất file CSV.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <button
      onClick={handleExportCSV}
      disabled={isExporting || data.length === 0}
      title={data.length === 0 ? 'Chưa có bài làm nào để xuất dữ liệu' : 'Tải xuống bảng điểm CSV'}
      className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-mono font-bold border-2 transition-all shadow-[2px_2px_0_#1D2B4F] ${
        data.length === 0
          ? 'bg-[#E7DEC9] text-[#6B7A94] border-[#6B7A94] cursor-not-allowed shadow-none'
          : 'bg-[#FFFDF7] text-[#1D2B4F] border-[#1D2B4F] hover:bg-[#E7DEC9] active:translate-x-0.5 active:translate-y-0.5'
      }`}
      style={{ fontFamily: "'JetBrains Mono', monospace" }}
    >
      {isExporting ? (
        <>
          <Loader2 size={14} className="animate-spin text-[#1D2B4F]" />
          ĐANG XUẤT CSV...
        </>
      ) : (
        <>
          <Download size={14} className="text-[#1D2B4F]" />
          XUẤT BẢNG ĐIỂM (CSV / EXCEL)
        </>
      )}
    </button>
  )
}
