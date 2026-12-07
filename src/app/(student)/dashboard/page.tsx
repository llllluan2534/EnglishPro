import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { Flame, Layers, Trophy, TrendingUp } from 'lucide-react'

async function getDashboardData(userId: string) {
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  // Lấy thông tin user (đặc biệt là khối lớp grade)
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { grade: true },
  })

  const [
    userXP,
    streak,
    dueCount,
    topics,
    completedProgress,
    xpGrowthResult,
    userBadges,
    allBadges,
    assignedExams
  ] = await Promise.all([
    prisma.userXP.findUnique({ where: { userId } }),
    prisma.streak.findUnique({ where: { userId } }),
    prisma.flashcardReview.count({
      where: {
        userId,
        nextReviewAt: { lte: new Date() },
        ...(user?.grade
          ? { vocabulary: { lesson: { topic: { grade: user.grade } } } }
          : {}),
      },
    }),
    prisma.topic.findMany({
      where: {
        status: 'PUBLISHED',
        ...(user?.grade ? { grade: user.grade } : {}),
      },
      orderBy: [{ grade: 'asc' }, { order: 'asc' }],
      take: 4,
      include: {
        _count: { select: { lessons: true } },
        lessons: { select: { id: true } }
      },
    }),
    prisma.lessonProgress.findMany({
      where: { userId, isCompleted: true },
      select: { lessonId: true }
    }),
    prisma.xPHistory.aggregate({
      where: {
        userId,
        createdAt: { gte: sevenDaysAgo }
      },
      _sum: { amount: true }
    }),
    prisma.userBadge.findMany({
      where: { userId },
      include: { badge: true },
      orderBy: { earnedAt: 'desc' },
      take: 3
    }),
    prisma.badge.findMany({
      take: 3,
      orderBy: { xpReward: 'asc' }
    }),
    // Đề thi được giao đích danh cho học sinh này (chỉ trong khối lớp của học sinh)
    prisma.exam.findMany({
      where: {
        status: 'PUBLISHED',
        ...(user?.grade ? { grade: user.grade } : {}),
        assignedTo: {
          some: {
            OR: [
              { userId },
              ...(user?.grade ? [{ grade: user.grade }] : []),
            ],
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 3,
      include: {
        sections: {
          include: {
            questions: { select: { id: true } },
          },
        },
        attempts: {
          where: { userId, submittedAt: { not: null } },
          orderBy: { score: 'desc' },
          take: 1,
        },
      },
    })
  ])

  // Count users with higher weeklyXP
  const higherRankCount = await prisma.userXP.count({
    where: {
      weeklyXP: { gt: userXP?.weeklyXP ?? 0 }
    }
  })

  // Map completed lessons for quick progress calculation
  const completedSet = new Set(completedProgress.map(p => p.lessonId))

  const topicsWithProgress = topics.map(t => {
    const total = t.lessons.length
    const completed = t.lessons.filter(l => completedSet.has(l.id)).length
    const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0
    return {
      id: t.id,
      title: t.title,
      description: t.description,
      grade: t.grade,
      lessonCount: total,
      progressPercent
    }
  })

  // Format badges to display
  let displayBadges: Array<{ name: string; description: string; isEarned: boolean; iconText: string }> = []
  if (userBadges.length > 0) {
    displayBadges = userBadges.map(ub => ({
      name: ub.badge.name,
      description: ub.badge.description,
      isEarned: true,
      iconText: ub.badge.name.substring(0, 2).toUpperCase()
    }))
  } else {
    // If not earned yet, show targets
    displayBadges = allBadges.map((b, i) => ({
      name: b.name,
      description: b.description,
      isEarned: false,
      iconText: `0${i + 1}`
    }))
  }

  const weeklyRank = higherRankCount + 1
  const weeklyXPGrowth = xpGrowthResult._sum.amount ?? (userXP?.weeklyXP ?? 0)

  return {
    userGrade: user?.grade ?? null,
    userXP,
    streak,
    dueCount,
    topics: topicsWithProgress,
    weeklyRank,
    weeklyXPGrowth,
    displayBadges,
    assignedExams,
  }
}

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) return null

  const {
    userGrade,
    userXP,
    streak,
    dueCount,
    topics,
    weeklyRank,
    weeklyXPGrowth,
    displayBadges,
    assignedExams,
  } = await getDashboardData(session.user.id)

  const totalXP = userXP?.totalXP ?? 0
  const level = Math.max(1, Math.floor(Math.sqrt(totalXP / 50)))
  const firstName = session.user.name?.split(' ').pop() ?? 'bạn'

  // Get current date string
  const today = new Date()
  const days = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7']
  const dayName = days[today.getDay()]

  // Calculate week number
  const startDate = new Date(today.getFullYear(), 0, 1)
  const daysPassed = Math.floor((today.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000))
  const weekNumber = Math.ceil((today.getDay() + 1 + daysPassed) / 7)

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap');
        
        :root{
          --paper:#FBF6EC;
          --paper-line:#E7DEC9;
          --ink:#1D2B4F;
          --ink-soft:#6B7A94;
          --red:#C1432E;
          --red-soft:#F3DAD3;
          --gold:#E3A73B;
          --gold-soft:#FBEACB;
          --green:#4C7A6B;
          --green-soft:#DCE9E3;
          --card:#FFFDF7;
        }

        .studio-dashboard {
          background:var(--paper);
          background-image: linear-gradient(var(--paper-line) 1px, transparent 1px);
          background-size: 100% 34px;
          font-family:'Inter',sans-serif;
          color:var(--ink);
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }
        
        .studio-dashboard * {
          box-sizing:border-box;
        }

        .studio-dashboard .page {
          max-width:1180px;
          width: 100%;
          margin:0 auto;
          padding:40px 32px 80px 96px;
          position:relative;
          flex: 1;
          min-height: 100vh;
        }

        .studio-dashboard .margin-rule {
          position:absolute;
          left:56px;
          top:0;
          bottom:0;
          width:2px;
          background:var(--red);
          opacity:.55;
          pointer-events: none;
        }
        .studio-dashboard .margin-rule::before {
          content:'';
          position:absolute;
          left:-5px;
          top:0;
          width:12px;
          height:12px;
          border-radius:50%;
          background:var(--red);
        }

        .studio-dashboard .eyebrow {
          font-family:'JetBrains Mono',monospace;
          font-size:12px;
          letter-spacing:.12em;
          text-transform:uppercase;
          color:var(--red);
          font-weight:700;
          display:flex;
          align-items:center;
          gap:10px;
          margin-bottom:10px;
        }
        .studio-dashboard .eyebrow::after {
          content:'';
          flex:1;
          height:1px;
          background:repeating-linear-gradient(90deg,var(--ink-soft) 0 6px, transparent 6px 12px);
          opacity:.5;
        }

        .studio-dashboard .hero {
          display:flex;
          justify-content:space-between;
          align-items:flex-end;
          gap:40px;
          padding-bottom:36px;
          margin-bottom:36px;
          border-bottom:2px dashed #D8CDAE;
          flex-wrap:wrap;
        }

        .studio-dashboard .hero h1 {
          font-family:'Fraunces',serif;
          font-weight:600;
          font-size:44px;
          line-height:1.08;
          margin:0 0 14px;
          letter-spacing:-.01em;
        }
        .studio-dashboard .hero h1 em {
          font-style:italic;
          color:var(--red);
          font-weight:400;
        }
        .studio-dashboard .hero p {
          font-size:15px;
          color:var(--ink-soft);
          max-width:560px;
          line-height:1.6;
          margin:0;
        }

        .studio-dashboard .stamp {
          border:2.5px solid var(--ink);
          padding:16px 22px;
          background:var(--card);
          transform:rotate(-2deg);
          box-shadow:4px 4px 0 #E7DEC9;
          text-align:center;
          min-width:140px;
        }
        .studio-dashboard .stamp .lvl-label {
          font-family:'JetBrains Mono',monospace;
          font-size:10px;
          letter-spacing:.15em;
          color:var(--ink-soft);
          text-transform:uppercase;
        }
        .studio-dashboard .stamp .lvl-num {
          font-family:'Fraunces',serif;
          font-size:48px;
          font-weight:700;
          line-height:1;
          color:var(--ink);
          margin:4px 0;
        }
        .studio-dashboard .stamp .lvl-sub {
          font-family:'JetBrains Mono',monospace;
          font-size:10px;
          color:var(--red);
          font-weight:700;
          letter-spacing:.1em;
        }

        .studio-dashboard .stats {
          display:grid;
          grid-template-columns:repeat(4,1fr);
          gap:18px;
          margin-bottom:44px;
        }
        .studio-dashboard .stat {
          background:var(--card);
          border:2px solid var(--ink);
          padding:20px 22px;
          position:relative;
          box-shadow:4px 4px 0 var(--ink);
          transition:transform .15s ease, box-shadow .15s ease, background .15s ease;
        }
        .studio-dashboard .stat:hover {
          transform:translateY(-2px);
          box-shadow:6px 6px 0 var(--ink);
          background:#FDFBF4;
        }
        .studio-dashboard .stat .head {
          display:flex;
          align-items:center;
          justify-content:space-between;
          margin-bottom:12px;
        }
        .studio-dashboard .stat .label {
          font-family:'JetBrains Mono',monospace;
          font-size:11px;
          letter-spacing:.08em;
          text-transform:uppercase;
          color:var(--ink-soft);
          font-weight:700;
        }
        .studio-dashboard .stat .val {
          font-family:'Fraunces',serif;
          font-size:36px;
          font-weight:700;
          line-height:1.05;
          margin-bottom:6px;
          color:var(--ink);
        }
        .studio-dashboard .stat .val span {
          font-size:16px;
          font-family:'Inter',sans-serif;
          font-weight:500;
          color:var(--ink-soft);
          margin-left:5px;
        }
        .studio-dashboard .stat .sub {
          font-family:'JetBrains Mono',monospace;
          font-size:11px;
          color:var(--ink-soft);
        }
        .studio-dashboard .stat.accent .val {
          color:var(--red);
        }

        .studio-dashboard .cols {
          display:grid;
          grid-template-columns:1.7fr 1fr;
          gap:36px;
        }

        .studio-dashboard .section-head {
          display:flex;
          align-items:baseline;
          justify-content:space-between;
          margin-bottom:20px;
        }
        .studio-dashboard .section-head h2 {
          font-family:'Fraunces',serif;
          font-size:22px;
          margin:0;
          font-weight:600;
        }
        .studio-dashboard .section-head a {
          font-family:'JetBrains Mono',monospace;
          font-size:12px;
          color:var(--ink);
          text-decoration:none;
          font-weight:700;
          border-bottom:1px solid var(--ink);
          padding-bottom:2px;
        }

        .studio-dashboard .topics {
          display:grid;
          grid-template-columns:1fr 1fr;
          gap:18px;
        }
        .studio-dashboard .topic-card {
          background:var(--card);
          border:2px solid var(--ink);
          padding:22px;
          text-decoration:none;
          color:inherit;
          display:flex;
          flex-direction:column;
          position:relative;
          box-shadow:4px 4px 0 var(--ink);
          transition:transform .15s ease, box-shadow .15s ease, background .15s ease;
        }
        .studio-dashboard .topic-card:hover {
          transform:translateY(-2px);
          box-shadow:6px 6px 0 var(--ink);
          background:#FDFBF4;
        }
        .studio-dashboard .topic-card .grade {
          font-family:'JetBrains Mono',monospace;
          font-size:10px;
          letter-spacing:.12em;
          color:var(--red);
          font-weight:700;
          margin-bottom:8px;
        }
        .studio-dashboard .topic-card h3 {
          font-family:'Fraunces',serif;
          font-size:19px;
          margin:0 0 8px;
          font-weight:600;
          line-height:1.25;
        }
        .studio-dashboard .topic-card p {
          font-size:13px;
          color:var(--ink-soft);
          margin:0 0 20px;
          line-height:1.55;
          flex:1;
        }
        .studio-dashboard .topic-card .foot {
          display:flex;
          justify-content:space-between;
          font-family:'JetBrains Mono',monospace;
          font-size:11px;
          color:var(--ink-soft);
          border-top:1px dashed #E7DEC9;
          padding-top:12px;
        }

        .studio-dashboard .ai-block {
          background:var(--ink);
          color:#F3EFE2;
          padding:28px;
          margin-bottom:24px;
          position:relative;
        }
        .studio-dashboard .ai-block .tag {
          font-family:'JetBrains Mono',monospace;
          font-size:10px;
          letter-spacing:.15em;
          color:var(--gold);
          margin-bottom:12px;
          display:block;
        }
        .studio-dashboard .ai-block h3 {
          font-family:'Fraunces',serif;
          font-size:22px;
          margin:0 0 10px;
          color:#FFFDF7;
        }
        .studio-dashboard .ai-block p {
          font-size:13px;
          color:#B9BFCF;
          line-height:1.6;
          margin:0 0 18px;
        }

        .studio-dashboard .achievements {
          background:var(--card);
          border:2px solid var(--ink);
          padding:24px;
          box-shadow:4px 4px 0 var(--ink);
          transition:box-shadow .15s ease;
        }
        .studio-dashboard .achievements h3 {
          font-family:'Fraunces',serif;
          font-size:20px;
          font-weight:700;
          color:var(--ink);
          margin:0 0 16px;
          padding-bottom:12px;
          border-bottom:2px dashed #D8CDAE;
        }
        .studio-dashboard .ach-item {
          display:flex;
          gap:14px;
          align-items:center;
          padding:12px 10px;
          border-bottom:1px dashed #E7DEC9;
          border-radius:2px;
          transition:background .15s ease;
        }
        .studio-dashboard .ach-item:hover {
          background:#FDFBF4;
        }
        .studio-dashboard .ach-item:last-child {
          border-bottom:none;
        }
        .studio-dashboard .ach-badge {
          width:42px;
          height:42px;
          border:2px solid var(--ink);
          display:flex;
          align-items:center;
          justify-content:center;
          font-family:'JetBrains Mono',monospace;
          font-size:12px;
          font-weight:800;
          flex-shrink:0;
          box-shadow:2px 2px 0 var(--ink);
        }
        .studio-dashboard .ach-item .t { font-size:14px; font-weight:700; color:var(--ink); }
        .studio-dashboard .ach-item .s { font-size:12px; color:var(--ink-soft); line-height:1.4; margin-top:2px; }

        @media (max-width:860px){
          .studio-dashboard .page {padding-left:56px;}
          .studio-dashboard .margin-rule {left:24px;}
          .studio-dashboard .cols {grid-template-columns:1fr;}
          .studio-dashboard .stats {grid-template-columns:1fr 1fr;}
          .studio-dashboard .topics {grid-template-columns:1fr;}
          .studio-dashboard .hero h1 {font-size:32px;}
        }
        `
      }} />
      <div className="studio-dashboard">
        <div className="page">
          <div className="margin-rule"></div>

          <div className="hero">
            <div>
              <div className="eyebrow">
                {dayName} &middot; Tuần {weekNumber}
                {userGrade ? ` · Khối lớp ${userGrade}` : ''}
              </div>
              <h1>Sẵn sàng tỏa sáng<br />hôm nay chứ, <em>{firstName}</em>?</h1>
              <p>Mỗi ngày ôn thêm một chút, nền tảng của bạn đang vững hơn từng ngày. Giữ vững phong độ nhé.</p>
            </div>
            <div className="stamp">
              <div className="lvl-label">CẤP ĐỘ</div>
              <div className="lvl-num">{level}</div>
              <div className="lvl-sub">{totalXP} XP</div>
            </div>
          </div>

          <div className="stats">
            <div className="stat accent">
              <div className="head">
                <span className="label">Chuỗi học</span>
                <Flame size={18} className="text-[#C1432E]" />
              </div>
              <div className="val">{streak?.currentStreak ?? 0}<span>ngày</span></div>
              <div className="sub">Giữ lửa mỗi ngày nhé</div>
            </div>

            <div className="stat">
              <div className="head">
                <span className="label">Cần ôn</span>
                <Layers size={18} className="text-[#3D5A80]" />
              </div>
              <div className="val">{dueCount}<span>thẻ</span></div>
              <div className="sub">Đến lúc ôn bài rồi</div>
            </div>

            <div className="stat">
              <div className="head">
                <span className="label">Hạng tuần</span>
                <Trophy size={18} className="text-[#E3A73B]" />
              </div>
              <div className="val" style={{ color: '#E3A73B' }}>#{weeklyRank}</div>
              <div className="sub">{weeklyRank <= 3 ? 'Top dẫn đầu bảng' : 'Bảng xếp hạng chung'}</div>
            </div>

            <div className="stat">
              <div className="head">
                <span className="label">Tăng trưởng XP</span>
                <TrendingUp size={18} className="text-[#4C7A6B]" />
              </div>
              <div className="val" style={{ color: '#4C7A6B' }}>+{weeklyXPGrowth}</div>
              <div className="sub">7 ngày gần nhất</div>
            </div>
          </div>

          <div className="cols">
            <section>
              <div className="section-head">
                <h2>Lộ trình học tập{userGrade ? ` · Lớp ${userGrade}` : ''}</h2>
                <Link href="/learn">Xem toàn bộ &rarr;</Link>
              </div>
              <div className="topics">
                {topics.map(topic => (
                  <Link href={`/learn/${topic.id}`} key={topic.id} className="topic-card">
                    <span className="grade">LỚP {topic.grade}</span>
                    <h3>{topic.title}</h3>
                    <p>{topic.description || 'Không có mô tả'}</p>
                    <div className="foot">
                      <span>{topic.lessonCount} bài học</span>
                      <span className={topic.progressPercent > 0 ? 'text-[#4C7A6B] font-bold' : ''}>
                        {topic.progressPercent}%
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Phần đề thi được giáo viên giao đích danh (Phase 3) */}
              {assignedExams && assignedExams.length > 0 && (
                <div className="mt-8 pt-6 border-t-2 border-dashed border-[#E7DEC9]">
                  <div className="section-head mb-4">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-[#C1432E] text-white font-mono text-[10px] font-black uppercase">
                        ★ NHIỆM VỤ
                      </span>
                      <h2 className="text-xl font-serif font-bold text-[#1D2B4F]">Đề thi được giao cho bạn</h2>
                    </div>
                    <Link href="/exam" className="font-mono text-xs text-[#6B7A94] hover:text-[#1D2B4F]">
                      Phòng thi &rarr;
                    </Link>
                  </div>

                  <div className="space-y-3">
                    {assignedExams.map((ex: any) => {
                      const totalQ = ex.sections.reduce((acc: number, s: any) => acc + s.questions.length, 0)
                      const bestScore = ex.attempts?.[0]?.score
                      return (
                        <div
                          key={ex.id}
                          className="p-4 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[3px_3px_0_#C1432E] flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:-translate-y-0.5 transition-transform"
                        >
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] font-mono font-bold text-[#C1432E] uppercase">
                                Lớp {ex.grade} &middot; {ex.duration} phút &middot; {totalQ} câu
                              </span>
                              {bestScore !== undefined && (
                                <span className="text-[10px] font-mono px-1.5 py-0.2 bg-[#DCE9E3] text-[#4C7A6B] font-bold">
                                  Đã làm: {bestScore}/10đ
                                </span>
                              )}
                            </div>
                            <h4 className="font-serif font-bold text-base text-[#1D2B4F]">{ex.title}</h4>
                          </div>

                          <Link
                            href={`/exam/${ex.id}`}
                            className="px-4 py-2 bg-[#E3A73B] text-[#1D2B4F] font-mono text-xs font-bold shrink-0 text-center hover:bg-[#f0b543] border border-[#1D2B4F] shadow-[1px_1px_0_#1D2B4F]"
                          >
                            {bestScore !== undefined ? 'Làm lại' : 'Vào thi ngay'} &rarr;
                          </Link>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </section>

            <section>
              <div className="ai-block">
                <span className="tag">◆ LUYỆN TẬP THÔNG MINH</span>
                <h3>Luyện tập 4 kỹ năng</h3>
                <p>Hệ thống hỗ trợ luyện Nghe, Nói, Đọc, Viết có AI chấm phát âm và ngữ pháp tức thì.</p>
                <Link
                  href="/practice"
                  className="inline-block px-5 py-2.5 bg-[#E3A73B] text-[#1D2B4F] font-mono text-xs font-bold hover:bg-[#f0b543] transition-colors"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  Bắt đầu ngay &rarr;
                </Link>
              </div>

              <div className="achievements">
                <h3>Thành tích & Huy hiệu</h3>
                <div className="space-y-1">
                  {displayBadges.map((badge, idx) => (
                    <div key={idx} className="ach-item">
                      <div
                        className={`ach-badge ${badge.isEarned
                            ? 'bg-[#DCE9E3] text-[#4C7A6B] shadow-[2px_2px_0_#4C7A6B]'
                            : 'bg-[#FBF6EC] text-[#6B7A94] shadow-[2px_2px_0_#D8CDAE]'
                          }`}
                      >
                        {badge.iconText}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="t flex items-center gap-2 flex-wrap">
                          <span>{badge.name}</span>
                          {badge.isEarned && (
                            <span
                              className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-[#DCE9E3] text-[#4C7A6B] border border-[#4C7A6B]"
                              style={{ fontFamily: "'JetBrains Mono', monospace" }}
                            >
                              ĐÃ ĐẠT
                            </span>
                          )}
                        </div>
                        <div className="s">{badge.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  )
}
