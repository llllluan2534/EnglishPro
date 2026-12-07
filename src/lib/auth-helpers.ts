import { auth } from '@/lib/auth'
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

