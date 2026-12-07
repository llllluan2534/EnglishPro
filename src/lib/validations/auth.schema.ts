import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Địa chỉ email không hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
  expectedRole: z.enum(['STUDENT', 'TEACHER', 'ADMIN']).optional(),
})

export type LoginInput = z.infer<typeof loginSchema>

export const registerSchema = z.object({
  role: z.enum(['STUDENT', 'TEACHER']).default('STUDENT'),
  name: z.string().min(2, 'Họ và tên phải có ít nhất 2 ký tự'),
  email: z.string().email('Địa chỉ email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
  dateOfBirth: z.string().optional(),
  grade: z.coerce.number().int().min(10, 'Khối lớp từ 10 đến 12').max(12, 'Khối lớp từ 10 đến 12').optional().nullable(),
}).refine((data) => {
  if (data.role === 'STUDENT' && !data.grade) {
    return false
  }
  return true
}, {
  message: 'Học sinh vui lòng chọn khối lớp học (10, 11 hoặc 12)',
  path: ['grade'],
})

export type RegisterInput = z.infer<typeof registerSchema>

