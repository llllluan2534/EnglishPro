import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Role } from '@prisma/client'
import { NextResponse } from 'next/server'

export interface AuthenticatedUser {
  id: string
  name?: string | null
  email?: string | null
  role: Role
  grade?: number | null
}

/**
 * Lấy khối lớp cố định của tài khoản học sinh (10, 11 hoặc 12).
 * - Chỉ áp dụng cho role STUDENT; trả về null cho TEACHER/ADMIN.
 * - Luôn ưu tiên đọc từ DB để đảm bảo đồng bộ ngay cả khi session cũ chưa có grade
 *   hoặc khi admin cập nhật khối lớp cho học sinh.
 */
export async function getStudentFixedGrade(
  user?: { id?: string | null; role?: Role | string | null; grade?: number | null } | null
): Promise<number | null> {
  if (!user?.id || user.role !== 'STUDENT') {
    return null
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { grade: true },
  })

  return dbUser?.grade ?? user.grade ?? null
}

/**
 * Kiểm tra xác thực cho API routes.
 * Trả về { user, errorResponse: null } nếu hợp lệ,
 * hoặc { user: null, errorResponse: NextResponse } nếu chưa đăng nhập.
 */
export async function requireAuth() {
  const session = await auth()
  if (!session?.user?.id) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: 'Unauthorized: Vui lòng đăng nhập để tiếp tục' },
        { status: 401 }
      ),
    }
  }

  return {
    user: session.user as AuthenticatedUser,
    errorResponse: null,
  }
}

/**
 * Kiểm tra xác thực và phân quyền Role cho API routes.
 * Trả về { user, errorResponse: null } nếu hợp lệ,
 * hoặc { user: null, errorResponse: NextResponse } nếu không đủ quyền (401 hoặc 403).
 */
export async function requireRole(...allowedRoles: Role[]) {
  const { user, errorResponse } = await requireAuth()
  if (errorResponse) {
    return { user: null, errorResponse }
  }

  if (!allowedRoles.includes(user.role)) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: `Forbidden: Yêu cầu quyền truy cập [${allowedRoles.join(', ')}]` },
        { status: 403 }
      ),
    }
  }

  return { user, errorResponse: null }
}

