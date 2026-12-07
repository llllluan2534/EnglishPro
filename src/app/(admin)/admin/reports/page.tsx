import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { BarChart3, Award, CheckCircle2, Users } from 'lucide-react'

export default async function AdminReportsPage() {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const [
    attempts,
    topExams,
    gradeDistribution,
    completedLessonsCount,
  ] = await Promise.all([
    prisma.examAttempt.findMany({
      where: { submittedAt: { not: null } },
      select: { score: true, isPassed: true, timeSpent: true },
    }),
    prisma.exam.findMany({
      where: { status: 'PUBLISHED' },
      take: 8,
      orderBy: { attempts: { _count: 'desc' } },
      select: {
        id: true,
        title: true,
        grade: true,
        type: true,
        _count: { select: { attempts: true } },
      },
    }),
    prisma.user.groupBy({
      by: ['grade'],
      where: { role: 'STUDENT' },
      _count: { id: true },
    }),
    prisma.lessonProgress.count({ where: { isCompleted: true } }),
  ])

  const totalAttempts = attempts.length
  const avgScore =
    totalAttempts > 0
      ? (attempts.reduce((acc, a) => acc + (a.score ?? 0), 0) / totalAttempts).toFixed(2)
      : '0.00'
  const passCount = attempts.filter((a) => a.isPassed).length
  const passRate = totalAttempts > 0 ? Math.round((passCount / totalAttempts) * 100) : 0

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Báo cáo & Thống kê Toàn hệ thống</h1>
        <p className="text-sm text-slate-500 mt-1">
          Tổng hợp chỉ số học tập, kết quả thi thử và phân bố học sinh theo khối lớp.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-6 bg-white border border-slate-200 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase">Điểm TB toàn hệ thống</span>
            <Award size={18} className="text-amber-500" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{avgScore} / 10</p>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase">Tỷ lệ đạt yêu cầu</span>
            <CheckCircle2 size={18} className="text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-emerald-600">{passRate}%</p>
          <p className="text-xs text-slate-400 mt-1">{passCount}/{totalAttempts} lượt thi đạt</p>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase">Lượt hoàn thành bài học</span>
            <BarChart3 size={18} className="text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{completedLessonsCount}</p>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-2xl">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase">Phân bố khối lớp</span>
            <Users size={18} className="text-purple-600" />
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {gradeDistribution.map((g) => (
              <span
                key={String(g.grade)}
                className="px-2.5 py-1 text-xs font-bold bg-slate-100 text-slate-700 rounded-lg"
              >
                {g.grade ? `Lớp ${g.grade}` : 'Khác'}: {g._count.id}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Top Exams Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-bold text-slate-900">Đề thi được làm nhiều nhất</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {topExams.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">Chưa có dữ liệu đề thi.</div>
          ) : (
            topExams.map((exam, idx) => (
              <div key={exam.id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{exam.title}</p>
                    <p className="text-xs text-slate-500">
                      Lớp {exam.grade} · {exam.type}
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold shrink-0">
                  {exam._count.attempts} lượt thi
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
