'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import { cn } from '@/lib/utils'
import {
  Home,
  Users,
  Building2,
  AlertTriangle,
  Settings,
  LogOut,
  Heart,
  UserCheck,
  Accessibility,
  Baby,
  FileText,
  Download,
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home },
  { name: 'Families', href: '/dashboard/families', icon: Users },
  { name: 'Zakat Eligible', href: '/dashboard/zakat', icon: Heart },
  { name: 'Orphans', href: '/dashboard/orphans', icon: Baby },
  { name: 'Disabled', href: '/dashboard/disabled', icon: Accessibility },
  { name: 'Reports', href: '/dashboard/reports', icon: FileText },
]

const adminNavigation = [
  { name: 'Beneficiaries', href: '/admin/beneficiaries', icon: Download },
  { name: 'All Masjids', href: '/admin/masjids', icon: Building2 },
  { name: 'Duplicates', href: '/admin/duplicates', icon: AlertTriangle },
  { name: 'Users', href: '/admin/users', icon: UserCheck },
]

export default function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()

  const isGERSL = session?.user?.role === 'SUPER_ADMIN' || session?.user?.role === 'GERSL_VIEWER'

  return (
    <div className="flex flex-col w-64 bg-gray-900 min-h-screen">
      {/* Logo */}
      <div className="flex items-center justify-center h-16 bg-gray-800">
        <Link href="/dashboard" className="flex items-center space-x-2">
          <Building2 className="h-8 w-8 text-emerald-500" />
          <span className="text-xl font-bold text-white">Masjid DB</span>
        </Link>
      </div>

      {/* User Info */}
      <div className="px-4 py-4 border-b border-gray-800">
        <p className="text-sm font-medium text-white truncate">
          {session?.user?.name || 'User'}
        </p>
        <p className="text-xs text-gray-400 truncate">
          {session?.user?.masjidName || (isGERSL ? 'GERSL Admin' : 'No Masjid')}
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                isActive
                  ? 'bg-emerald-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              )}
            >
              <item.icon className="h-5 w-5 mr-3" />
              {item.name}
            </Link>
          )
        })}

        {/* GERSL Admin Section */}
        {isGERSL && (
          <>
            <div className="pt-4 pb-2">
              <p className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                GERSL Admin
              </p>
            </div>
            {adminNavigation.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                    isActive
                      ? 'bg-emerald-600 text-white'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  )}
                >
                  <item.icon className="h-5 w-5 mr-3" />
                  {item.name}
                </Link>
              )
            })}
          </>
        )}
      </nav>

      {/* Settings & Logout */}
      <div className="px-2 py-4 border-t border-gray-800">
        <Link
          href="/dashboard/settings"
          className="flex items-center px-3 py-2 text-sm font-medium text-gray-300 rounded-lg hover:bg-gray-800 hover:text-white transition-colors"
        >
          <Settings className="h-5 w-5 mr-3" />
          Settings
        </Link>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="w-full flex items-center px-3 py-2 text-sm font-medium text-gray-300 rounded-lg hover:bg-gray-800 hover:text-white transition-colors"
        >
          <LogOut className="h-5 w-5 mr-3" />
          Sign Out
        </button>
      </div>
    </div>
  )
}
