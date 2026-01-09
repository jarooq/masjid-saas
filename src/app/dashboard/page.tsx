'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import StatsCard from '@/components/dashboard/StatsCard'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import { Users, Heart, Baby, Accessibility, Plus, Building2 } from 'lucide-react'
import Link from 'next/link'

interface DashboardStats {
  totalFamilies: number
  zakatEligible: number
  orphans: number
  disabled: number
  recentFamilies: any[]
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats>({
    totalFamilies: 0,
    zakatEligible: 0,
    orphans: 0,
    disabled: 0,
    recentFamilies: [],
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch families
        const response = await fetch('/api/families?limit=5')
        const data = await response.json()

        // Calculate stats from the response
        const families = data.families || []
        setStats({
          totalFamilies: data.pagination?.total || 0,
          zakatEligible: families.filter((f: any) => f.isZakatEligible).length,
          orphans: families.filter((f: any) => f.hasOrphans).length,
          disabled: families.filter((f: any) => f.hasDisabledMembers).length,
          recentFamilies: families.slice(0, 5),
        })
      } catch (error) {
        console.error('Failed to fetch stats:', error)
      } finally {
        setLoading(false)
      }
    }

    if (status === 'authenticated') {
      fetchStats()
    }
  }, [status])

  if (status === 'loading' || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
      </div>
    )
  }

  const isGERSL = session?.user?.role === 'SUPER_ADMIN' || session?.user?.role === 'GERSL_VIEWER'

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">
            {isGERSL
              ? 'Overview of all Masjid data'
              : `Welcome back, ${session?.user?.name || 'User'}`}
          </p>
        </div>
        <Link href="/dashboard/families/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Family
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Families"
          value={stats.totalFamilies}
          icon={Users}
          color="emerald"
        />
        <StatsCard
          title="Zakat Eligible"
          value={stats.zakatEligible}
          icon={Heart}
          color="red"
        />
        <StatsCard
          title="Families with Orphans"
          value={stats.orphans}
          icon={Baby}
          color="amber"
        />
        <StatsCard
          title="Families with Disabled"
          value={stats.disabled}
          icon={Accessibility}
          color="blue"
        />
      </div>

      {/* Recent Families */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            Recently Added Families
          </h2>
          <Link href="/dashboard/families">
            <Button variant="ghost" size="sm">
              View All
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {stats.recentFamilies.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No families registered yet</p>
              <Link href="/dashboard/families/new">
                <Button variant="outline" className="mt-4">
                  Register First Family
                </Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                      Head of Family
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                      NIC
                    </th>
                    {isGERSL && (
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                        Masjid
                      </th>
                    )}
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                      Status
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                      Members
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentFamilies.map((family: any) => (
                    <tr
                      key={family.id}
                      className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                      onClick={() => router.push(`/dashboard/families/${family.id}`)}
                    >
                      <td className="py-3 px-4">
                        <p className="font-medium text-gray-900">{family.headName}</p>
                        <p className="text-sm text-gray-500">{family.addressLine1}</p>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {family.headNIC}
                      </td>
                      {isGERSL && (
                        <td className="py-3 px-4">
                          <div className="flex items-center">
                            <Building2 className="h-4 w-4 text-gray-400 mr-2" />
                            <span className="text-sm text-gray-600">
                              {family.masjid?.name || 'Unknown'}
                            </span>
                          </div>
                        </td>
                      )}
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {family.isZakatEligible && (
                            <Badge variant="danger">Zakat</Badge>
                          )}
                          {family.hasOrphans && (
                            <Badge variant="warning">Orphans</Badge>
                          )}
                          {family.hasDisabledMembers && (
                            <Badge variant="info">Disabled</Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {family._count?.members || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
