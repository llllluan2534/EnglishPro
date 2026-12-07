import NextAuth, { CredentialsSignin } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { prisma } from '@/lib/prisma'
import { compare } from 'bcryptjs'
import { authConfig } from '@/lib/auth.config'
import { loginSchema } from '@/lib/validations/auth.schema'

class RoleMismatchTeacherError extends CredentialsSignin {
  code = 'account_is_teacher'
}

class RoleMismatchStudentError extends CredentialsSignin {
  code = 'account_is_student'
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma) as any,
  providers: [
    Credentials({
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) return null

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
        })

        if (!user || !user.password) return null
        if (!user.isActive) return null

        const passwordMatch = await compare(parsed.data.password, user.password)
        if (!passwordMatch) return null

        // Kiểm tra khớp vai trò đăng nhập
        if (parsed.data.expectedRole) {
          if (parsed.data.expectedRole === 'STUDENT' && user.role !== 'STUDENT') {
            throw new RoleMismatchTeacherError()
          }
          if (parsed.data.expectedRole === 'TEACHER' && user.role === 'STUDENT') {
            throw new RoleMismatchStudentError()
          }
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
          grade: user.grade,
        }
      },
    }),
  ],
})
