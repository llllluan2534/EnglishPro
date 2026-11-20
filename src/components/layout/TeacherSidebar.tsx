'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard, BookOpen, PenTool,
  Award, LogOut, Users, ExternalLink, Menu, X,
  ChevronLeft, ChevronRight
} from 'lucide-react'

const navItems = [
  { href: '/teacher/dashboard', icon: LayoutDashboard, label: 'Thống kê tổng quan' },
  { href: '/teacher/exams',     icon: Award,           label: 'Đề thi & Kiểm tra' },
  { href: '/teacher/lessons',   icon: BookOpen,        label: 'Quản lý Bài giảng' },
  { href: '/teacher/questions', icon: PenTool,         label: 'Ngân hàng câu hỏi' },
  { href: '/teacher/students',  icon: Users,           label: 'Quản lý Học sinh' },
]

export default function TeacherSidebar() {
  const pathname = usePathname()
  const [isOpenMobile, setIsOpenMobile] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)

  // Khôi phục trạng thái thu nhỏ sidebar đã lưu
  useEffect(() => {
    try {
      const saved = localStorage.getItem('teacher_sidebar_collapsed')
      if (saved === 'true') {
        setIsCollapsed(true)
      }
    } catch {}
  }, [])

  // Đồng bộ thuộc tính data-sidebar-collapsed lên <html> để toàn bộ trang web tự động thích ứng
  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (isCollapsed) {
        document.documentElement.setAttribute('data-sidebar-collapsed', 'true')
        try { localStorage.setItem('teacher_sidebar_collapsed', 'true') } catch {}
      } else {
        document.documentElement.removeAttribute('data-sidebar-collapsed')
        try { localStorage.setItem('teacher_sidebar_collapsed', 'false') } catch {}
      }
    }
  }, [isCollapsed])

  // Auto close mobile drawer on route change
  useEffect(() => {
    setIsOpenMobile(false)
  }, [pathname])

  const renderContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-[#FFFDF7] select-none" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* Brand Header */}
      <div
        className={cn(
          "h-20 md:h-24 flex items-center border-b-2 border-dashed border-[#E7DEC9] transition-all duration-300",
          collapsed ? "px-3 justify-center" : "px-6 md:px-8 justify-between"
        )}
      >
        <Link
          href="/teacher/dashboard"
          className={cn("flex items-center group", collapsed ? "justify-center" : "gap-3")}
          title="EnglishPro - Phân hệ Giáo viên"
        >
          <div className="w-10 h-10 bg-[#1D2B4F] border-2 border-[#1D2B4F] flex items-center justify-center shrink-0 shadow-[2px_2px_0_#C1432E] group-hover:translate-x-0.5 group-hover:translate-y-0.5 transition-all">
            <span
              className="text-white font-bold text-sm tracking-wider"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              EP
            </span>
          </div>
          {!collapsed && (
            <div className="overflow-hidden whitespace-nowrap transition-all duration-300">
              <div
                className="text-lg font-bold text-[#1D2B4F] tracking-tight leading-none"
                style={{ fontFamily: "'Fraunces', serif" }}
              >
                EnglishPro
              </div>
              <span
                className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#C1432E] mt-1 block"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                Phân hệ Giáo viên
              </span>
            </div>
          )}
        </Link>

        {/* Close Button on Mobile Drawer */}
        {!collapsed && (
          <button
            onClick={() => setIsOpenMobile(false)}
            className="lg:hidden p-2 text-[#1D2B4F] hover:bg-[#E7DEC9] border border-[#1D2B4F] shadow-[1px_1px_0_#1D2B4F]"
            aria-label="Đóng menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className={cn("flex-1 py-6 space-y-2 overflow-y-auto overflow-x-hidden", collapsed ? "px-2" : "px-4")}>
        {!collapsed && (
          <div
            className="px-3 pb-2 text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B7A94] whitespace-nowrap"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            Menu Nghiệp vụ
          </div>
        )}

        {navItems.map(({ href, icon: Icon, label }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              title={label}
              className={cn(
                'flex items-center text-sm font-bold transition-all border-2',
                collapsed ? 'justify-center p-3' : 'gap-3 px-4 py-3',
                active
                  ? 'bg-[#1D2B4F] text-white border-[#1D2B4F] shadow-[3px_3px_0_#C1432E]'
                  : 'bg-[#FFFDF7] text-[#1D2B4F] border-transparent hover:border-[#1D2B4F] hover:bg-[#FBF6EC]'
              )}
            >
              <Icon
                size={18}
                className={cn('shrink-0', active ? 'text-[#E3A73B]' : 'text-[#6B7A94]')}
              />
              {!collapsed && <span className="whitespace-nowrap">{label}</span>}
            </Link>
          )
        })}

        <div className="pt-6">
          {!collapsed && (
            <div
              className="px-3 pb-2 text-[10px] font-mono font-bold uppercase tracking-widest text-[#6B7A94] whitespace-nowrap"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              Trải nghiệm
            </div>
          )}
          <Link
            href="/exam"
            target="_blank"
            title="Góc nhìn Học sinh"
            className={cn(
              "flex items-center text-xs font-bold text-[#4C7A6B] bg-[#DCE9E3] border-2 border-[#4C7A6B] hover:bg-[#C9DFD6] transition-all shadow-[2px_2px_0_#4C7A6B]",
              collapsed ? "justify-center p-2.5" : "justify-between px-4 py-2.5"
            )}
          >
            <span className={cn("flex items-center gap-2", collapsed && "justify-center")}>
              <ExternalLink size={14} className="shrink-0" />
              {!collapsed && <span className="whitespace-nowrap">Góc nhìn Học sinh</span>}
            </span>
            {!collapsed && <span className="text-[10px] font-mono uppercase">Mở</span>}
          </Link>
        </div>
      </nav>

      {/* User / Sign Out Footer */}
      <div className={cn("border-t-2 border-[#1D2B4F] bg-[#FBF6EC] transition-all duration-300", collapsed ? "p-2" : "p-4")}>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className={cn(
            "flex items-center text-xs font-bold font-mono text-[#C1432E] border-2 border-[#C1432E] bg-[#FFFDF7] hover:bg-[#C1432E] hover:text-white transition-all shadow-[2px_2px_0_#C1432E]",
            collapsed ? "justify-center w-full py-2.5 px-2" : "justify-center gap-2 w-full py-2.5 px-4"
          )}
          style={{ fontFamily: "'JetBrains Mono', monospace" }}
          title="Đăng xuất"
        >
          <LogOut size={16} className="shrink-0" />
          {!collapsed && <span className="whitespace-nowrap">ĐĂNG XUẤT</span>}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* 1. Mobile Top Header Bar (Only visible on screens < 1024px) */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#FFFDF7] border-b-2 border-[#1D2B4F] px-4 py-3 flex items-center justify-between shadow-[0_2px_0_#1D2B4F]">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsOpenMobile(true)}
            className="p-2 bg-[#FBF6EC] border-2 border-[#1D2B4F] text-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] active:translate-x-0.5 active:translate-y-0.5 transition-all"
            aria-label="Mở menu quản trị"
          >
            <Menu size={18} />
          </button>

          <Link href="/teacher/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#1D2B4F] text-white flex items-center justify-center font-mono font-bold text-xs border border-[#1D2B4F] shadow-[1px_1px_0_#C1432E]">
              EP
            </div>
            <div>
              <span className="font-bold text-[#1D2B4F] text-sm leading-tight block" style={{ fontFamily: "'Fraunces', serif" }}>
                Teacher Hub
              </span>
              <span className="text-[9px] font-mono text-[#C1432E] uppercase tracking-wider block">
                Phân hệ Giáo viên
              </span>
            </div>
          </Link>
        </div>

        <Link
          href="/exam"
          target="_blank"
          className="px-2.5 py-1 text-[11px] font-mono font-bold text-[#4C7A6B] bg-[#DCE9E3] border border-[#4C7A6B]"
        >
          Góc học sinh
        </Link>
      </header>

      {/* 2. Mobile Drawer Backdrop & Menu (< 1024px) */}
      {isOpenMobile && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsOpenMobile(false)}
          />

          {/* Sliding Drawer */}
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl border-r-2 border-[#1D2B4F]">
            {renderContent(false)}
          </div>
        </div>
      )}

      {/* 3. Desktop Permanent Sidebar (>= 1024px) with Collapse Toggle Button */}
      <aside
        className={cn(
          "hidden lg:flex shrink-0 h-screen sticky top-0 border-r-2 border-[#1D2B4F] flex-col z-30 transition-all duration-300 relative",
          isCollapsed ? "w-20" : "w-72"
        )}
      >
        {/* Toggle Collapse Button (Chuẩn style nút tròn đỏ như student sidebar) */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden lg:flex absolute -right-3 top-9 w-6 h-6 bg-[#C1432E] rounded-full text-white items-center justify-center border-2 border-[#1D2B4F] z-50 hover:bg-[#A53826] transition-colors shadow-[2px_2px_0_#1D2B4F]"
          title={isCollapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
        >
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>

        {renderContent(isCollapsed)}
      </aside>
    </>
  )
}
