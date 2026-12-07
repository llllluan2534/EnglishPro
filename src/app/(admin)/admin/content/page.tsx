'use client'

import { useState, useEffect, useCallback } from 'react'
import { CheckCircle2, Archive, Loader2, BookOpen, FileText, FolderOpen } from 'lucide-react'
import { toast } from 'sonner'

type ContentStatus = 'DRAFT' | 'PENDING' | 'PUBLISHED' | 'ARCHIVED'

export default function AdminContentPage() {
  const [statusFilter, setStatusFilter] = useState<'ALL' | ContentStatus>('ALL')
  const [activeTab, setActiveTab] = useState<'LESSON' | 'EXAM' | 'TOPIC'>('LESSON')
  const [data, setData] = useState<{ lessons: any[]; exams: any[]; topics: any[] }>({
    lessons: [],
    exams: [],
    topics: [],
  })
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const fetchContent = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'ALL') params.set('status', statusFilter)
      const res = await fetch(`/api/admin/content?${params}`)
      const json = await res.json()
      if (res.ok) {
        setData({
          lessons: json.lessons ?? [],
          exams: json.exams ?? [],
          topics: json.topics ?? [],
        })
      } else {
        toast.error(json.error || 'Không thể tải danh sách nội dung')
      }
    } catch {
      toast.error('Lỗi kết nối máy chủ')
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    fetchContent()
  }, [fetchContent])

  const handleStatusChange = async (
    entityType: 'LESSON' | 'EXAM' | 'TOPIC',
    id: string,
    status: ContentStatus
  ) => {
    setUpdatingId(id)
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityType, id, status }),
      })
      const json = await res.json()
      if (res.ok) {
        toast.success(`Đã chuyển trạng thái sang ${status}`)
        fetchContent()
      } else {
        toast.error(json.error || 'Cập nhật thất bại')
      }
    } catch {
      toast.error('Lỗi kết nối')
    } finally {
      setUpdatingId(null)
    }
  }

  const items =
    activeTab === 'LESSON'
      ? data.lessons
      : activeTab === 'EXAM'
        ? data.exams
        : data.topics

  const statusBadge = (status: ContentStatus) => {
    const map: Record<ContentStatus, string> = {
      PUBLISHED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
      DRAFT: 'bg-slate-100 text-slate-600 border-slate-200',
      ARCHIVED: 'bg-red-50 text-red-700 border-red-200',
    }
    return map[status] || map.DRAFT
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Kiểm duyệt Kho Nội dung</h1>
        <p className="text-sm text-slate-500 mt-1">
          Duyệt xuất bản (PENDING → PUBLISHED) hoặc lưu trữ (ARCHIVED) bài học, đề thi và chủ đề.
        </p>
      </div>

      {/* Tabs + Status Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('LESSON')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${activeTab === 'LESSON' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
              }`}
          >
            <BookOpen size={14} /> Bài học ({data.lessons.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('EXAM')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${activeTab === 'EXAM' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
              }`}
          >
            <FileText size={14} /> Đề thi ({data.exams.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('TOPIC')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${activeTab === 'TOPIC' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
              }`}
          >
            <FolderOpen size={14} /> Chủ đề ({data.topics.length})
          </button>
        </div>

        <div className="flex gap-1.5">
          {(['ALL', 'PENDING', 'PUBLISHED', 'DRAFT', 'ARCHIVED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${statusFilter === st
                  ? 'bg-red-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              {st === 'ALL' ? 'Tất cả' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Content List */}
      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
            <Loader2 className="animate-spin" size={20} />
            <span className="text-sm">Đang tải danh sách nội dung...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 text-slate-400 text-sm">
            Không có nội dung nào ở trạng thái này.
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70"
            >
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-bold text-slate-900">{item.title}</h3>
                  <span
                    className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full border ${statusBadge(
                      item.status
                    )}`}
                  >
                    {item.status}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-3">
                  {item.author?.name && <span>Tác giả: {item.author.name}</span>}
                  {item.topic?.title && (
                    <span>
                      Chủ đề: {item.topic.title} (Lớp {item.topic.grade})
                    </span>
                  )}
                  {item.grade && <span>Khối {item.grade}</span>}
                  {item.skill && <span>Kỹ năng: {item.skill}</span>}
                  {item.type && <span>Loại: {item.type}</span>}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {item.status !== 'PUBLISHED' && (
                  <button
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() => handleStatusChange(activeTab, item.id, 'PUBLISHED')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 size={14} /> Duyệt xuất bản
                  </button>
                )}
                {item.status !== 'ARCHIVED' && (
                  <button
                    type="button"
                    disabled={updatingId === item.id}
                    onClick={() => handleStatusChange(activeTab, item.id, 'ARCHIVED')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold hover:bg-red-50 hover:text-red-600 cursor-pointer disabled:opacity-50"
                  >
                    <Archive size={14} /> Lưu trữ
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
