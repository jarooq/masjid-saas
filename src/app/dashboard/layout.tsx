'use client'

import { SessionProvider } from 'next-auth/react'
import Sidebar from '@/components/dashboard/Sidebar'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SessionProvider>
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 overflow-x-hidden">
          <div className="p-8">{children}</div>
        </main>
      </div>
    </SessionProvider>
  )
}
