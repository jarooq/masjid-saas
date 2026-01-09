'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { Accessibility, Users, Building2, ChevronRight, User, Activity } from 'lucide-react'

interface DisabledMember {
  id: string
  fullName: string
  age?: number
  gender: string
  disabilityType?: string
  hasChronicIllness: boolean
  healthConditions?: string
  isEmployed: boolean
  occupation?: string
  family: {
    id: string
    headName: string
    addressLine1: string
    masjid?: { id: string; name: string }
  }
}

export default function DisabledPage() {
  const router = useRouter()
  const [disabledMembers, setDisabledMembers] = useState<DisabledMember[]>([])
  const [families, setFamilies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<'members' | 'families'>('members')
  const [disabilityFilter, setDisabilityFilter] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        // Fetch families with disabled members
        const response = await fetch('/api/families?disabledOnly=true&limit=100')
        const data = await response.json()
        const disabledFamilies = data.families || []
        setFamilies(disabledFamilies)

        // Extract all disabled members
        const allDisabled: DisabledMember[] = []
        for (const family of disabledFamilies) {
          const familyResponse = await fetch(`/api/families/${family.id}`)
          const familyData = await familyResponse.json()
          if (familyData.family?.members) {
            const disabled = familyData.family.members
              .filter((m: any) => m.isDisabled)
              .map((m: any) => ({
                ...m,
                family: {
                  id: family.id,
                  headName: family.headName,
                  addressLine1: family.addressLine1,
                  masjid: family.masjid,
                },
              }))
            allDisabled.push(...disabled)
          }
        }
        setDisabledMembers(allDisabled)
      } catch (error) {
        console.error('Failed to fetch data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  // Get unique disability types for filtering
  const disabilityTypes = [...new Set(disabledMembers.map((m) => m.disabilityType).filter(Boolean))]

  const filteredMembers = disabilityFilter
    ? disabledMembers.filter((m) => m.disabilityType === disabilityFilter)
    : disabledMembers

  const stats = {
    total: disabledMembers.length,
    withChronicIllness: disabledMembers.filter((m) => m.hasChronicIllness).length,
    employed: disabledMembers.filter((m) => m.isEmployed).length,
    male: disabledMembers.filter((m) => m.gender === 'MALE').length,
    female: disabledMembers.filter((m) => m.gender === 'FEMALE').length,
    families: families.length,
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
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <Accessibility className="h-6 w-6 text-blue-500 mr-2" />
          Disabled Members Registry
        </h1>
        <p className="text-gray-500 mt-1">
          People with disabilities registered in the system
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-blue-600">{stats.total}</p>
            <p className="text-sm text-gray-500">Total Disabled</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-purple-600">{stats.withChronicIllness}</p>
            <p className="text-sm text-gray-500">Chronic Illness</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-emerald-600">{stats.employed}</p>
            <p className="text-sm text-gray-500">Employed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-cyan-600">{stats.male}</p>
            <p className="text-sm text-gray-500">Male</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-pink-600">{stats.female}</p>
            <p className="text-sm text-gray-500">Female</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-gray-600">{stats.families}</p>
            <p className="text-sm text-gray-500">Families</p>
          </CardContent>
        </Card>
      </div>

      {/* View Toggle & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <Button
            variant={viewMode === 'members' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('members')}
          >
            <User className="h-4 w-4 mr-1" />
            By Person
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

        {viewMode === 'members' && disabilityTypes.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={!disabilityFilter ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setDisabilityFilter(null)}
            >
              All Types
            </Button>
            {disabilityTypes.map((type) => (
              <Button
                key={type}
                variant={disabilityFilter === type ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setDisabilityFilter(disabilityFilter === type ? null : type!)}
              >
                {type}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      {viewMode === 'members' ? (
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-gray-900">
              Disabled Members ({filteredMembers.length})
            </h2>
          </CardHeader>
          <CardContent className="p-0">
            {filteredMembers.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Accessibility className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p>No disabled members found</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredMembers.map((member) => (
                  <div
                    key={member.id}
                    className="p-4 hover:bg-gray-50 cursor-pointer"
                    onClick={() => router.push(`/dashboard/families/${member.family.id}`)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          <Accessibility className="h-6 w-6 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{member.fullName}</p>
                          <p className="text-sm text-gray-500">
                            {member.gender === 'MALE' ? 'Male' : 'Female'}
                            {member.age && `, ${member.age} years old`}
                          </p>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {member.disabilityType && (
                              <Badge variant="info">{member.disabilityType}</Badge>
                            )}
                            {member.hasChronicIllness && (
                              <Badge variant="danger">
                                <Activity className="h-3 w-3 mr-1" />
                                Chronic Illness
                              </Badge>
                            )}
                            {member.isEmployed && (
                              <Badge variant="success">Employed: {member.occupation}</Badge>
                            )}
                          </div>
                          {member.healthConditions && (
                            <p className="text-sm text-gray-500 mt-2 bg-gray-50 p-2 rounded">
                              {member.healthConditions}
                            </p>
                          )}
                          <div className="mt-2 text-xs text-gray-400">
                            <span>Family: {member.family.headName}</span>
                            {member.family.masjid && (
                              <span className="ml-2">
                                <Building2 className="h-3 w-3 inline mr-1" />
                                {member.family.masjid.name}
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
              Families with Disabled Members ({families.length})
            </h2>
          </CardHeader>
          <CardContent className="p-0">
            {families.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p>No families with disabled members found</p>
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
                      <Badge variant="info">Has Disabled</Badge>
                      {family.hasChronicIllness && (
                        <Badge variant="danger">Chronic Illness</Badge>
                      )}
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
