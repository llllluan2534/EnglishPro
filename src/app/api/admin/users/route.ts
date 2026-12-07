import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth-helpers'
import { Role } from '@prisma/client'
import { z } from 'zod'

const updateUserSchema = z.object({
  userId: z.string().min(1),
  role: z.nativeEnum(Role).optional(),
  isActive: z.boolean().optional(),
  grade: z.number().int().min(10).max(12).nullable().optional(),
})

// GET /api/admin/users?role=STUDENT&search=...
export async function GET(req: NextRequest) {
  const { errorResponse } = await requireRole('ADMIN')
  if (errorResponse) return errorResponse

  try {
    const { searchParams } = new URL(req.url)
    const role = searchParams.get('role')
    const search = searchParams.get('search')?.trim()

    const users = await prisma.user.findMany({
      where: {
        ...(role && role !== 'ALL' ? { role: role as Role } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        grade: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: {
            examAttempts: true,
            lessonProgress: true,
            createdExams: true,
            createdLessons: true,
          },
        },
      },
    })

    return NextResponse.json({ users })
  } catch (error) {
    console.error('[ADMIN_USERS_GET_ERROR]', error)
    return NextResponse.json({ error: 'Không thể tải danh sách người dùng' }, { status: 500 })
  }
}

// PATCH /api/admin/users — Khóa/mở tài khoản hoặc đổi vai trò
export async function PATCH(req: NextRequest) {
  const { user: adminUser, errorResponse } = await requireRole('ADMIN')
  if (errorResponse) return errorResponse

  try {
    const body = await req.json()
    const parsed = updateUserSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dữ liệu cập nhật không hợp lệ', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { userId, role, isActive, grade } = parsed.data

    // Không cho phép Admin tự khóa tài khoản hoặc tự hạ quyền chính mình
    if (userId === adminUser.id) {
      if (isActive === false) {
        return NextResponse.json({ error: 'Không thể tự khóa tài khoản của chính mình' }, { status: 400 })
      }
      if (role && role !== 'ADMIN') {
        return NextResponse.json({ error: 'Không thể tự hạ vai trò ADMIN của chính mình' }, { status: 400 })
      }
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(role !== undefined ? { role } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
        ...(grade !== undefined ? { grade } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        grade: true,
        isActive: true,
      },
    })

    return NextResponse.json({ success: true, user: updated })
  } catch (error) {
    console.error('[ADMIN_USERS_PATCH_ERROR]', error)
    return NextResponse.json({ error: 'Không thể cập nhật thông tin người dùng' }, { status: 500 })
  }
}

