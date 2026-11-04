# KẾ HOẠCH TRIỂN KHAI PHÂN HỆ GIÁO VIÊN (TEACHER MODULE ROADMAP)

> **Dự án**: EnglishPro - Nền tảng học & luyện thi Tiếng Anh  
> **Phiên bản tài liệu**: 1.0  
> **Ngày lập**: 29/10/2026  
> **Trạng thái**: Sẵn sàng triển khai  

---

## 📌 1. TỔNG QUAN HIỆN TRẠNG

### Các chức năng đã có:
- **Thống kê tổng quan (`/teacher/dashboard`)**: KPI số lượng học sinh, đề thi, bài giảng, câu hỏi; danh sách bài nộp gần nhất; bảng xếp hạng học sinh tích cực.
- **Quản lý đề thi (`/teacher/exams`)**: Danh sách đề thi theo khối lớp/loại đề; xem chi tiết đề ([ExamDetailClient](file:///d:/GitHub/english-learning-app/src/components/teacher/ExamDetailClient.tsx)); tạo đề thủ công & import file Word ([CreateExamForm](file:///d:/GitHub/english-learning-app/src/components/teacher/CreateExamForm.tsx)); xem phổ điểm & danh sách nộp bài ([results](file:///d:/GitHub/english-learning-app/src/app/(teacher)/teacher/exams/[id]/results/page.tsx)); xóa đề thi.
- **Quản lý học sinh (`/teacher/students`)**: Danh sách học sinh theo khối 10/11/12; tìm kiếm theo tên/email; xem hồ sơ chi tiết từng học sinh ([students/[id]](file:///d:/GitHub/english-learning-app/src/app/(teacher)/teacher/students/[id]/page.tsx)).
- **Quản lý bài giảng & Câu hỏi**: Danh sách bài giảng, form tạo bài giảng mới (`/lessons/create`) và form tạo câu hỏi trắc nghiệm mới (`/questions/create`).

### Các khoảng trống chức năng cần hoàn thiện:
1. Chưa có tính năng **Chỉnh sửa đề thi (Edit Exam)** sau khi đã tạo.
2. Chưa có tính năng **Chỉnh sửa bài giảng (Edit Lesson)** và quản lý danh mục chủ đề (Topics).
3. Chưa có tính năng **Chỉnh sửa câu hỏi (Edit Question)** trực tiếp trong ngân hàng đề.
4. Chưa hỗ trợ **Xuất file Excel/CSV bảng điểm** nộp bài của học sinh.
5. Chưa cấu hình **Thời gian mở/đóng đề (startAt, endAt), giới hạn số lần làm bài (maxAttempts)** dù DB Schema đã có sẵn các trường này.
6. Chưa có module quản lý theo **Lớp học (Classrooms/Groups)** cụ thể (hiện mới quản lý theo Khối lớp 10, 11, 12).

---

## 🚀 2. CHI TIẾT CÁC GIAI ĐOẠN TRIỂN KHAI

### GIAI ĐOẠN 1: Hoàn thiện CRUD & Quản trị Nội dung Cốt lõi (Ưu tiên cao nhất)

#### 1.1 Chỉnh sửa đề thi (Edit Exam)
- **Mục tiêu**: Cho phép giáo viên cập nhật tiêu đề, mô tả, khối lớp, thời gian, điểm đạt, các Section và danh sách câu hỏi.
- **Kỹ thuật thực hiện**:
  - `PUT /api/teacher/exams/[id]`: API cập nhật thông tin chung đề thi và đồng bộ các section/câu hỏi trong transaction.
  - Route page: `src/app/(teacher)/teacher/exams/[id]/edit/page.tsx`
  - Client component: `src/components/teacher/EditExamForm.tsx` (hỗ trợ load dữ liệu hiện có, chỉnh sửa trực quan).
  - Cập nhật [TeacherExamCardActions.tsx](file:///d:/GitHub/english-learning-app/src/components/teacher/TeacherExamCardActions.tsx): Thêm nút thao tác `SỬA ĐỀ` (icon `Pencil`).

#### 1.2 Chỉnh sửa bài giảng (Edit Lesson)
- **Mục tiêu**: Cho phép giáo viên cập nhật lý thuyết, thứ tự hiển thị, khối nội dung đa phương tiện (HTML, Video, Audio, Flashcards).
- **Kỹ thuật thực hiện**:
  - `GET`, `PUT`, `DELETE /api/teacher/lessons/[id]`
  - Route page: `src/app/(teacher)/teacher/lessons/[id]/edit/page.tsx`
  - Client component: `src/components/teacher/EditLessonForm.tsx`
  - Cập nhật trang danh sách bài giảng `/teacher/lessons/page.tsx` thêm nút chỉnh sửa cho mỗi bài học.

#### 1.3 Chỉnh sửa & Quản lý câu hỏi (Question Bank Management)
- **Mục tiêu**: Cập nhật nội dung câu hỏi, sửa đáp án đúng, thêm giải thích chi tiết và gắn tag phân loại chủ điểm ngữ pháp.
- **Kỹ thuật thực hiện**:
  - `PUT /api/teacher/questions/[id]` & `DELETE /api/teacher/questions/[id]`
  - Component: `src/components/teacher/EditQuestionModal.tsx` để sửa nhanh không cần reload trang.

---

### GIAI ĐOẠN 2: Báo cáo, Đánh giá & Xuất dữ liệu (Analytics & Export) - [ĐÃ HOÀN THÀNH]

#### 2.1 Xuất bảng điểm thi ra Excel/CSV (Đã hoàn thành)
- **Mục tiêu**: Giúp giáo viên tải danh sách kết quả thi để nhập vào sổ điểm hoặc báo cáo nhà trường.
- **Kỹ thuật thực hiện**:
  - Component: [ExportExamResultsButton.tsx](file:///d:/GitHub/english-learning-app/src/components/teacher/ExportExamResultsButton.tsx) tích hợp tại trang `/teacher/exams/[id]/results`.
  - Định dạng: Tệp CSV chuẩn UTF-8 kèm Byte Order Mark (`\uFEFF`) giúp hiển thị tiếng Việt có dấu chuẩn xác 100% khi mở bằng Microsoft Excel trên Windows.
  - Cột dữ liệu: STT, Mã định danh, Họ và tên học sinh, Email, Khối lớp, Điểm số (thang 10), Số câu đúng, Tổng số câu, Thời gian làm bài, Thời gian nộp bài, Kết quả (ĐẠT / CHƯA ĐẠT).

#### 2.2 Thống kê câu hỏi hay làm sai (Item Difficulty Analysis) (Đã hoàn thành)
- **Mục tiêu**: Phân tích câu hỏi nào trong đề thi có tỷ lệ học sinh làm sai cao nhất.
- **Kỹ thuật thực hiện**:
  - Component: [ExamQuestionAnalysis.tsx](file:///d:/GitHub/english-learning-app/src/components/teacher/ExamQuestionAnalysis.tsx) tích hợp tại trang `/teacher/exams/[id]/results`.
  - Tổng hợp từ bảng `AttemptAnswer` của bài thi: `wrongRate = (số câu trả lời sai / tổng số lượt làm) * 100%`.
  - Hiển thị danh sách các câu hỏi hay sai nhất kèm bộ lọc tỷ lệ sai (≥ 50% sai), nội dung câu hỏi, đoạn văn đọc hiểu, đáp án đúng và giải thích chi tiết để giáo viên chữa đề trên lớp.

---

### GIAI ĐOẠN 3: Giao bài & Cài đặt Giờ thi (Scheduling & Assignment) (Đã hoàn thành)

#### 3.1 Cài đặt thời gian mở/đóng đề thi
- **Mục tiêu**: Kiểm soát tính nghiêm túc của bài kiểm tra 15 phút, giữa kỳ, cuối kỳ.
- **Kỹ thuật thực hiện**:
  - Bổ sung cấu hình trong Form tạo/sửa đề [CreateExamForm.tsx](file:///d:/GitHub/english-learning-app/src/components/teacher/CreateExamForm.tsx):
    - `startAt`: Ngày giờ bắt đầu mở đề thi (`<input type="datetime-local">`).
    - `endAt`: Ngày giờ hết hạn nộp bài.
    - `maxAttempts`: Số lần làm bài tối đa (ví dụ 1 lần cho thi chính thức, không giới hạn cho thi thử).
    - `showResult`: Cấu hình học sinh có được xem đáp án ngay sau khi nộp hay ẩn đáp án cho đến khi hết giờ thi chung của toàn bộ học sinh.
  - Xử lý kiểm soát phía Backend:
    - [GET /api/exams/[id]](file:///d:/GitHub/english-learning-app/src/app/api/exams/[id]/route.ts): Chặn học sinh vào thi nếu chưa đến giờ mở (`startAt`), đã quá giờ đóng (`endAt`), hoặc đã làm đủ số lần (`maxAttempts`).
    - [POST /api/exams/[id]/submit](file:///d:/GitHub/english-learning-app/src/app/api/exams/[id]/submit/route.ts): Kiểm tra tính hợp lệ khi bấm nộp bài, ngăn chặn nộp bài sau khi thời gian thi kết thúc.
    - [GET /api/exams/attempts/[attemptId]](file:///d:/GitHub/english-learning-app/src/app/api/exams/attempts/[attemptId]/route.ts): Ẩn đáp án đúng và lời giải chi tiết nếu đề thi bật chế độ `showResult: false` và kỳ thi chưa kết thúc.

#### 3.2 Giao đề thi theo Khối / Học sinh cụ thể (`ExamAssignment`)
- **Mục tiêu**: Giao đề đích danh cho khối học sinh cần kiểm tra hoặc toàn trường.
- **Kỹ thuật thực hiện**:
  - Hỗ trợ chọn chế độ "Công khai (Tất cả)" hoặc "Giao đích danh" theo Khối 10, 11, 12 thông qua bảng `ExamAssignment`.
  - Bộ lọc danh sách đề thi học sinh ([/exam](file:///d:/GitHub/english-learning-app/src/app/%28student%29/exam/page.tsx)):
    - Học sinh chỉ nhìn thấy đề thi công khai hoặc đề thi được giáo viên giao đúng khối lớp của mình.
    - Gắn nhãn nổi bật `★ ĐƯỢC GIAO`, thông báo thời gian mở đề, hết hạn hoặc số lượt làm bài còn lại.
  - Giao diện Dashboard học sinh ([/dashboard](file:///d:/GitHub/english-learning-app/src/app/%28student%29/dashboard/page.tsx)):
    - Hiển thị trực quan khối "Đề thi được giao cho bạn" kèm nút "Vào thi ngay" / "Làm lại" để học sinh nắm bắt lịch thi nhanh chóng.

---

### GIAI ĐOẠN 4: Quản lý Lớp học & Trợ lý AI (Nâng cao)

#### 4.1 Quản lý Lớp học (Classrooms / Groups)
- **Mục tiêu**: Tổ chức học sinh theo lớp thực tế (ví dụ: *10A1, 11B2, 12D1*), có mã lớp (Class Code) để học sinh tự tham gia.
- **Kỹ thuật thực hiện**:
  - Thêm model `Classroom` và `ClassroomMember` trong schema.
  - Giao bài thi và bài giảng theo lớp học thay vì theo grade chung toàn hệ thống.

#### 4.2 Trợ lý AI tạo đề & Bài đọc hiểu
- **Mục tiêu**: Giảm tải thời gian soạn đề cho giáo viên.
- **Kỹ thuật thực hiện**:
  - Tích hợp Gemini API sinh đề trắc nghiệm tự động theo ma trận đề hoặc sinh bài đọc hiểu kèm 5-10 câu hỏi theo chuẩn thi THPT Quốc gia.

---

## 📅 3. LỊCH TRÌNH THỰC HIỆN ĐỀ XUẤT

| Tuần / Đợt | Hạng mục thực hiện | Deliverables chính |
| :--- | :--- | :--- |
| **Đợt 1** | Hoàn thiện Chỉnh sửa Đề thi & Bài giảng | Trang `/teacher/exams/[id]/edit`, `/teacher/lessons/[id]/edit` và các API PUT tương ứng. |
| **Đợt 2** | Xuất Bảng điểm & Thống kê câu hỏi sai | Nút Export Excel tại trang kết quả; bảng thống kê phân tích câu hỏi khó. |
| **Đợt 3** | Cài đặt giờ thi & Giới hạn làm bài | Form cài đặt `startAt`, `endAt`, `maxAttempts`, `showResult` và logic kiểm tra phía thi sinh. |
| **Đợt 4** | Quản lý Lớp học & Trợ lý AI tạo đề | Module Classrooms và tiện ích AI generator. |
