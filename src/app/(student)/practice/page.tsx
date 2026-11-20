import Link from 'next/link'

export default function PracticePage() {
  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        :root{
          --paper:#FBF6EC; --paper-line:#E7DEC9; --ink:#1D2B4F; --ink-soft:#6B7A94;
          --red:#C1432E; --gold:#E3A73B; --green:#4C7A6B; --card:#FFFDF7;
        }
        
        .studio-practice {
          background:var(--paper);
          background-image:linear-gradient(var(--paper-line) 1px, transparent 1px);
          background-size:100% 34px;
          font-family:'Inter',sans-serif;
          color:var(--ink);
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }
        .studio-practice * { box-sizing:border-box; }
        
        .studio-practice .page {
          max-width:1180px;
          width: 100%;
          margin:0 auto;
          padding:40px 32px 80px 96px;
          position:relative;
          flex: 1;
          min-height: 100vh;
        }
        .studio-practice .margin-rule {
          position:absolute; left:56px; top:0; bottom:0; width:2px; background:var(--red); opacity:.55; pointer-events: none;
        }
        .studio-practice .margin-rule::before {
          content:''; position:absolute; left:-5px; top:0; width:12px; height:12px; border-radius:50%; background:var(--red);
        }
        .studio-practice .eyebrow {
          font-family:'JetBrains Mono',monospace; font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--red); font-weight:700; display:flex; align-items:center; gap:10px; margin-bottom:10px;
        }
        .studio-practice .eyebrow::after {
          content:''; flex:1; height:1px; background:repeating-linear-gradient(90deg,var(--ink-soft) 0 6px, transparent 6px 12px); opacity:.5;
        }
        .studio-practice .page-head { padding-bottom:32px; margin-bottom:40px; border-bottom:2px dashed #D8CDAE; }
        .studio-practice .page-head h1 { font-family:'Fraunces',serif; font-weight:600; font-size:38px; margin:0 0 12px; }
        .studio-practice .page-head h1 em { font-style:italic; color:var(--red); }
        .studio-practice .page-head p { font-size:15px; color:var(--ink-soft); max-width:560px; line-height:1.6; margin:0; }

        .studio-practice .skills { display:grid; grid-template-columns:1fr 1fr; gap:24px; counter-reset:skill; }
        .studio-practice .skill-card {
          background:var(--card); border:2px solid var(--ink); padding:28px 24px; display:flex; gap:20px; align-items:flex-start;
          position:relative; counter-increment:skill; text-decoration:none; color:inherit;
          box-shadow:4px 4px 0 var(--ink);
          transition: transform 0.2s, background 0.2s, box-shadow 0.2s;
        }
        .studio-practice .skill-card:hover {
          background:#FDFBF4;
          transform: translateY(-2px);
          box-shadow:6px 6px 0 var(--ink);
        }
        .studio-practice .skill-card::before {
          content:"0" counter(skill); position:absolute; top:20px; right:24px; font-family:'JetBrains Mono',monospace;
          font-size:32px; font-weight:700; color:#D8CDAE; pointer-events:none;
        }
        .studio-practice .skill-icon {
          width:58px; height:58px; border:2px solid var(--ink); display:flex; align-items:center; justify-content:center; flex-shrink:0;
          font-family:'Fraunces',serif; font-size:24px; font-weight:700; transform:rotate(-4deg);
          box-shadow:2px 2px 0 var(--ink);
          transition: transform 0.25s, box-shadow 0.25s;
        }
        .studio-practice .skill-card:hover .skill-icon {
          transform:rotate(0deg) scale(1.05);
          box-shadow:3px 3px 0 var(--ink);
        }
        .studio-practice .skill-card.listening .skill-icon { border-color:#1D2B4F; color:#1D2B4F; background:#E1E9F2; }
        .studio-practice .skill-card.reading .skill-icon { border-color:#4C7A6B; color:#4C7A6B; background:#DCE9E3; }
        .studio-practice .skill-card.writing .skill-icon { border-color:#D97706; color:#92400E; background:#FEF3C7; }
        .studio-practice .skill-card.speaking .skill-icon { border-color:#C1432E; color:#C1432E; background:#FBEAE8; }

        .studio-practice .skill-info { flex:1; min-width:0; }
        .studio-practice .skill-card h3 { font-family:'Fraunces',serif; font-size:21px; font-weight:600; margin:0 0 8px; color:var(--ink); transition: color 0.2s;}
        .studio-practice .skill-card:hover h3 { color:var(--red); }
        .studio-practice .skill-card p { font-size:13px; color:var(--ink-soft); line-height:1.6; margin:0 0 18px; max-width:360px;}

        .studio-practice .btn-action {
          display:inline-flex; align-items:center; gap:6px; padding:7px 14px;
          background:var(--card); color:var(--ink); font-family:'JetBrains Mono',monospace;
          font-size:11px; font-weight:700; letter-spacing:.06em;
          border:2px solid var(--ink); box-shadow:2px 2px 0 var(--red);
          transition: all 0.2s;
        }
        .studio-practice .skill-card:hover .btn-action {
          background:var(--ink); color:var(--paper); box-shadow:2px 2px 0 var(--red);
          transform: translate(1px, 1px);
        }

        @media (max-width:860px){
          .studio-practice .page {padding-left:56px; padding-right:20px;}
          .studio-practice .margin-rule {left:24px;}
          .studio-practice .skills {grid-template-columns:1fr;}
        }
        @media (max-width:640px){
          .studio-practice .page {padding:24px 16px 60px 32px !important;}
          .studio-practice .margin-rule {left:14px !important; opacity:.35 !important;}
        }
        `,
        }}
      />

      <div className="studio-practice">
        <div className="page">
          <div className="margin-rule" />
          <div className="page-head">
            <div className="eyebrow">Trạm luyện tập</div>
            <h1>
              Luyện tập <em>kỹ năng</em>
            </h1>
            <p>
              Chọn một kỹ năng bạn muốn tập trung cải thiện hôm nay. Hệ thống AI sẽ hỗ trợ bạn tối đa.
            </p>
          </div>

          <div className="skills">
            <Link href="/practice/listening" className="skill-card listening">
              <div className="skill-icon">Ng</div>
              <div className="skill-info">
                <h3>Nghe &middot; Listening</h3>
                <p>Luyện nghe qua audio và các đoạn hội thoại thực tế, sát đề thi.</p>
                <div>
                  <span className="btn-action">BẮT ĐẦU LUYỆN &rarr;</span>
                </div>
              </div>
            </Link>

            <Link href="/practice/reading" className="skill-card reading">
              <div className="skill-icon">Đ</div>
              <div className="skill-info">
                <h3>Đọc &middot; Reading</h3>
                <p>Cải thiện kỹ năng đọc hiểu văn bản tiếng Anh học thuật.</p>
                <div>
                  <span className="btn-action">BẮT ĐẦU LUYỆN &rarr;</span>
                </div>
              </div>
            </Link>

            <Link href="/practice/writing" className="skill-card writing">
              <div className="skill-icon">V</div>
              <div className="skill-info">
                <h3>Viết &middot; Writing</h3>
                <p>Thực hành viết câu và đoạn văn ngắn, có chấm lỗi tự động.</p>
                <div>
                  <span className="btn-action">BẮT ĐẦU LUYỆN &rarr;</span>
                </div>
              </div>
            </Link>

            <Link href="/practice/speaking" className="skill-card speaking">
              <div className="skill-icon">N</div>
              <div className="skill-info">
                <h3>Nói &middot; Speaking</h3>
                <p>Luyện phát âm chuẩn với công nghệ nhận diện giọng nói.</p>
                <div>
                  <span className="btn-action">BẮT ĐẦU LUYỆN &rarr;</span>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}
