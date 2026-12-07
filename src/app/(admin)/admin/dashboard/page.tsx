import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Users, BookOpen, FileText, Clock, ShieldCheck, ArrowRight } from 'lucide-react'

export default async function AdminDashboard() {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const [
    totalUsers,
    studentCount,
    teacherCount,
    publishedLessons,
    pendingLessons,
    publishedExams,
    pendingExams,
    totalAttempts,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: 'STUDENT' } }),
    prisma.user.count({ where: { role: 'TEACHER' } }),
    prisma.lesson.count({ where: { status: 'PUBLISHED' } }),
    prisma.lesson.count({ where: { status: 'PENDING' } }),
    prisma.exam.count({ where: { status: 'PUBLISHED' } }),
    prisma.exam.count({ where: { status: 'PENDING' } }),
    prisma.examAttempt.count({ where: { submittedAt: { not: null } } }),
  ])

  const pendingTotal = pendingLessons + pendingExams

  return (
    <div className="max-w-7xl mx-auto space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-red-600">
            Trung tâm điều hành
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Quản trị Hệ thống EnglishPro
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Theo dõi người dùng, kiểm duyệt nội dung học tập và hiệu suất toàn hệ thống.
          </p>
        </div>

        {pendingTotal > 0 && (
          <Link
            href="/admin/content"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-600 text-white text-sm font-semibold rounded-xl hover:bg-red-700 transition-colors shrink-0"
          >
            <Clock size={16} />
            <span>{pendingTotal} nội dung chờ duyệt</span>
            <ArrowRight size={15} />
          </Link>
        )}
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-6 bg-slate-900 text-white rounded-2xl shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Tổng người dùng</span>
            <Users size={18} />
          </div>
          <p className="text-3xl font-bold">{totalUsers}</p>
          <p className="text-xs text-slate-400 mt-2">
            {studentCount} học sinh · {teacherCount} giáo viên
          </p>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Bài học công khai</span>
            <BookOpen size={18} className="text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{publishedLessons}</p>
          <p className="text-xs text-amber-600 font-medium mt-2">
            {pendingLessons} bài đang chờ duyệt
          </p>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Đề thi công khai</span>
            <FileText size={18} className="text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{publishedExams}</p>
          <p className="text-xs text-amber-600 font-medium mt-2">
            {pendingExams} đề đang chờ duyệt
          </p>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider">Lượt nộp bài thi</span>
            <ShieldCheck size={18} className="text-purple-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{totalAttempts}</p>
          <p className="text-xs text-emerald-600 font-medium mt-2">
            Hệ thống hoạt động ổn định
          </p>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Link
          href="/admin/users"
          className="p-6 bg-white border border-slate-200 rounded-2xl hover:border-slate-900 transition-all group"
        >
          <h3 className="text-lg font-bold text-slate-900 group-hover:text-red-600 transition-colors">
            Quản lý Người dùng →
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Tra cứu tài khoản, khóa/mở quyền truy cập và phân quyền Học sinh / Giáo viên / Admin.
          </p>
        </Link>

        <Link
          href="/admin/content"
          className="p-6 bg-white border border-slate-200 rounded-2xl hover:border-slate-900 transition-all group"
        >
          <h3 className="text-lg font-bold text-slate-900 group-hover:text-red-600 transition-colors">
            Kiểm duyệt Nội dung →
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Duyệt xuất bản (PUBLISHED) hoặc lưu trữ (ARCHIVED) bài giảng, chủ đề và đề thi từ giáo viên.
          </p>
        </Link>

        <Link
          href="/admin/reports"
          className="p-6 bg-white border border-slate-200 rounded-2xl hover:border-slate-900 transition-all group"
        >
          <h3 className="text-lg font-bold text-slate-900 group-hover:text-red-600 transition-colors">
            Báo cáo & Thống kê →
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Phân tích phổ điểm trung bình, tỷ lệ đạt và mức độ tương tác của học sinh theo khối lớp.
          </p>
        </Link>
      </div>
    </div>
  )
}
