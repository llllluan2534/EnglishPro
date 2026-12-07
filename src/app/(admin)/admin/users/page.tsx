'use client'

import { useState, useEffect, useCallback } from 'react'
import { Search, Lock, Unlock, Loader2, Shield, UserCheck } from 'lucide-react'
import { toast } from 'sonner'

interface AdminUserRow {
  id: string
  name: string
  email: string
  role: 'STUDENT' | 'TEACHER' | 'ADMIN'
  grade: number | null
  isActive: boolean
  createdAt: string
  _count: {
    examAttempts: number
    lessonProgress: number
    createdExams: number
    createdLessons: number
  }
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [loading, setLoading] = useState(true)
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (roleFilter !== 'ALL') params.set('role', roleFilter)
      if (search.trim()) params.set('search', search.trim())
      const res = await fetch(`/api/admin/users?${params}`)
      const data = await res.json()
      if (res.ok) {
        setUsers(data.users ?? [])
      } else {
        toast.error(data.error || 'Không thể tải danh sách người dùng')
      }
    } catch {
      toast.error('Lỗi kết nối máy chủ')
    } finally {
      setLoading(false)
    }
  }, [roleFilter, search])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const handleUpdateUser = async (
    userId: string,
    payload: { isActive?: boolean; role?: 'STUDENT' | 'TEACHER' | 'ADMIN' }
  ) => {
    setUpdatingId(userId)
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, ...payload }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Cập nhật tài khoản thành công')
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, ...data.user } : u))
        )
      } else {
        toast.error(data.error || 'Cập nhật thất bại')
      }
    } catch {
      toast.error('Lỗi kết nối khi cập nhật')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý Người dùng</h1>
          <p className="text-sm text-slate-500 mt-1">
            Khóa/mở tài khoản và phân quyền truy cập hệ thống ({users.length} tài khoản)
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-2xl border border-slate-200">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo họ tên hoặc email..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900"
          />
        </div>
        <div className="flex gap-2">
          {['ALL', 'STUDENT', 'TEACHER', 'ADMIN'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${roleFilter === r
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              {r === 'ALL' ? 'Tất cả' : r}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
            <Loader2 className="animate-spin" size={20} />
            <span className="text-sm">Đang tải danh sách người dùng...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-16 text-slate-400 text-sm">
            Không tìm thấy người dùng phù hợp.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <th className="py-3.5 px-5">Người dùng</th>
                <th className="py-3.5 px-4">Vai trò</th>
                <th className="py-3.5 px-4">Khối / Hoạt động</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-5 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5">
                    <div className="font-semibold text-slate-900">{u.name}</div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      disabled={updatingId === u.id}
                      value={u.role}
                      onChange={(e) =>
                        handleUpdateUser(u.id, {
                          role: e.target.value as 'STUDENT' | 'TEACHER' | 'ADMIN',
                        })
                      }
                      className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-slate-900"
                    >
                      <option value="STUDENT">STUDENT</option>
                      <option value="TEACHER">TEACHER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    {u.role === 'STUDENT' ? (
                      <span>
                        {u.grade ? `Lớp ${u.grade}` : 'Chưa chọn lớp'} · {u._count.examAttempts} bài thi ·{' '}
                        {u._count.lessonProgress} bài học
                      </span>
                    ) : (
                      <span>
                        {u._count.createdLessons} bài giảng · {u._count.createdExams} đề thi
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    {u.isActive ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        <UserCheck size={12} /> Hoạt động
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700">
                        <Shield size={12} /> Đã khóa
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      disabled={updatingId === u.id}
                      onClick={() => handleUpdateUser(u.id, { isActive: !u.isActive })}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${u.isActive
                          ? 'bg-red-50 text-red-600 hover:bg-red-100'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                    >
                      {u.isActive ? (
                        <>
                          <Lock size={13} /> Khóa
                        </>
                      ) : (
                        <>
                          <Unlock size={13} /> Mở khóa
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
