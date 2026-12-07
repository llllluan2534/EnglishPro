'use client'

import { useState, useEffect, use } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react'
import ExamResult, { ExamResultData } from '@/components/exam/ExamResult'

interface Props {
  params: Promise<{ examId: string }>
}

export default function ExamResultPage({ params }: Props) {
  const resolvedParams = use(params)
  const examId = resolvedParams.examId
  const searchParams = useSearchParams()
  const attemptId = searchParams.get('attemptId')

  const [result, setResult] = useState<ExamResultData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!attemptId) {
      setError('Không tìm thấy mã lần làm bài (attemptId).')
      setLoading(false)
      return
    }

    async function fetchResult() {
      try {
        const res = await fetch(`/api/exams/attempts/${attemptId}`)
        const data = await res.json()

        if (!res.ok || data.error) {
          setError(data.error || 'Không thể tải kết quả bài thi.')
          return
        }

        setResult(data.attempt)
      } catch (err) {
        console.error(err)
        setError('Lỗi kết nối khi tải kết quả.')
      } finally {
        setLoading(false)
      }
    }

    fetchResult()
  }, [attemptId])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-[#C1432E]" />
        <p className="font-mono text-sm text-[#6B7A94]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
          Đang nạp kết quả bài thi...
        </p>
      </div>
    )
  }

  if (error || !result) {
    return (
      <div className="max-w-xl mx-auto my-20 p-8 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[6px_6px_0_#1D2B4F] text-center">
        <AlertCircle size={44} className="text-[#C1432E] mx-auto mb-4" />
        <h2 className="text-xl font-bold font-serif text-[#1D2B4F] mb-2" style={{ fontFamily: "'Fraunces', serif" }}>
          Lỗi hiển thị kết quả
        </h2>
        <p className="text-sm text-[#6B7A94] mb-6">{error || 'Không tìm thấy dữ liệu kết quả.'}</p>
        <Link
          href="/exam"
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#1D2B4F] text-white font-mono font-bold text-xs"
        >
          <ArrowLeft size={16} /> Quay lại danh sách đề thi
        </Link>
      </div>
    )
  }

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        :root{
          --paper:#FBF6EC; --paper-line:#E7DEC9; --ink:#1D2B4F; --ink-soft:#6B7A94;
          --red:#C1432E; --gold:#E3A73B; --green:#4C7A6B; --card:#FFFDF7;
        }
        .studio-exam-result {
          background:var(--paper);
          background-image:linear-gradient(var(--paper-line) 1px, transparent 1px);
          background-size:100% 34px;
          font-family:'Inter',sans-serif;
          color:var(--ink);
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }
        .studio-exam-result * { box-sizing:border-box; }
        .studio-exam-result .page {
          max-width:1180px;
          width: 100%;
          margin:0 auto;
          padding:40px 32px 80px 96px;
          position:relative;
          flex: 1;
          min-height: 100vh;
        }
        .studio-exam-result .margin-rule {
          position:absolute; left:56px; top:0; bottom:0; width:2px; background:var(--red); opacity:.55; pointer-events: none;
        }
        .studio-exam-result .margin-rule::before {
          content:''; position:absolute; left:-5px; top:0; width:12px; height:12px; border-radius:50%; background:var(--red);
        }
        html[data-sidebar-collapsed="true"] .studio-exam-result .page {
          margin-left: 0 !important;
          margin-right: auto !important;
          max-width: 1440px !important;
          padding-left: 72px !important;
        }
        html[data-sidebar-collapsed="true"] .studio-exam-result .margin-rule {
          left: 36px !important;
        }
        @media (max-width:860px){
          .studio-exam-result .page {padding-left:56px; padding-right:20px;}
          .studio-exam-result .margin-rule {left:24px;}
        }
        @media (max-width:640px){
          .studio-exam-result .page {padding:24px 16px 60px 32px !important;}
          .studio-exam-result .margin-rule {left:14px !important; opacity:.35 !important;}
        }
        `,
        }}
      />
      <div className="studio-exam-result">
        <div className="page">
          <div className="margin-rule" />
          <ExamResult data={result} />
        </div>
      </div>
    </>
  )
}
