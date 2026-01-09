'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { Baby, Users, Building2, ChevronRight, GraduationCap, User, FileText, FileSpreadsheet } from 'lucide-react'
import { generatePDF, generateExcel, reportColumns } from '@/lib/export'

interface OrphanMember {
  id: string
  fullName: string
  age?: number
  gender: string
  currentlyStudying: boolean
  schoolName?: string
  educationLevel?: string
  family: {
    id: string
    headName: string
    addressLine1: string
    masjid?: { id: string; name: string }
  }
}

export default function OrphansPage() {
  const router = useRouter()
  const [orphans, setOrphans] = useState<OrphanMember[]>([])
  const [families, setFamilies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<'orphans' | 'families'>('orphans')
  const [ageFilter, setAgeFilter] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        // Fetch families with orphans
        const response = await fetch('/api/families?orphansOnly=true&limit=100')
        const data = await response.json()
        const orphanFamilies = data.families || []
        setFamilies(orphanFamilies)

        // Extract all orphan members
        const allOrphans: OrphanMember[] = []
        for (const family of orphanFamilies) {
          const familyResponse = await fetch(`/api/families/${family.id}`)
          const familyData = await familyResponse.json()
          if (familyData.family?.members) {
            const orphanMembers = familyData.family.members
              .filter((m: any) => m.isOrphan)
              .map((m: any) => ({
                ...m,
                family: {
                  id: family.id,
                  headName: family.headName,
                  addressLine1: family.addressLine1,
                  masjid: family.masjid,
                },
              }))
            allOrphans.push(...orphanMembers)
          }
        }
        setOrphans(allOrphans)
      } catch (error) {
        console.error('Failed to fetch data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const getAgeGroup = (age?: number) => {
    if (!age) return 'Unknown'
    if (age < 6) return 'Under 6'
    if (age < 13) return '6-12'
    if (age < 18) return '13-17'
    return '18+'
  }

  const filteredOrphans = ageFilter
    ? orphans.filter((o) => getAgeGroup(o.age) === ageFilter)
    : orphans

  const stats = {
    total: orphans.length,
    male: orphans.filter((o) => o.gender === 'MALE').length,
    female: orphans.filter((o) => o.gender === 'FEMALE').length,
    studying: orphans.filter((o) => o.currentlyStudying).length,
    under6: orphans.filter((o) => o.age && o.age < 6).length,
    schoolAge: orphans.filter((o) => o.age && o.age >= 6 && o.age < 18).length,
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Baby className="h-6 w-6 text-amber-500 mr-2" />
            Orphans Registry
          </h1>
          <p className="text-gray-500 mt-1">
            All orphan children registered in the system
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              const exportData = filteredOrphans.map((o) => ({
                ...o,
                familyHead: o.family.headName,
                address: o.family.addressLine1,
              }))
              generatePDF({
                title: 'Orphans Registry',
                subtitle: ageFilter ? `Age Group: ${ageFilter}` : 'All Ages',
                filename: `orphans-${new Date().toISOString().split('T')[0]}`,
                columns: reportColumns.orphans,
                data: exportData,
              })
            }}
            disabled={filteredOrphans.length === 0}
          >
            <FileText className="h-4 w-4 mr-2" />
            PDF
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const exportData = filteredOrphans.map((o) => ({
                ...o,
                familyHead: o.family.headName,
                address: o.family.addressLine1,
              }))
              generateExcel({
                title: 'Orphans Registry',
                filename: `orphans-${new Date().toISOString().split('T')[0]}`,
                columns: reportColumns.orphans,
                data: exportData,
              })
            }}
            disabled={filteredOrphans.length === 0}
          >
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Excel
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-amber-600">{stats.total}</p>
            <p className="text-sm text-gray-500">Total Orphans</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-blue-600">{stats.male}</p>
            <p className="text-sm text-gray-500">Boys</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-pink-600">{stats.female}</p>
            <p className="text-sm text-gray-500">Girls</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-emerald-600">{stats.studying}</p>
            <p className="text-sm text-gray-500">In School</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-purple-600">{stats.under6}</p>
            <p className="text-sm text-gray-500">Under 6 Years</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-gray-600">{families.length}</p>
            <p className="text-sm text-gray-500">Families</p>
          </CardContent>
        </Card>
      </div>

      {/* View Toggle & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <Button
            variant={viewMode === 'orphans' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('orphans')}
          >
            <User className="h-4 w-4 mr-1" />
            By Orphan
          </Button>
          <Button
            variant={viewMode === 'families' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('families')}
          >
            <Users className="h-4 w-4 mr-1" />
            By Family
          </Button>
        </div>

        {viewMode === 'orphans' && (
          <div className="flex gap-2">
            <Button
              variant={!ageFilter ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setAgeFilter(null)}
            >
              All Ages
            </Button>
            <Button
              variant={ageFilter === 'Under 6' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setAgeFilter(ageFilter === 'Under 6' ? null : 'Under 6')}
            >
              Under 6
            </Button>
            <Button
              variant={ageFilter === '6-12' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setAgeFilter(ageFilter === '6-12' ? null : '6-12')}
            >
              6-12 Years
            </Button>
            <Button
              variant={ageFilter === '13-17' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setAgeFilter(ageFilter === '13-17' ? null : '13-17')}
            >
              13-17 Years
            </Button>
          </div>
        )}
      </div>

      {/* Content */}
      {viewMode === 'orphans' ? (
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-gray-900">
              Orphan Children ({filteredOrphans.length})
            </h2>
          </CardHeader>
          <CardContent className="p-0">
            {filteredOrphans.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Baby className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p>No orphans found</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredOrphans.map((orphan) => (
                  <div
                    key={orphan.id}
                    className="p-4 hover:bg-gray-50 cursor-pointer"
                    onClick={() => router.push(`/dashboard/families/${orphan.family.id}`)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div
                          className={`w-12 h-12 rounded-full flex items-center justify-center ${
                            orphan.gender === 'MALE' ? 'bg-blue-100' : 'bg-pink-100'
                          }`}
                        >
                          <User
                            className={`h-6 w-6 ${
                              orphan.gender === 'MALE' ? 'text-blue-600' : 'text-pink-600'
                            }`}
                          />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{orphan.fullName}</p>
                          <p className="text-sm text-gray-500">
                            {orphan.gender === 'MALE' ? 'Boy' : 'Girl'}
                            {orphan.age && `, ${orphan.age} years old`}
                          </p>
                          <div className="flex flex-wrap gap-2 mt-2">
                            <Badge variant="warning">Orphan</Badge>
                            {orphan.currentlyStudying && (
                              <Badge variant="success">
                                <GraduationCap className="h-3 w-3 mr-1" />
                                {orphan.schoolName || 'Studying'}
                              </Badge>
                            )}
                          </div>
                          <div className="mt-2 text-xs text-gray-400">
                            <span>Family: {orphan.family.headName}</span>
                            {orphan.family.masjid && (
                              <span className="ml-2">
                                <Building2 className="h-3 w-3 inline mr-1" />
                                {orphan.family.masjid.name}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-gray-400" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-gray-900">
              Families with Orphans ({families.length})
            </h2>
          </CardHeader>
          <CardContent className="p-0">
            {families.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p>No families with orphans found</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {families.map((family) => (
                  <div
                    key={family.id}
                    className="p-4 hover:bg-gray-50 cursor-pointer flex items-center justify-between"
                    onClick={() => router.push(`/dashboard/families/${family.id}`)}
                  >
                    <div>
                      <p className="font-medium text-gray-900">{family.headName}</p>
                      <p className="text-sm text-gray-500">{family.addressLine1}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                        <span className="flex items-center">
                          <Users className="h-3 w-3 mr-1" />
                          {family._count?.members || 0} members
                        </span>
                        {family.masjid && (
                          <span className="flex items-center">
                            <Building2 className="h-3 w-3 mr-1" />
                            {family.masjid.name}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="warning">Has Orphans</Badge>
                      <ChevronRight className="h-5 w-5 text-gray-400" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
