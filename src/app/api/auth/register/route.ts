import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hash } from 'bcryptjs'
import { registerSchema } from '@/lib/validations/auth.schema'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = registerSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { name, email, password, role, grade, dateOfBirth } = parsed.data

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json(
        { error: { email: ['Email đã được sử dụng'] } },
        { status: 409 }
      )
    }

    let parsedDob: Date | null = null
    if (dateOfBirth) {
      const d = new Date(dateOfBirth)
      if (!isNaN(d.getTime())) {
        parsedDob = d
      }
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: await hash(password, 12),
        role,
        grade: role === 'STUDENT' ? grade : null,
        dateOfBirth: parsedDob,
        // Khởi tạo XP và Streak ngay khi đăng ký cho học sinh
        ...(role === 'STUDENT' ? {
          userXP: { create: {} },
          streak: { create: {} },
        } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        grade: true,
        dateOfBirth: true,
      },
    })

    return NextResponse.json({ user }, { status: 201 })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 })
  }
}
