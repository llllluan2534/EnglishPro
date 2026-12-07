'use client'

import { Target, Loader2 } from 'lucide-react'
import { useState, useEffect } from 'react'

export default function ProgressPage() {
   const [data, setData] = useState<any>(null)
   const [loading, setLoading] = useState(true)

   useEffect(() => {
     fetch('/api/progress')
       .then(res => res.json())
       .then(resData => {
         setData(resData)
         setLoading(false)
       })
       .catch(err => {
         console.error(err)
         setLoading(false)
       })
   }, [])

   if (loading) {
     return (
       <div className="flex justify-center items-center min-h-[60vh]">
         <Loader2 className="w-10 h-10 animate-spin text-[#C1432E]" />
       </div>
     )
   }

   const week = data?.week || [
      { day: 'T2', xp: 0 },
      { day: 'T3', xp: 0 },
      { day: 'T4', xp: 0 },
      { day: 'T5', xp: 0 },
      { day: 'T6', xp: 0 },
      { day: 'T7', xp: 0 },
      { day: 'CN', xp: 0 },
   ]
   const maxXp = data?.maxXp || 100
   const today = data?.today || 'T2'
   const bestSkill = data?.bestSkill || 'Chưa có dữ liệu'
   const bestScore = data?.bestScore || 0

   const todayXP = week.find((d: any) => d.day === today)?.xp || 0
   const goalXP = 100
   const remainingXP = Math.max(0, goalXP - todayXP)
   const goalPercent = Math.min(100, (todayXP / goalXP) * 100)

   return (
      <>
         <style
           dangerouslySetInnerHTML={{
             __html: `
           :root{
             --paper:#FBF6EC; --paper-line:#E7DEC9; --ink:#1D2B4F; --ink-soft:#6B7A94;
             --red:#C1432E; --gold:#E3A73B; --green:#4C7A6B; --card:#FFFDF7;
           }
           
           .studio-progress {
             background:var(--paper);
             background-image:linear-gradient(var(--paper-line) 1px, transparent 1px);
             background-size:100% 34px;
             font-family:'Inter',sans-serif;
             color:var(--ink);
             min-height: 100vh;
             display: flex;
             flex-direction: column;
           }
           .studio-progress * { box-sizing:border-box; }
           
           .studio-progress .page {
             max-width:1180px;
             width: 100%;
             margin:0 auto;
             padding:40px 32px 80px 96px;
             position:relative;
             flex: 1;
             min-height: 100vh;
           }
           .studio-progress .margin-rule {
             position:absolute; left:56px; top:0; bottom:0; width:2px; background:var(--red); opacity:.55; pointer-events: none;
           }
           .studio-progress .margin-rule::before {
             content:''; position:absolute; left:-5px; top:0; width:12px; height:12px; border-radius:50%; background:var(--red);
           }
           html[data-sidebar-collapsed="true"] .studio-progress .page {
             margin-left: 0 !important;
             margin-right: auto !important;
             max-width: 1440px !important;
             padding-left: 72px !important;
           }
           html[data-sidebar-collapsed="true"] .studio-progress .margin-rule {
             left: 36px !important;
           }
           .studio-progress .eyebrow {
             font-family:'JetBrains Mono',monospace; font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--red); font-weight:700; display:flex; align-items:center; gap:10px; margin-bottom:10px;
           }
           .studio-progress .eyebrow::after {
             content:''; flex:1; height:1px; background:repeating-linear-gradient(90deg,var(--ink-soft) 0 6px, transparent 6px 12px); opacity:.5;
           }
           .studio-progress .page-head { padding-bottom:32px; margin-bottom:40px; border-bottom:2px dashed #D8CDAE; }
           .studio-progress .page-head h1 { font-family:'Fraunces',serif; font-weight:600; font-size:38px; margin:0 0 12px; }
           .studio-progress .page-head h1 em { font-style:italic; color:var(--red); }
           .studio-progress .page-head p { font-size:15px; color:var(--ink-soft); max-width:560px; line-height:1.6; margin:0; }

           @media (max-width:860px){
             .studio-progress .page {padding-left:56px; padding-right:20px;}
             .studio-progress .margin-rule {left:24px;}
           }
           @media (max-width:640px){
             .studio-progress .page {padding:24px 16px 60px 32px !important;}
             .studio-progress .margin-rule {left:14px !important; opacity:.35 !important;}
           }
           `,
           }}
         />

         <div className="studio-progress">
            <div className="page">
               <div className="margin-rule" />

               <div className="page-head">
                  <div className="eyebrow">Nhật ký học tập</div>
                  <h1>
                     Tiến độ <em>học tập</em>
                  </h1>
                  <p>
                     Theo dõi sự tiến bộ của bạn qua từng ngày. Phân tích chi tiết nỗ lực học tập của bạn.
                  </p>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-[1.7fr_1fr] gap-6">
                  {/* Ledger chart */}
                  <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] p-8">
                     <div className="flex flex-wrap justify-between items-start gap-3.5 mb-9">
                        <div>
                           <h2 className="text-[22px] font-semibold text-[#1D2B4F] mb-1.5" style={{ fontFamily: "'Fraunces', serif" }}>
                              Biểu đồ XP tuần
                           </h2>
                           <p className="text-[13px] text-[#6B7A94]">Xu hướng học tập 7 ngày qua</p>
                        </div>
                        <div
                           className="text-[11px] font-bold border-2 border-[#1D2B4F] bg-[#FBF6EC] px-3 py-1.5 tracking-wide shadow-[2px_2px_0_#1D2B4F]"
                           style={{ fontFamily: "'JetBrains Mono', monospace" }}
                        >
                           T2 → CN
                        </div>
                     </div>

                     <div className="flex items-end justify-between gap-2.5 h-56 border-b-2 border-[#1D2B4F] relative">
                        <div
                           className="absolute left-0 right-0 top-0 h-px"
                           style={{ backgroundImage: 'repeating-linear-gradient(90deg, #E7DEC9 0 4px, transparent 4px 8px)' }}
                        />
                        {week.map(({ day, xp }: any) => (
                           <div key={day} className="flex-1 flex flex-col items-center gap-2.5 h-full justify-end relative group">
                              <span
                                 className="absolute -top-6 left-1/2 -translate-x-1/2 text-[11px] font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity text-[#C1432E]"
                                 style={{ fontFamily: "'JetBrains Mono', monospace" }}
                              >
                                 {xp} XP
                              </span>
                              <div
                                 className={`w-full transition-colors duration-200 ${day === today ? 'bg-[#1D2B4F]' : 'bg-[#E7DEC9] group-hover:bg-[#C1432E]'
                                    }`}
                                 style={{ height: `${Math.max((xp / maxXp) * 100, 2)}%` }}
                              />
                              <span
                                 className={`text-[11px] font-bold uppercase mt-3 ${day === today ? 'text-[#C1432E]' : 'text-[#6B7A94]'}`}
                                 style={{ fontFamily: "'JetBrains Mono', monospace" }}
                              >
                                 {day}
                              </span>
                           </div>
                        ))}
                     </div>
                  </div>

                  <div>
                     {/* Goal card */}
                     <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] border-l-[6px] border-l-[#4C7A6B] p-6 mb-5">
                        <div className="flex items-center gap-3.5 mb-4.5">
                           <div className="w-11 h-11 border-2 border-[#4C7A6B] text-[#4C7A6B] bg-[#DCE9E3] flex items-center justify-center -rotate-3 shrink-0 text-lg shadow-[2px_2px_0_#4C7A6B]">
                              <Target size={20} />
                           </div>
                           <div>
                              <h3 className="text-[17px] font-semibold text-[#1D2B4F]" style={{ fontFamily: "'Fraunces', serif" }}>
                                 Mục tiêu ngày ({goalXP} XP)
                              </h3>
                              <div className="text-[12px] text-[#6B7A94] font-mono font-bold mt-0.5" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                                 {remainingXP > 0 ? `Còn ${remainingXP} XP nữa` : 'Đã đạt mục tiêu!'}
                              </div>
                           </div>
                        </div>
                        <div className="h-3 bg-[#FBF6EC] border border-[#1D2B4F] relative mb-2.5 overflow-hidden">
                           <div className="absolute inset-0 bg-[#4C7A6B] transition-all duration-300" style={{ width: `${goalPercent}%` }} />
                        </div>
                        <p className="text-[12px] text-[#6B7A94] text-right italic" style={{ fontFamily: "'Fraunces', serif" }}>
                           {remainingXP > 0 ? '"Sắp xong rồi, cố lên nhé!"' : '"Tuyệt vời! Bạn đã hoàn thành xuất sắc!"'}
                        </p>
                     </div>

                     {/* Best skill */}
                     <div className="bg-[#1D2B4F] text-[#F3EFE2] p-7 border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] border-l-[6px] border-l-[#E3A73B]">
                        <div className="w-[48px] h-[48px] rounded-full border-2 border-[#E3A73B] text-[#E3A73B] flex items-center justify-center -rotate-6 mb-4 text-[11px] font-bold" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                           TOP
                        </div>
                        <h3 className="text-[19px] font-semibold mb-1" style={{ fontFamily: "'Fraunces', serif" }}>
                           Kỹ năng tốt nhất
                        </h3>
                        <p className="text-[12px] text-[#B9BFCF] mb-5 font-mono">{bestSkill}</p>
                        <div className="h-2 bg-white/15 border border-white/20 relative mb-2 overflow-hidden">
                           <div className="absolute inset-0 bg-[#E3A73B]" style={{ width: `${bestScore}%` }} />
                        </div>
                        <div className="text-[11px] text-[#E3A73B] text-right font-mono font-bold" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                           {bestScore}%
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         </div>
      </>
   )
}
