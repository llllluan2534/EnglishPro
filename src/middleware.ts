import NextAuth from 'next-auth'
import { authConfig } from '@/lib/auth.config'
import { NextResponse } from 'next/server'

const { auth } = NextAuth(authConfig)

export default auth((req) => {
  const { pathname } = req.nextUrl
  const session = req.auth
  const role = session?.user?.role

  // Danh sách các route nội bộ yêu cầu đăng nhập
  const protectedPaths = [
    '/dashboard',
    '/learn',
    '/flashcards',
    '/practice',
    '/exam',
    '/progress',
    '/leaderboard',
    '/teacher',
    '/admin',
  ]
  const isProtected = protectedPaths.some((path) => pathname.startsWith(path))

  // 1. Chưa đăng nhập → redirect về login khi vào các trang yêu cầu auth
  if (!session) {
    if (isProtected) {
      const loginUrl = new URL('/login', req.url)
      loginUrl.searchParams.set('callbackUrl', pathname)
      return NextResponse.redirect(loginUrl)
    }
    return NextResponse.next()
  }

  // 2. Đã đăng nhập nhưng truy cập /login hoặc /register → chuyển hướng về trang tương ứng
  if (pathname === '/login' || pathname === '/register') {
    const redirectUrl =
      role === 'ADMIN'
        ? '/admin/dashboard'
        : role === 'TEACHER'
        ? '/teacher/dashboard'
        : '/dashboard'
    return NextResponse.redirect(new URL(redirectUrl, req.url))
  }

  // 3. Phân quyền Admin: Chỉ ADMIN mới được truy cập /admin
  if (pathname.startsWith('/admin')) {
    if (role !== 'ADMIN') {
      const fallbackUrl = role === 'TEACHER' ? '/teacher/dashboard' : '/dashboard'
      return NextResponse.redirect(new URL(fallbackUrl, req.url))
    }
  }

  // 4. Phân quyền Giáo viên: Chỉ TEACHER hoặc ADMIN mới được truy cập /teacher
  if (pathname.startsWith('/teacher')) {
    if (role !== 'TEACHER' && role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!api/auth|_next/static|_next/image|favicon.ico).*)'],
}
