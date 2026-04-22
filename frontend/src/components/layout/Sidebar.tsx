'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MessageSquare, Users, Video, Bell, Settings, LogOut, Sun, Moon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Avatar } from '@/components/ui/Avatar'
import { useAuthStore } from '@/store/authStore'
import { useAppStore } from '@/store/appStore'
import { useState } from 'react'

const navItems = [
  { href: '/dashboard', icon: Users, label: 'Teams' },
  { href: '/dm', icon: MessageSquare, label: 'Messages' },
  { href: '/meetings', icon: Video, label: 'Meetings' },
]

export function Sidebar() {
  const pathname = usePathname()
  const { user, logout } = useAuthStore()
  const { unreadCount } = useAppStore()
  const [dark, setDark] = useState(false)

  const toggleDark = () => {
    document.documentElement.classList.toggle('dark')
    setDark(!dark)
  }

  return (
    <aside className="w-16 flex flex-col items-center py-4 gap-2 bg-slate-900 dark:bg-slate-950 text-slate-400 h-screen">
      {/* Logo */}
      <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-lg mb-4">
        S
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-1 flex-1">
        {navItems.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            title={label}
            className={cn(
              'w-12 h-12 rounded-xl flex items-center justify-center transition-colors hover:bg-slate-700 hover:text-white',
              pathname.startsWith(href) && 'bg-blue-600 text-white'
            )}
          >
            <Icon size={22} />
          </Link>
        ))}

        {/* Notifications */}
        <Link href="/notifications" title="Notifications"
          className={cn('relative w-12 h-12 rounded-xl flex items-center justify-center transition-colors hover:bg-slate-700 hover:text-white',
            pathname === '/notifications' && 'bg-blue-600 text-white')}>
          <Bell size={22} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>
      </nav>

      {/* Bottom */}
      <div className="flex flex-col items-center gap-2">
        <button onClick={toggleDark} title="Toggle theme"
          className="w-12 h-12 rounded-xl flex items-center justify-center hover:bg-slate-700 hover:text-white transition-colors">
          {dark ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        <Link href="/profile" title="Profile">
          <Avatar src={user?.avatar} name={user?.full_name || 'U'} size="sm" online={true} />
        </Link>
        <button onClick={logout} title="Logout"
          className="w-12 h-12 rounded-xl flex items-center justify-center hover:bg-red-600 hover:text-white transition-colors">
          <LogOut size={20} />
        </button>
      </div>
    </aside>
  )
}
