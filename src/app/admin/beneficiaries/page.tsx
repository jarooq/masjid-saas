'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Badge from '@/components/ui/Badge'
import {
  MapPin,
  Building2,
  Users,
  Heart,
  Baby,
  UserX,
  Search,
  FileText,
  FileSpreadsheet,
  Check,
  X,
  Filter,
  ChevronDown,
  ChevronUp,
  Download,
  RefreshCw,
} from 'lucide-react'
import { generatePDF, generateExcel, reportColumns } from '@/lib/export'
import { getDistrictNames, getDivisionsByDistrict } from '@/lib/sriLankaLocations'

interface Masjid {
  id: string
  name: string
  district?: string
  division?: string
  city?: string
  _count?: { families: number }
}

interface Family {
  id: string
  headName: string
  headNIC: string
  headPhone?: string
  addressLine1: string
  city?: string
  monthlyIncome?: number
  isZakatEligible: boolean
  zakatCategory?: string
  hasOrphans: boolean
  hasDisabledMembers: boolean
  hasWidows: boolean
  hasElderly: boolean
  masjid: { id: string; name: string; district?: string; division?: string }
  members?: any[]
  _count?: { members: number }
}

type BeneficiaryType = 'zakat' | 'orphans' | 'disabled' | 'widows' | 'elderly' | 'all'

const beneficiaryTypes = [
  { value: 'zakat', label: 'Zakat Eligible', icon: Heart, color: 'text-red-600 bg-red-100' },
  { value: 'orphans', label: 'Orphans', icon: Baby, color: 'text-amber-600 bg-amber-100' },
  { value: 'disabled', label: 'Disabled', icon: UserX, color: 'text-blue-600 bg-blue-100' },
  { value: 'widows', label: 'Widows', icon: Users, color: 'text-purple-600 bg-purple-100' },
  { value: 'elderly', label: 'Elderly (60+)', icon: Users, color: 'text-gray-600 bg-gray-100' },
  { value: 'all', label: 'All Families', icon: Users, color: 'text-emerald-600 bg-emerald-100' },
]

export default function BeneficiariesPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  // Check authorization
  useEffect(() => {
    if (status === 'authenticated') {
      if (session?.user?.role !== 'SUPER_ADMIN' && session?.user?.role !== 'GERSL_VIEWER') {
        router.push('/dashboard')
      }
    }
  }, [session, status, router])

  // State
  const [loading, setLoading] = useState(false)
  const [masjidsLoading, setMasjidsLoading] = useState(true)
  const [allMasjids, setAllMasjids] = useState<Masjid[]>([])
  const [filteredMasjids, setFilteredMasjids] = useState<Masjid[]>([])
  const [selectedMasjids, setSelectedMasjids] = useState<string[]>([])
  const [beneficiaries, setBeneficiaries] = useState<Family[]>([])
  const [showResults, setShowResults] = useState(false)

  // Filters
  const [selectedDistrict, setSelectedDistrict] = useState<string>('')
  const [selectedDivision, setSelectedDivision] = useState<string>('')
  const [beneficiaryType, setBeneficiaryType] = useState<BeneficiaryType>('zakat')
  const [maxBeneficiaries, setMaxBeneficiaries] = useState<string>('')
  const [showFilters, setShowFilters] = useState(true)

  const districts = getDistrictNames()
  const divisions = selectedDistrict ? getDivisionsByDistrict(selectedDistrict) : []

  // Fetch all masjids
  useEffect(() => {
    const fetchMasjids = async () => {
      setMasjidsLoading(true)
      try {
        const response = await fetch('/api/masjids?limit=1000')
        const data = await response.json()
        setAllMasjids(data.masjids || [])
        setFilteredMasjids(data.masjids || [])
      } catch (error) {
        console.error('Failed to fetch masjids:', error)
      } finally {
        setMasjidsLoading(false)
      }
    }
    fetchMasjids()
  }, [])

  // Filter masjids by district/division
  useEffect(() => {
    let filtered = allMasjids

    if (selectedDistrict) {
      filtered = filtered.filter((m) => m.district === selectedDistrict)
    }

    if (selectedDivision) {
      filtered = filtered.filter((m) => m.division === selectedDivision)
    }

    setFilteredMasjids(filtered)
    // Clear selected masjids when filter changes
    setSelectedMasjids([])
  }, [selectedDistrict, selectedDivision, allMasjids])

  const toggleMasjidSelection = (masjidId: string) => {
    setSelectedMasjids((prev) =>
      prev.includes(masjidId)
        ? prev.filter((id) => id !== masjidId)
        : [...prev, masjidId]
    )
  }

  const selectAllMasjids = () => {
    if (selectedMasjids.length === filteredMasjids.length) {
      setSelectedMasjids([])
    } else {
      setSelectedMasjids(filteredMasjids.map((m) => m.id))
    }
  }

  const fetchBeneficiaries = async () => {
    if (selectedMasjids.length === 0) {
      alert('Please select at least one Masjid')
      return
    }

    setLoading(true)
    setShowResults(false)

    try {
      // Fetch families from all selected masjids
      const allFamilies: Family[] = []

      for (const masjidId of selectedMasjids) {
        const params = new URLSearchParams({
          masjidId,
          limit: '1000',
        })

        // Apply beneficiary type filter
        if (beneficiaryType === 'zakat') params.append('zakatOnly', 'true')
        if (beneficiaryType === 'orphans') params.append('orphansOnly', 'true')
        if (beneficiaryType === 'disabled') params.append('disabledOnly', 'true')
        if (beneficiaryType === 'widows') params.append('widowsOnly', 'true')
        if (beneficiaryType === 'elderly') params.append('elderlyOnly', 'true')

        const response = await fetch(`/api/families?${params.toString()}`)
        const data = await response.json()

        if (data.families) {
          allFamilies.push(...data.families)
        }
      }

      // Apply max limit if specified
      let limitedFamilies = allFamilies
      if (maxBeneficiaries && parseInt(maxBeneficiaries) > 0) {
        limitedFamilies = allFamilies.slice(0, parseInt(maxBeneficiaries))
      }

      setBeneficiaries(limitedFamilies)
      setShowResults(true)
    } catch (error) {
      console.error('Failed to fetch beneficiaries:', error)
    } finally {
      setLoading(false)
    }
  }

  const getReportTitle = () => {
    const type = beneficiaryTypes.find((t) => t.value === beneficiaryType)
    let title = type?.label || 'Beneficiaries'

    if (selectedDistrict) {
      title += ` - ${selectedDistrict}`
      if (selectedDivision) {
        title += ` (${selectedDivision})`
      }
    }

    return title
  }

  const handleExportPDF = () => {
    const exportData = beneficiaries.map((f) => ({
      ...f,
      masjidName: f.masjid?.name || '',
      district: f.masjid?.district || '',
      division: f.masjid?.division || '',
      memberCount: f._count?.members || f.members?.length || 0,
    }))

    generatePDF({
      title: getReportTitle(),
      subtitle: `${selectedMasjids.length} Masjids - ${beneficiaries.length} Beneficiaries`,
      filename: `beneficiaries-${beneficiaryType}-${new Date().toISOString().split('T')[0]}`,
      columns: [
        { header: 'Head Name', key: 'headName', width: 25 },
        { header: 'NIC', key: 'headNIC', width: 15 },
        { header: 'Phone', key: 'headPhone', width: 15 },
        { header: 'Address', key: 'addressLine1', width: 25 },
        { header: 'Masjid', key: 'masjidName', width: 20 },
        { header: 'District', key: 'district', width: 15 },
        { header: 'Members', key: 'memberCount', width: 10 },
      ],
      data: exportData,
      orientation: 'landscape',
    })
  }

  const handleExportExcel = () => {
    const exportData = beneficiaries.map((f) => ({
      ...f,
      masjidName: f.masjid?.name || '',
      district: f.masjid?.district || '',
      division: f.masjid?.division || '',
      memberCount: f._count?.members || f.members?.length || 0,
    }))

    generateExcel({
      title: getReportTitle(),
      filename: `beneficiaries-${beneficiaryType}-${new Date().toISOString().split('T')[0]}`,
      columns: [
        { header: 'Head Name', key: 'headName', width: 25 },
        { header: 'NIC', key: 'headNIC', width: 15 },
        { header: 'Phone', key: 'headPhone', width: 15 },
        { header: 'Address', key: 'addressLine1', width: 30 },
        { header: 'City', key: 'city', width: 15 },
        { header: 'Masjid', key: 'masjidName', width: 25 },
        { header: 'District', key: 'district', width: 15 },
        { header: 'Division', key: 'division', width: 15 },
        { header: 'Members', key: 'memberCount', width: 10 },
        { header: 'Monthly Income', key: 'monthlyIncome', width: 15 },
        { header: 'Zakat Category', key: 'zakatCategory', width: 15 },
      ],
      data: exportData,
    })
  }

  const resetFilters = () => {
    setSelectedDistrict('')
    setSelectedDivision('')
    setSelectedMasjids([])
    setBeneficiaryType('zakat')
    setMaxBeneficiaries('')
    setBeneficiaries([])
    setShowResults(false)
  }

  if (status === 'loading' || masjidsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Download className="h-6 w-6 text-emerald-600 mr-2" />
            Beneficiary List Generator
          </h1>
          <p className="text-gray-500 mt-1">
            Generate beneficiary lists by District, Division, and Masjid
          </p>
        </div>
        <Button variant="ghost" onClick={resetFilters}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Reset All
        </Button>
      </div>

      {/* Beneficiary Type Selection */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold text-gray-900">1. Select Beneficiary Type</h3>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {beneficiaryTypes.map((type) => {
              const Icon = type.icon
              const isSelected = beneficiaryType === type.value
              return (
                <button
                  key={type.value}
                  onClick={() => setBeneficiaryType(type.value as BeneficiaryType)}
                  className={`p-4 rounded-lg border-2 transition-all text-center ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-gray-200 hover:border-emerald-300'
                  }`}
                >
                  <div
                    className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center ${type.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <p
                    className={`font-medium text-sm mt-2 ${
                      isSelected ? 'text-emerald-700' : 'text-gray-700'
                    }`}
                  >
                    {type.label}
                  </p>
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Geographic Filters */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">2. Select Location</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
          >
            {showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </CardHeader>
        {showFilters && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <MapPin className="h-4 w-4 inline mr-1" />
                  District
                </label>
                <select
                  value={selectedDistrict}
                  onChange={(e) => {
                    setSelectedDistrict(e.target.value)
                    setSelectedDivision('')
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">All Districts</option>
                  {districts.map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <MapPin className="h-4 w-4 inline mr-1" />
                  Division (DS)
                </label>
                <select
                  value={selectedDivision}
                  onChange={(e) => setSelectedDivision(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  disabled={!selectedDistrict}
                >
                  <option value="">All Divisions</option>
                  {divisions.map((division) => (
                    <option key={division} value={division}>
                      {division}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Max Beneficiaries (optional)
                </label>
                <Input
                  type="number"
                  placeholder="e.g., 1000"
                  value={maxBeneficiaries}
                  onChange={(e) => setMaxBeneficiaries(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Masjid Selection */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">3. Select Masjids</h3>
            <p className="text-sm text-gray-500">
              {filteredMasjids.length} Masjids available
              {selectedMasjids.length > 0 && ` • ${selectedMasjids.length} selected`}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={selectAllMasjids}>
            {selectedMasjids.length === filteredMasjids.length ? (
              <>
                <X className="h-4 w-4 mr-1" />
                Deselect All
              </>
            ) : (
              <>
                <Check className="h-4 w-4 mr-1" />
                Select All
              </>
            )}
          </Button>
        </CardHeader>
        <CardContent>
          {filteredMasjids.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Building2 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No Masjids found in this location</p>
              <p className="text-sm">Try selecting a different district or division</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto">
              {filteredMasjids.map((masjid) => {
                const isSelected = selectedMasjids.includes(masjid.id)
                return (
                  <button
                    key={masjid.id}
                    onClick={() => toggleMasjidSelection(masjid.id)}
                    className={`p-3 rounded-lg border-2 text-left transition-all ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50'
                        : 'border-gray-200 hover:border-emerald-300'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{masjid.name}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {[masjid.division, masjid.district].filter(Boolean).join(', ') ||
                            masjid.city ||
                            'Location not set'}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          <Users className="h-3 w-3 inline mr-1" />
                          {masjid._count?.families || 0} families
                        </p>
                      </div>
                      {isSelected && (
                        <div className="flex-shrink-0 ml-2">
                          <Check className="h-5 w-5 text-emerald-600" />
                        </div>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generate Button */}
      <div className="flex justify-center">
        <Button
          size="lg"
          onClick={fetchBeneficiaries}
          isLoading={loading}
          disabled={selectedMasjids.length === 0}
        >
          <Search className="h-5 w-5 mr-2" />
          Generate Beneficiary List
        </Button>
      </div>

      {/* Results */}
      {showResults && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{getReportTitle()}</h3>
              <p className="text-sm text-gray-500">
                {beneficiaries.length} beneficiaries from {selectedMasjids.length} Masjids
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleExportPDF}>
                <FileText className="h-4 w-4 mr-2" />
                Export PDF
              </Button>
              <Button variant="outline" onClick={handleExportExcel}>
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Export Excel
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {beneficiaries.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No beneficiaries found matching your criteria</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        #
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Head Name
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        NIC
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Phone
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Address
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Masjid
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {beneficiaries.slice(0, 50).map((family, index) => (
                      <tr key={family.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-4 py-3 text-sm text-gray-500">{index + 1}</td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">
                          {family.headName}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500 font-mono">
                          {family.headNIC}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {family.headPhone || '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {family.addressLine1}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {family.masjid?.name || '-'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {family.isZakatEligible && (
                              <Badge variant="danger">Zakat</Badge>
                            )}
                            {family.hasOrphans && <Badge variant="warning">Orphans</Badge>}
                            {family.hasDisabledMembers && <Badge variant="info">Disabled</Badge>}
                            {family.hasWidows && <Badge variant="default">Widows</Badge>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {beneficiaries.length > 50 && (
                  <div className="text-center py-4 text-sm text-gray-500 bg-gray-50">
                    Showing 50 of {beneficiaries.length} beneficiaries. Export to see all.
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
