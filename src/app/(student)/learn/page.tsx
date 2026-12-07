import { auth } from '@/lib/auth'
import { getStudentFixedGrade } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'

async function getTopicsWithProgress(gradeFilter?: string, userId?: string) {
  const whereClause: any = { status: 'PUBLISHED' }
  if (gradeFilter && gradeFilter !== 'ALL') {
    whereClause.grade = parseInt(gradeFilter)
  }

  const topics = await prisma.topic.findMany({
    where: whereClause,
    orderBy: [{ grade: 'asc' }, { order: 'asc' }],
    include: {
      lessons: {
        where: { status: 'PUBLISHED' },
        select: {
          id: true,
          progress: userId
            ? {
              where: { userId, isCompleted: true },
              select: { isCompleted: true },
            }
            : false,
        },
      },
    },
  })

  return topics.map((topic) => {
    const totalLessons = topic.lessons.length
    const completedLessons = userId
      ? topic.lessons.filter((l: any) => l.progress && l.progress.length > 0).length
      : 0
    return {
      ...topic,
      totalLessons,
      completedLessons,
      progressPercent: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
    }
  })
}

export default async function LearnPage({
  searchParams,
}: {
  searchParams: Promise<{ grade?: string }> | { grade?: string }
}) {
  const [session, resolvedSearchParams] = await Promise.all([
    auth(),
    Promise.resolve(searchParams),
  ])

  const fixedGrade = await getStudentFixedGrade(session?.user)
  const userGrade = fixedGrade ? String(fixedGrade) : undefined
  const isLockedToGrade = fixedGrade !== null
  // Học sinh bị khóa cố định theo khối lớp đã đăng ký, không thể chuyển sang lớp khác
  const rawGradeParam = resolvedSearchParams?.grade
  const activeGrade = isLockedToGrade ? userGrade! : (rawGradeParam ?? 'ALL')

  const topics = await getTopicsWithProgress(activeGrade, session?.user?.id)

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        :root{
          --paper:#FBF6EC; --paper-line:#E7DEC9; --ink:#1D2B4F; --ink-soft:#6B7A94;
          --red:#C1432E; --red-soft:#F3DAD3; --gold:#E3A73B; --gold-soft:#FBEACB;
          --green:#4C7A6B; --green-soft:#DCE9E3; --card:#FFFDF7;
          --blue:#3D5A80; --blue-soft:#E1E9F2;
        }
        
        .studio-learn {
          background:var(--paper);
          background-image:linear-gradient(var(--paper-line) 1px, transparent 1px);
          background-size:100% 34px;
          font-family:'Inter',sans-serif;
          color:var(--ink);
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }
        .studio-learn * { box-sizing:border-box; }
        
        .studio-learn .page {
          max-width:1180px;
          width: 100%;
          margin:0 auto;
          padding:40px 32px 80px 96px;
          position:relative;
          flex: 1;
          min-height: 100vh;
        }
        .studio-learn .margin-rule {
          position:absolute; left:56px; top:0; bottom:0; width:2px; background:var(--red); opacity:.55; pointer-events: none;
        }
        .studio-learn .margin-rule::before {
          content:''; position:absolute; left:-5px; top:0; width:12px; height:12px; border-radius:50%; background:var(--red);
        }
        .studio-learn .eyebrow {
          font-family:'JetBrains Mono',monospace; font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--red); font-weight:700; display:flex; align-items:center; gap:10px; margin-bottom:10px;
        }
        .studio-learn .eyebrow::after {
          content:''; flex:1; height:1px; background:repeating-linear-gradient(90deg,var(--ink-soft) 0 6px, transparent 6px 12px); opacity:.5;
        }
        .studio-learn .page-head {
          display:flex; justify-content:space-between; align-items:flex-end; gap:40px; padding-bottom:32px; margin-bottom:40px; border-bottom:2px dashed #D8CDAE; flex-wrap:wrap;
        }
        .studio-learn .page-head h1 {
          font-family:'Fraunces',serif; font-weight:600; font-size:38px; line-height:1.1; margin:0 0 12px;
        }
        .studio-learn .page-head h1 em { font-style:italic; color:var(--red); }
        .studio-learn .page-head p {
          font-size:15px; color:var(--ink-soft); max-width:520px; line-height:1.6; margin:0;
        }

        .studio-learn .filter-row { display:flex; gap:10px; margin-bottom:32px; flex-wrap:wrap; align-items:center; }
        .studio-learn .filter-chip { 
          font-family:'JetBrains Mono',monospace; font-size:12px; font-weight:700; padding:8px 16px; border:1px solid var(--ink); color:var(--ink); background:transparent; letter-spacing:.04em; cursor:pointer; text-decoration:none;
        }
        .studio-learn .filter-chip:hover { background:var(--ink-soft); color:var(--paper); border-color:var(--ink-soft); }
        .studio-learn .filter-chip.active { background:var(--ink); color:var(--paper); border-color:var(--ink); }

        .studio-learn .topics-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:22px; }
        .studio-learn .topic-card {
          display:flex; flex-direction:column; text-decoration:none; color:inherit;
          filter: drop-shadow(4px 4px 0 var(--ink));
          transition: transform 0.2s, filter 0.2s;
        }
        .studio-learn .topic-card:hover {
          transform: translateY(-2px);
          filter: drop-shadow(6px 6px 0 var(--ink));
        }
        .studio-learn .topic-card-inner {
          background:var(--card); border:2px solid var(--ink); padding:24px; position:relative;
          clip-path: polygon(0 0, calc(100% - 24px) 0, 100% 24px, 100% 100%, 0 100%);
          display:flex; flex-direction:column; flex:1; width:100%; height:100%;
          transition: background 0.2s;
        }
        .studio-learn .topic-card:hover .topic-card-inner {
          background:#FDFBF4;
        }
        .studio-learn .topic-card-inner::after {
          content:''; position:absolute; top:0; right:0; width:24px; height:24px; background:var(--paper);
          clip-path: polygon(0 0, 0 100%, 100% 100%); border-bottom:2px solid var(--ink); border-left:2px solid var(--ink);
        }
        .studio-learn .topic-card .row { display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; padding-right:16px;}
        .studio-learn .topic-card .grade { font-family:'JetBrains Mono',monospace; font-size:11px; font-weight:700; color:var(--paper); background:var(--ink); padding:3px 8px; letter-spacing:.05em;}
        .studio-learn .topic-card .progress-badge { font-family:'JetBrains Mono',monospace; font-size:10px; font-weight:700; padding:2px 7px; border:1px solid var(--green); color:var(--green); background:var(--green-soft);}
        .studio-learn .topic-card h3 { font-family:'Fraunces',serif; font-size:19px; font-weight:600; margin:0 0 10px; line-height:1.3; color:var(--ink); transition: color 0.2s;}
        .studio-learn .topic-card:hover h3 { color:var(--red); }
        .studio-learn .topic-card p { font-size:13px; color:var(--ink-soft); line-height:1.55; margin:0 0 20px; flex:1;}
        .studio-learn .topic-card .foot { display:flex; justify-content:space-between; align-items:center; font-size:12px; color:var(--ink-soft); border-top:1px dashed #D8CDAE; padding-top:14px; font-family:'JetBrains Mono',monospace;}
        .studio-learn .topic-card .foot .go { color:var(--red); font-weight:700; transition: transform 0.2s; }
        .studio-learn .topic-card:hover .foot .go { transform: translateX(3px); }

        .studio-learn .empty { padding:80px 40px; text-align:center; border:2px dashed #D8CDAE; grid-column: 1 / -1; }
        .studio-learn .empty p { font-family:'Fraunces',serif; font-style:italic; color:var(--ink-soft); font-size:16px;}

        @media (max-width:900px){
          .studio-learn .page {padding-left:56px;}
          .studio-learn .margin-rule {left:24px;}
          .studio-learn .topics-grid {grid-template-columns:1fr 1fr;}
        }
        @media (max-width:600px){ .studio-learn .topics-grid {grid-template-columns:1fr;} }
        `,
        }}
      />

      <div className="studio-learn">
        <div className="page">
          <div className="margin-rule"></div>

          <div className="page-head">
            <div>
              <div className="eyebrow">
                Sổ tay ôn tập {userGrade ? `· Khối lớp ${userGrade}` : ''}
              </div>
              <h1>
                Lộ trình học <em>tập</em>
              </h1>
              <p>
                Được thiết kế chuẩn chương trình GDPT 2018. Chọn một chủ đề và bắt đầu hành trình nâng điểm của bạn.
              </p>
            </div>
          </div>

          {isLockedToGrade ? (
            <div className="filter-row">
              <span className="filter-chip active" style={{ cursor: 'default' }}>
                CHƯƠNG TRÌNH CỐ ĐỊNH · LỚP {userGrade}
              </span>
            </div>
          ) : (
            <div className="filter-row">
              <Link
                href="/learn?grade=ALL"
                className={activeGrade === 'ALL' ? 'filter-chip active' : 'filter-chip'}
              >
                Tất cả khối
              </Link>
              <Link
                href="/learn?grade=10"
                className={activeGrade === '10' ? 'filter-chip active' : 'filter-chip'}
              >
                Lớp 10
              </Link>
              <Link
                href="/learn?grade=11"
                className={activeGrade === '11' ? 'filter-chip active' : 'filter-chip'}
              >
                Lớp 11
              </Link>
              <Link
                href="/learn?grade=12"
                className={activeGrade === '12' ? 'filter-chip active' : 'filter-chip'}
              >
                Lớp 12
              </Link>
            </div>
          )}

          <div className="topics-grid">
            {topics.length > 0 ? (
              topics.map((topic) => (
                <Link key={topic.id} href={`/learn/${topic.id}`} className="topic-card">
                  <div className="topic-card-inner">
                    <div className="row">
                      <span className="grade">LỚP {topic.grade}</span>
                      {topic.completedLessons > 0 && (
                        <span className="progress-badge">
                          {topic.completedLessons}/{topic.totalLessons} HOÀN THÀNH ({topic.progressPercent}%)
                        </span>
                      )}
                    </div>
                    <h3>{topic.title}</h3>
                    <p>{topic.description || 'Không có mô tả'}</p>
                    <div className="foot">
                      <span>{topic.totalLessons} bài học</span>
                      <span className="go">
                        {topic.completedLessons > 0 ? 'Tiếp tục →' : 'Vào học →'}
                      </span>
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div className="empty">
                  <p>
                    {isLockedToGrade
                      ? `Hiện chưa có chủ đề bài học nào được công bố cho Lớp ${userGrade}.`
                      : 'Hiện chưa có chủ đề nào phù hợp cho bộ lọc này.'}
                  </p>
                {!isLockedToGrade && activeGrade !== 'ALL' && (
                  <Link
                    href="/learn?grade=ALL"
                    className="inline-block mt-4 px-4 py-2 bg-[#1D2B4F] text-white font-mono text-xs font-bold"
                  >
                    XEM TẤT CẢ CÁC KHỐI LỚP
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
