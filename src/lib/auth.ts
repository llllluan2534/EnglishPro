import NextAuth, { CredentialsSignin } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { prisma } from '@/lib/prisma'
import { compare } from 'bcryptjs'
import { z } from 'zod'

class RoleMismatchTeacherError extends CredentialsSignin {
  code = 'account_is_teacher'
}

class RoleMismatchStudentError extends CredentialsSignin {
  code = 'account_is_student'
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  expectedRole: z.enum(['STUDENT', 'TEACHER']).optional(),
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma) as any,
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/login',
    error: '/login',
  },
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
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role
        token.grade = (user as any).grade
      }
      return token
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!
        ;(session.user as any).role = token.role as any
        ;(session.user as any).grade = token.grade as any
      }
      return session
    },
  },
})
