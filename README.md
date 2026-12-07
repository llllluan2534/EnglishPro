# EnglishPro – Nền tảng Ôn luyện Tiếng Anh THPT Chuẩn GDPT 2018

Hệ thống web/app học tập và luyện thi tiếng Anh toàn diện dành cho học sinh Trung học Phổ thông (Khối 10, 11, 12) và luyện thi Tốt nghiệp THPT Quốc gia theo chuẩn chương trình Giáo dục Phổ thông 2018.

---

## 🛠 Công nghệ Sử dụng (Tech Stack)

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Cơ sở dữ liệu:** PostgreSQL (ORM: Prisma 7)
- **Xác thực & Phân quyền:** NextAuth.js v5 (Auth.js beta), bcryptjs
- **Bộ nhớ đệm & Bảng xếp hạng:** Redis (ioredis)
- **Lưu trữ đa phương tiện:** Cloudflare R2 (S3-compatible)
- **State & Data Fetching:** Zustand, TanStack Query (React Query)
- **Giao diện:** Tailwind CSS 4, Radix UI, Lucide Icons, Recharts, Canvas Confetti
- **Trình soạn thảo:** Tiptap Editor
- **Âm thanh & AI:** WaveSurfer.js, React Player, tích hợp OpenAI Whisper

---

## 🚀 Hướng dẫn Cài đặt & Khởi chạy (Local Development)

### 1. Yêu cầu hệ thống
- **Node.js:** phiên bản 20 trở lên
- **Trình quản lý gói:** `npm` (khuyến nghị tuân thủ quy chuẩn dự án)
- **Docker & Docker Compose:** để chạy nhanh PostgreSQL và Redis cục bộ

### 2. Thiết lập biến môi trường
Tạo file `.env` từ file mẫu:
```bash
cp .env.example .env
```
Cập nhật các giá trị bí mật cần thiết:
- `AUTH_SECRET`: Tạo chuỗi ngẫu nhiên (ví dụ chạy: `openssl rand -base64 32`)
- `DATABASE_URL`: Đường dẫn kết nối PostgreSQL
- `REDIS_URL`: `redis://localhost:6379`

### 3. Khởi động hạ tầng với Docker
```bash
npm run docker:up
```
Lệnh này sẽ khởi động:
- PostgreSQL trên cổng `5432`
- Redis trên cổng `6379`

### 4. Cài đặt thư viện & Đồng bộ Database
```bash
npm install
npm run db:generate
npm run db:push
```

### 5. Nạp dữ liệu mẫu (Seeding)
Hệ thống cung cấp các kịch bản nạp dữ liệu chi tiết cho bài học, từ vựng và đề thi:
```bash
# Nạp tài khoản mẫu, chủ đề và bài học cơ bản
npm run db:seed

# Nạp ngân hàng đề thi chuẩn cấu trúc THPT
npm run seed:exam

# Nạp dữ liệu luyện nghe (Listening)
npm run seed:listening

# Nạp dữ liệu luyện nói (Speaking)
npm run seed:speaking
```

### 6. Chạy ứng dụng ở chế độ Development
```bash
npm run dev
```
Truy cập ứng dụng tại: [http://localhost:3000](http://localhost:3000)

---

## 👥 Tài khoản Thử nghiệm (Demo Accounts)

| Vai trò | Email | Mật khẩu mặc định | Ghi chú |
|---|---|---|---|
| **Admin (Quản trị)** | `admin@englishpro.vn` | `Admin@123` | Quản trị người dùng, duyệt nội dung |
| **Teacher (Giáo viên)** | `giaovien@englishpro.vn` | `Teacher@123` | Soạn bài giảng, quản lý ngân hàng câu hỏi, tạo đề |
| **Student (Học sinh K10)** | `hocsinh@englishpro.vn` | `Student@123` | Học bài, luyện flashcard, làm đề, tích lũy XP |

> ⚠️ **CẢNH BÁO BẢO MẬT:** Các mật khẩu mẫu trên chỉ được sử dụng trong môi trường phát triển (Local/Development). Tuyệt đối không sử dụng các mật khẩu này trên môi trường Staging/Production.

---

## 📁 Cấu trúc Thư mục Dự án

```text
src/
├── app/
│   ├── (auth)/             # Route group xác thực: /login, /register
│   ├── (student)/          # Route group học sinh: /dashboard, /learn, /exam, /flashcards, /practice, /progress, /leaderboard
│   ├── (teacher)/teacher/  # Phân hệ giáo viên: /teacher/dashboard, /teacher/exams, /teacher/lessons, /teacher/questions, /teacher/students
│   ├── (admin)/admin/      # Phân hệ quản trị: /admin/dashboard, /admin/users, /admin/content, /admin/reports, /admin/settings
│   └── api/                # Các Route Handlers REST API
├── components/
│   ├── charts/             # Biểu đồ phân tích phổ điểm, radar kỹ năng
│   ├── cms/                # Tiptap rich-text editor
│   ├── exam/               # Giao diện làm bài thi, đếm giờ, câu hỏi, kết quả
│   ├── gamification/       # Streak, XP bar, huy hiệu
│   ├── layout/             # Header, Navigation, AdminSidebar, TeacherSidebar
│   ├── learn/              # Lesson viewer, khối nội dung đa phương tiện
│   └── teacher/            # Bộ soạn thảo câu hỏi, audio uploader, quản lý đề thi
├── hooks/                  # Custom React hooks (audio recorder, timer, exam state)
├── lib/
│   ├── auth.ts             # Cấu hình NextAuth.js v5 (Providers, session, JWT)
│   ├── auth.config.ts      # Edge-compatible Auth configuration cho Middleware
│   ├── auth-helpers.ts     # Helpers kiểm tra requireAuth / requireRole cho API
│   ├── prisma.ts           # Prisma client singleton
│   ├── redis.ts            # Kết nối Redis cache
│   ├── r2.ts               # Cloudflare R2 upload helper & presigned URLs
│   ├── spaced-repetition.ts# Thuật toán lặp lại ngắt quãng SM-2 cho Flashcards
│   ├── gamification.ts     # Logic cộng điểm thưởng XP, tính chuỗi Streak, cấp Badge
│   └── validations/        # Zod validation schemas (auth, lesson, exam, question)
└── types/                  # TypeScript interface và type definitions
```

---

## 🔒 Quy chuẩn Phân quyền & Bảo mật

1. **Bảo vệ qua Middleware (`src/middleware.ts`):**
   - Tất cả các trang học sinh (`/dashboard`, `/learn`, `/exam`, `/practice`, `/progress`, `/leaderboard`, v.v.) yêu cầu đăng nhập.
   - Phân hệ `/teacher/*` chỉ cho phép người dùng có vai trò `TEACHER` hoặc `ADMIN`.
   - Phân hệ `/admin/*` chỉ cho phép người dùng có vai trò `ADMIN`.
   - Học sinh khi đăng nhập hoặc cố truy cập trái phép vào trang giáo viên/admin sẽ tự động bị điều hướng về `/dashboard`.

2. **Bảo vệ tầng API (`src/lib/auth-helpers.ts`):**
   - Sử dụng `requireAuth()` và `requireRole('TEACHER', 'ADMIN')` trực tiếp trong các Route Handler để đảm bảo an toàn tuyệt đối ngay cả khi gọi API trực tiếp.

---

## 📑 Các Lệnh Scripts Thường Dùng

- `npm run dev`: Chạy server phát triển
- `npm run build`: Đóng gói ứng dụng cho production
- `npm run type-check`: Kiểm tra toàn diện kiểu TypeScript (`tsc --noEmit`)
- `npm run lint`: Kiểm tra quy chuẩn mã nguồn ESLint
- `npm run db:push`: Đồng bộ schema với database
- `npm run db:migrate`: Tạo và áp dụng migration
- `npm run db:studio`: Mở giao diện Prisma Studio trực quan
