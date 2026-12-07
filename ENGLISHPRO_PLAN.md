# Kế hoạch thực hiện – EnglishPro

Web/app ôn luyện tiếng Anh cho học sinh THPT (lớp 10, 11, 12).

**Stack hiện tại:** Next.js 16, React 19, Prisma 7 + PostgreSQL, NextAuth v5, Redis, Cloudflare R2, Whisper, TanStack Query, Zustand, Tailwind 4.

**Hiện trạng:** database schema đầy đủ; đăng nhập/đăng ký, dashboard học sinh, flashcard (component + API + SM-2) đã có; phần còn lại phần lớn là file rỗng.

> Ước lượng thời gian chỉ mang tính tham khảo, tính cho 1 lập trình viên làm toàn thời gian. Điều chỉnh theo số người và thời gian thực tế của nhóm.

---

## Tổng quan các giai đoạn

| Giai đoạn | Nội dung chính | Ước lượng |
|---|---|---|
| 0 | Nền tảng: bảo mật, phân quyền, README, môi trường | 2–3 ngày |
| 1 | Luồng học: Learn + Flashcards | 1 tuần |
| 2 | Luồng thi: Exam + chấm điểm + kết quả | 1,5–2 tuần |
| 3 | Công cụ giáo viên/admin: nhập nội dung | 1,5–2 tuần |
| 4 | Nội dung THPT thật + đề thi thử | Song song, liên tục |
| 5 | Báo cáo tiến độ + gamification | 1–1,5 tuần |
| 6 | Luyện 4 kỹ năng (Reading/Listening trước) | 1–2 tuần |
| 7 | AI: chấm phát âm, chấm bài viết | 1–2 tuần |
| 8 | Hoàn thiện, test, triển khai | 1 tuần |

**Nguyên tắc:** làm theo lát cắt dọc (database → API → giao diện → test) cho từng tính năng; mỗi giai đoạn kết thúc bằng một bản chạy được.

---

## Giai đoạn 0 – Nền tảng (làm ngay)

**Mục tiêu:** sửa lỗ hổng phân quyền và chuẩn bị môi trường trước khi viết thêm tính năng.

- [x] **Sửa cấu trúc route và phân quyền.**
  - Đã chuẩn hóa: `(teacher)` đã có `/teacher/...`, đưa toàn bộ trang admin `content`, `reports`, `users`, `settings` vào `src/app/(admin)/admin/...` (URL `/admin/...`).
  - Nâng cấp `src/middleware.ts` bắt buộc đăng nhập cho `/dashboard`, `/learn`, `/flashcards`, `/practice`, `/exam`, `/progress`, `/leaderboard`, `/teacher`, `/admin`.
  - Phân quyền nghiêm ngặt: Học sinh không thể vào `/teacher` hoặc `/admin`; Giáo viên không thể vào `/admin`.
- [x] Tạo helper `requireAuth()` / `requireRole(...roles)` dùng chung tại `src/lib/auth-helpers.ts` để áp dụng cho mọi API route.
- [x] Khai báo kiểu đầy đủ cho session, đồng bộ token `role` & `grade` qua Edge-compatible `auth.config.ts` và `auth.ts`.
- [x] Bắt buộc `grade` (10/11/12) khi đăng ký học sinh; viết Zod schema chuẩn tại `src/lib/validations/auth.schema.ts` và tích hợp vào `/api/auth/register`.
- [x] Rà soát và hoàn thiện `.env.example` đầy đủ các biến môi trường (Database, Auth, Redis, R2, AI, Email).
- [x] Viết lại `README.md` chuyên nghiệp bằng tiếng Việt: hướng dẫn cài đặt, docker, database, seed, bảng tài khoản mẫu, cấu trúc thư mục, cảnh báo mật khẩu local.
- [x] Sửa lỗi cú pháp JSX gãy build tại `src/app/(teacher)/teacher/exams/page.tsx` và đảm bảo `npm run type-check` vượt qua hoàn toàn.
- [ ] Chuyển từ `db push` sang `prisma migrate` và commit thư mục migrations (chạy khi kết nối DB thật).

**Hoàn thành khi:** học sinh không vào được trang giáo viên/admin bằng bất kỳ URL nào; người chưa đăng nhập bị chuyển về `/login`.

---

## Giai đoạn 1 – Luồng học (Learn + Flashcards)

**Mục tiêu:** học sinh chọn chủ đề → học bài → ôn từ vựng bằng flashcard.

**API**
- [x] `GET /api/lessons` (lọc theo grade, skill, topic, difficulty, search, chỉ PUBLISHED, kèm tiến độ người học)
- [x] `GET /api/lessons/[id]` (kèm contents, vocabularies, tiến độ học tập)
- [x] `GET/POST /api/progress` (lưu hoàn thành bài, thời gian học, cộng XP & Streak, xác thực với Zod)
- [x] Viết `lesson.schema.ts` bằng zod (`lessonFilterSchema`, `createLessonSchema`, `lessonProgressSchema`) và `lesson.types.ts`

**Giao diện**
- [x] `/learn`: danh sách chủ đề tự động ưu tiên theo lớp của học sinh, hiển thị % tiến độ hoàn thành chủ đề
- [x] `/learn/[topicId]`: danh sách bài, trạng thái hoàn thành
- [x] `/learn/[topicId]/[lessonId]` + `LessonViewer` (render các block: text, image, video, audio, flashcard_set, multiple_choice)
- [x] `AudioPlayer` (custom controls, tua, tốc độ phát 0.75x-1.5x, transcript đóng/mở), `VideoPlayer` (YouTube & direct video)
- [x] Nối `/flashcards/page.tsx` với `FlashCardDeck` và hook `useFlashcards` (ôn tập SM-2, phát âm chuẩn)
- [x] `learnStore` (Zustand quản lý trạng thái bài đang học, thời gian học, câu trả lời trắc nghiệm)

**Hoàn thành khi:** học sinh học hết một bài, tiến độ được lưu; ôn flashcard đúng lịch SM-2.

---

## Giai đoạn 2 – Luồng thi (Exam)

**Mục tiêu:** làm đề có đếm giờ, chấm tự động, xem kết quả và giải thích.

**Logic chấm điểm (`src/lib/grading.ts`)**
- [x] MULTIPLE_CHOICE, MULTIPLE_SELECT
- [x] FILL_IN_BLANK (so khớp không phân biệt hoa thường, trim, hỗ trợ cả 1 ô và nhiều ô)
- [x] MATCHING, ORDERING
- [x] READING_COMPREHENSION (hỗ trợ cả câu hỏi đơn và câu hỏi con `subQuestions`)
- [x] SHORT_ANSWER (khi không có đáp án mẫu), AUDIO_RESPONSE → đánh dấu chờ chấm (`isCorrect = null`)
- [x] Viết unit test cho từng dạng (`src/lib/__tests__/grading.test.ts`, chạy bằng `npm run test:grading`)

**API**
- [x] `GET /api/exams` (đề công khai + đề được giao theo grade/user, kiểm tra `startAt/endAt/maxAttempts`, trạng thái `canAttempt`/`lockReason`)
- [x] `GET /api/exams/[id]` (**không trả đáp án đúng** về client khi đang làm bài)
- [x] `POST /api/exams/[id]/submit` (tạo `ExamAttempt`, `AttemptAnswer`, tính điểm phía server qua `gradeExamSubmission`, validate bằng Zod)
- [x] Tự nộp khi hết giờ (`isAutoSubmit`), kiểm tra thời gian ở server

**Giao diện**
- [x] `/exam`: danh sách đề
- [x] `/exam/[examId]`: `ExamQuestion`, `ExamTimer`, `ExamProgress`, đánh dấu câu để xem lại, tự động lưu nháp qua `localStorage` (refresh không mất bài)
- [x] `/exam/[examId]/result`: `ExamResult` (điểm, đúng/sai từng câu, giải thích)
- [x] `MatchingPairs` và component sắp xếp (`OrderingQuestion`) tích hợp vào `ExamQuestion`
- [x] `examStore` (Zustand persist), `useExamTimer` (đồng bộ theo `startedAt`)
- [x] Chức năng "làm lại các câu sai" tương tác trực tiếp trên trang kết quả

**Hoàn thành khi:** làm trọn một đề từ đầu đến cuối, điểm khớp với đáp án; refresh trang không mất bài đang làm.

---

## Giai đoạn 3 – Công cụ giáo viên/admin

**Mục tiêu:** nhập và quản lý nội dung qua giao diện, không phải qua seed.

**Giáo viên**
- [x] `teacher/dashboard`
- [x] Quản lý câu hỏi: `CreateQuestionForm`, `/teacher/questions`, `/teacher/questions/create`, API `/api/questions` & `/api/teacher/questions` (CRUD, lọc theo tag, skill, độ khó, Zod schema `question.schema.ts`)
- [x] Quản lý bài học: `/teacher/lessons`, `/teacher/lessons/create`, `/teacher/lessons/[id]/edit`, `RichTextEditor` (Tiptap)
- [x] Quản lý đề thi: `CreateExamForm`, `/teacher/exams`, `/teacher/exams/create`, `/teacher/exams/[id]/edit` (chọn câu từ ngân hàng, chia section, tự tính `totalPoints`)
- [x] Giao đề cho lớp/học sinh (`ExamAssignment`)
- [x] `/teacher/students` (danh sách, kết quả từng em), thống kê kết quả đề thi
- [x] `AudioUploader` + `/api/upload` (kiểm tra role, giới hạn dung lượng 10MB/25MB/50MB & định dạng)
- [x] Trạng thái nội dung: DRAFT → PENDING → PUBLISHED / ARCHIVED

**Admin**
- [x] `admin/dashboard` (kết nối dữ liệu thực từ PostgreSQL), quản lý người dùng (`/admin/users` + `/api/admin/users`: tìm kiếm, lọc role, khóa/mở tài khoản, đổi role)
- [x] Duyệt nội dung (`/admin/content` + `/api/admin/content`: PENDING → PUBLISHED/ARCHIVED cho Bài học, Đề thi, Chủ đề)
- [x] `/admin/reports`: thống kê toàn hệ thống (điểm TB, tỷ lệ đạt, phân bố khối lớp, top đề thi)
- [x] `AdminSidebar`, `TeacherSidebar`, `Header`

**Tiện ích**
- [x] Import câu hỏi hàng loạt từ CSV (`QuestionCsvImporter` + tải file mẫu + `POST /api/teacher/questions/import`)
- [ ] Báo lỗi câu hỏi từ học sinh (sẽ bổ sung khi hoàn thiện luồng phản hồi)

**Hoàn thành khi:** giáo viên tự soạn câu hỏi → tạo đề → giao đề; admin duyệt; học sinh làm được đề đó.

---

## Giai đoạn 4 – Nội dung THPT (chạy song song từ giai đoạn 2)

**Mục tiêu:** có đủ nội dung để học sinh thực sự ôn thi.

- [ ] Xây cây chủ đề theo chương trình GDPT 2018 cho lớp 10, 11, 12 (Unit, ngữ pháp theo chuyên đề).
- [ ] Từ vựng theo Unit (kèm phiên âm, loại từ, ví dụ, audio nếu có).
- [ ] Ngân hàng câu hỏi theo dạng bài thi: phát âm, trọng âm, tìm lỗi sai, đồng nghĩa/trái nghĩa, điền từ, giao tiếp, đọc hiểu, sắp xếp câu/đoạn, viết lại câu.
- [ ] Gắn `tags` thống nhất (ví dụ `tenses`, `conditionals`, `unit-3`) và `difficulty`.
- [ ] Tạo đề `NATIONAL_MOCK` mô phỏng cấu trúc đề tốt nghiệp; thêm đề các năm trước.
- [ ] Mỗi câu có `explanation` (giải thích đáp án).
- [ ] Rà soát bản quyền: chỉ dùng nội dung tự soạn hoặc nguồn được phép.
- [ ] Mở rộng `prisma/seed.ts` hoặc dùng công cụ import ở giai đoạn 3.

**Hoàn thành khi:** mỗi lớp có tối thiểu một lộ trình hoàn chỉnh và vài đề thi thử.

---

## Giai đoạn 5 – Tiến độ và gamification

**Tiến độ**
- [ ] `/progress`: `ProgressChart` (điểm theo thời gian), `SkillRadar` (mạnh/yếu theo kỹ năng, chuyên đề)
- [ ] Thống kê lỗi hay sai theo tag → gợi ý bài cần ôn
- [ ] Mục tiêu điểm và lộ trình theo ngày/tuần

**Gamification**
- [ ] `src/lib/gamification.ts`: cộng XP (hoàn thành bài, làm đề, streak), tính level
- [ ] Cập nhật `Streak` mỗi ngày học; cộng `XPHistory`
- [ ] Cấp huy hiệu theo `Badge.condition`
- [ ] `XPBar`, `StreakCounter`, `Badge`
- [ ] Leaderboard (Redis cho tuần/tháng): `/api/leaderboard`, `/leaderboard`, `Leaderboard`, `useLeaderboard`
- [ ] Nhắc học hằng ngày (email hoặc thông báo)

**Hoàn thành khi:** học sinh thấy tiến độ theo chuyên đề; XP/streak/huy hiệu cập nhật đúng sau mỗi hoạt động.

---

## Giai đoạn 6 – Luyện 4 kỹ năng

**Làm theo thứ tự này (khớp với đề thi THPT):**

1. [ ] **Reading** (`practice/reading`): bài đọc + câu hỏi, đọc hiểu theo cấp độ.
2. [ ] **Listening** (`practice/listening`): audio + transcript (hiện sau khi làm), phát lại có giới hạn.
3. [ ] **Writing** (`practice/writing`): viết lại câu, sắp xếp câu thành đoạn; bản đầu chấm theo đáp án mẫu.
4. [ ] **Speaking** (`practice/speaking`): ghi âm (`AudioRecorder`, `useAudioRecorder`), nghe lại; chấm ở giai đoạn 7.

**Hoàn thành khi:** mỗi kỹ năng có ít nhất một bài luyện chạy được, kết quả vào tiến độ chung.

---

## Giai đoạn 7 – AI (nâng cao, có thể để sau)

- [ ] `whisper.ts` + `/api/speech/assess`: chuyển giọng nói thành văn bản, so với `targetText`, trả điểm phát âm và nhận xét.
- [ ] `SpeechAssessment`: hiển thị từ đúng/sai.
- [ ] Chấm bài viết bằng AI (rubric: nội dung, ngữ pháp, từ vựng, bố cục) + giáo viên có thể sửa điểm.
- [ ] Giới hạn tần suất gọi (rate limit qua Redis) và kiểm soát chi phí API.
- [ ] Không gửi thông tin cá nhân của học sinh lên dịch vụ ngoài.

**Hoàn thành khi:** học sinh nhận được điểm và nhận xét trong vài giây; có giới hạn chi phí rõ ràng.

---

## Giai đoạn 8 – Hoàn thiện và triển khai

- [ ] Responsive: kiểm tra trên điện thoại cho mọi trang học sinh.
- [ ] Trạng thái loading/lỗi/rỗng cho mọi trang; trang 404/500.
- [ ] Test: unit (chấm điểm, SM-2, gamification), integration (API), e2e cho luồng chính (đăng ký → học → thi → kết quả).
- [ ] Bảo mật: rate limit đăng nhập, kiểm tra dữ liệu bằng zod ở mọi API, giới hạn upload, không lộ đáp án.
- [ ] Bảo vệ dữ liệu học sinh (nhiều em dưới 18 tuổi): chính sách riêng tư, tối thiểu dữ liệu thu thập.
- [ ] Hiệu năng: cache bằng Redis cho danh sách bài/leaderboard, phân trang, index DB.
- [ ] CI (lint, type-check, test) và triển khai (Vercel + PostgreSQL/Redis/R2 được quản lý).
- [ ] Theo dõi lỗi (Sentry hoặc tương đương), sao lưu database.

---

## Thứ tự làm việc đề xuất (tóm tắt)

1. Giai đoạn 0 (bảo mật, README, migration)
2. Giai đoạn 1 (Learn + Flashcards)
3. Giai đoạn 2 (Exam) cùng lúc bắt đầu giai đoạn 4 (nội dung)
4. Giai đoạn 3 (công cụ giáo viên/admin)
5. Giai đoạn 5 (tiến độ + gamification)
6. Giai đoạn 6 (4 kỹ năng)
7. Giai đoạn 7 (AI) nếu còn thời gian
8. Giai đoạn 8 (hoàn thiện, triển khai) liên tục, chốt ở cuối

## Rủi ro cần để ý

| Rủi ro | Cách giảm thiểu |
|---|---|
| Thiếu nội dung câu hỏi chất lượng | Bắt đầu soạn nội dung từ giai đoạn 2; làm công cụ import sớm |
| Lộ đáp án qua API | Chấm điểm ở server, không trả `isCorrect` khi đang làm bài |
| Phân quyền sai sau khi đổi route | Test phân quyền cho từng role ngay ở giai đoạn 0 |
| Chi phí AI tăng nhanh | Rate limit, giới hạn lượt/ngày, để AI sau cùng |
| Next.js 16 / NextAuth beta thay đổi API | Đọc tài liệu trong `node_modules/next/dist/docs/` (theo `AGENTS.md`), cố định phiên bản |
| Dữ liệu học sinh dưới 18 tuổi | Tối thiểu hóa dữ liệu, chính sách riêng tư rõ ràng |
