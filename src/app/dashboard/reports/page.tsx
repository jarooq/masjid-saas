'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Badge from '@/components/ui/Badge'
import {
  FileText,
  FileSpreadsheet,
  Filter,
  Search,
  Users,
  Heart,
  UserX,
  Baby,
  Banknote,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Building2,
  MapPin,
  Check,
  X,
} from 'lucide-react'
import { generatePDF, generateExcel, reportColumns } from '@/lib/export'

type ReportType = 'all' | 'zakat' | 'orphans' | 'disabled' | 'widows' | 'elderly' | 'custom'

interface Masjid {
  id: string
  name: string
  district: string | null
  division: string | null
}

interface FilterState {
  reportType: ReportType
  // Masjid/District filters (for GERSL admin)
  selectedDistricts: string[]
  selectedMasjids: string[]
  // Income filters
  minIncome: string
  maxIncome: string
  // Location filters
  city: string
  postalCode: string
  // Category filters
  isZakatEligible: boolean | null
  zakatCategory: string
  hasOrphans: boolean | null
  hasDisabledMembers: boolean | null
  hasWidows: boolean | null
  hasElderly: boolean | null
  hasChronicIllness: boolean | null
  // Member filters
  minMembers: string
  maxMembers: string
  // Age filters (for member reports)
  minAge: string
  maxAge: string
  gender: string
  // Employment
  employmentStatus: string
  housingStatus: string
  // Search
  searchQuery: string
}

const initialFilters: FilterState = {
  reportType: 'all',
  selectedDistricts: [],
  selectedMasjids: [],
  minIncome: '',
  maxIncome: '',
  city: '',
  postalCode: '',
  isZakatEligible: null,
  zakatCategory: '',
  hasOrphans: null,
  hasDisabledMembers: null,
  hasWidows: null,
  hasElderly: null,
  hasChronicIllness: null,
  minMembers: '',
  maxMembers: '',
  minAge: '',
  maxAge: '',
  gender: '',
  employmentStatus: '',
  housingStatus: '',
  searchQuery: '',
}

const reportTypes = [
  { value: 'all', label: 'All Families', icon: Users, description: 'Complete family list' },
  { value: 'zakat', label: 'Zakat Eligible', icon: Banknote, description: 'Zakat beneficiaries' },
  { value: 'orphans', label: 'Orphans', icon: Baby, description: 'Orphan children' },
  { value: 'disabled', label: 'Disabled', icon: UserX, description: 'Disabled members' },
  { value: 'widows', label: 'Widows', icon: Heart, description: 'Widowed members' },
  { value: 'elderly', label: 'Elderly (60+)', icon: Users, description: 'Senior citizens' },
  { value: 'custom', label: 'Custom', icon: Filter, description: 'Custom filters' },
]

const zakatCategories = [
  { value: '', label: 'All Categories' },
  { value: 'FAQIR', label: 'Faqir (Poor)' },
  { value: 'MISKIN', label: 'Miskin (Needy)' },
  { value: 'GHARIMIN', label: 'Gharimin (In Debt)' },
  { value: 'FI_SABILILLAH', label: 'Fi Sabilillah' },
  { value: 'IBN_SABIL', label: 'Ibn Sabil (Traveler)' },
]

const employmentStatuses = [
  { value: '', label: 'All' },
  { value: 'EMPLOYED_FULL_TIME', label: 'Employed Full Time' },
  { value: 'EMPLOYED_PART_TIME', label: 'Employed Part Time' },
  { value: 'SELF_EMPLOYED', label: 'Self Employed' },
  { value: 'UNEMPLOYED', label: 'Unemployed' },
  { value: 'RETIRED', label: 'Retired' },
  { value: 'UNABLE_TO_WORK', label: 'Unable to Work' },
]

const housingStatuses = [
  { value: '', label: 'All' },
  { value: 'OWNED', label: 'Owned' },
  { value: 'RENTED', label: 'Rented' },
  { value: 'FAMILY_OWNED', label: 'Family Owned' },
  { value: 'GOVERNMENT_HOUSING', label: 'Government Housing' },
  { value: 'TEMPORARY', label: 'Temporary' },
  { value: 'HOMELESS', label: 'Homeless' },
]

// Sri Lanka districts
const sriLankaDistricts = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo',
  'Galle', 'Gampaha', 'Hambantota', 'Jaffna', 'Kalutara',
  'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar',
  'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya',
  'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya'
]

export default function ReportsPage() {
  const { data: session } = useSession()
  const [filters, setFilters] = useState<FilterState>(initialFilters)
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [previewMode, setPreviewMode] = useState(false)
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [activeFiltersCount, setActiveFiltersCount] = useState(0)

  // For GERSL admin - list of all masjids
  const [allMasjids, setAllMasjids] = useState<Masjid[]>([])
  const [loadingMasjids, setLoadingMasjids] = useState(false)
  const [showDistrictDropdown, setShowDistrictDropdown] = useState(false)
  const [showMasjidDropdown, setShowMasjidDropdown] = useState(false)
  const [masjidSearchQuery, setMasjidSearchQuery] = useState('')

  const isAdmin = session?.user?.role === 'SUPER_ADMIN' || session?.user?.role === 'GERSL_VIEWER'

  // Fetch masjids for admin users
  useEffect(() => {
    if (isAdmin) {
      const fetchMasjids = async () => {
        setLoadingMasjids(true)
        try {
          const res = await fetch('/api/masjids?limit=500')
          if (res.ok) {
            const data = await res.json()
            setAllMasjids(data.masjids || [])
          }
        } catch (error) {
          console.error('Failed to fetch masjids')
        } finally {
          setLoadingMasjids(false)
        }
      }
      fetchMasjids()
    }
  }, [isAdmin])

  // Get masjids filtered by selected districts
  const availableMasjids = filters.selectedDistricts.length > 0
    ? allMasjids.filter((m) => m.district && filters.selectedDistricts.includes(m.district))
    : allMasjids

  // Filter masjids by search query
  const filteredMasjids = masjidSearchQuery
    ? availableMasjids.filter((m) => m.name.toLowerCase().includes(masjidSearchQuery.toLowerCase()))
    : availableMasjids

  // Count active filters
  useEffect(() => {
    let count = 0
    if (filters.selectedDistricts.length > 0) count++
    if (filters.selectedMasjids.length > 0) count++
    if (filters.minIncome) count++
    if (filters.maxIncome) count++
    if (filters.city) count++
    if (filters.postalCode) count++
    if (filters.isZakatEligible !== null) count++
    if (filters.zakatCategory) count++
    if (filters.hasOrphans !== null) count++
    if (filters.hasDisabledMembers !== null) count++
    if (filters.hasWidows !== null) count++
    if (filters.hasElderly !== null) count++
    if (filters.hasChronicIllness !== null) count++
    if (filters.minMembers) count++
    if (filters.maxMembers) count++
    if (filters.minAge) count++
    if (filters.maxAge) count++
    if (filters.gender) count++
    if (filters.employmentStatus) count++
    if (filters.housingStatus) count++
    if (filters.searchQuery) count++
    setActiveFiltersCount(count)
  }, [filters])

  const updateFilter = (key: keyof FilterState, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  const resetFilters = () => {
    setFilters(initialFilters)
    setData([])
    setPreviewMode(false)
  }

  // Toggle district selection
  const toggleDistrict = (district: string) => {
    setFilters((prev) => {
      const newDistricts = prev.selectedDistricts.includes(district)
        ? prev.selectedDistricts.filter((d) => d !== district)
        : [...prev.selectedDistricts, district]

      // Clear masjid selection if districts change
      const newMasjids = newDistricts.length > 0
        ? prev.selectedMasjids.filter((id) => {
            const masjid = allMasjids.find((m) => m.id === id)
            return masjid?.district && newDistricts.includes(masjid.district)
          })
        : prev.selectedMasjids

      return {
        ...prev,
        selectedDistricts: newDistricts,
        selectedMasjids: newMasjids,
      }
    })
  }

  // Toggle masjid selection
  const toggleMasjid = (masjidId: string) => {
    setFilters((prev) => ({
      ...prev,
      selectedMasjids: prev.selectedMasjids.includes(masjidId)
        ? prev.selectedMasjids.filter((id) => id !== masjidId)
        : [...prev.selectedMasjids, masjidId],
    }))
  }

  // Select all available masjids
  const selectAllMasjids = () => {
    setFilters((prev) => ({
      ...prev,
      selectedMasjids: availableMasjids.map((m) => m.id),
    }))
  }

  // Clear selections
  const clearDistrictSelection = () => {
    setFilters((prev) => ({
      ...prev,
      selectedDistricts: [],
      selectedMasjids: [],
    }))
  }

  const clearMasjidSelection = () => {
    setFilters((prev) => ({
      ...prev,
      selectedMasjids: [],
    }))
  }

  const fetchData = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()

      // Add masjid/district filters for admin
      if (isAdmin) {
        if (filters.selectedMasjids.length > 0) {
          params.append('masjidIds', filters.selectedMasjids.join(','))
        } else if (filters.selectedDistricts.length > 0) {
          // If districts selected but no specific masjids, filter by district
          params.append('district', filters.selectedDistricts[0]) // API handles one district at a time
        }
      }

      // Build query params based on report type and filters
      if (filters.reportType === 'zakat' || filters.isZakatEligible === true) {
        params.append('zakatOnly', 'true')
      }
      if (filters.reportType === 'orphans' || filters.hasOrphans === true) {
        params.append('orphansOnly', 'true')
      }
      if (filters.reportType === 'disabled' || filters.hasDisabledMembers === true) {
        params.append('disabledOnly', 'true')
      }
      if (filters.reportType === 'widows' || filters.hasWidows === true) {
        params.append('widowsOnly', 'true')
      }
      if (filters.reportType === 'elderly' || filters.hasElderly === true) {
        params.append('elderlyOnly', 'true')
      }
      if (filters.hasChronicIllness === true) {
        params.append('chronicIllnessOnly', 'true')
      }
      if (filters.zakatCategory) {
        params.append('zakatCategory', filters.zakatCategory)
      }
      if (filters.city) {
        params.append('city', filters.city)
      }
      if (filters.minIncome) {
        params.append('minIncome', filters.minIncome)
      }
      if (filters.maxIncome) {
        params.append('maxIncome', filters.maxIncome)
      }
      if (filters.employmentStatus) {
        params.append('employmentStatus', filters.employmentStatus)
      }
      if (filters.housingStatus) {
        params.append('housingStatus', filters.housingStatus)
      }
      if (filters.searchQuery) {
        params.append('search', filters.searchQuery)
      }

      params.append('limit', '1000') // Get all for export

      const response = await fetch(`/api/families?${params.toString()}`)
      const result = await response.json()

      if (response.ok) {
        // Transform data based on report type
        let transformedData = result.families || []

        if (['orphans', 'disabled', 'widows', 'elderly'].includes(filters.reportType)) {
          // Flatten to member level for these reports
          transformedData = transformedData.flatMap((family: any) => {
            return (family.members || [])
              .filter((member: any) => {
                if (filters.reportType === 'orphans') return member.isOrphan
                if (filters.reportType === 'disabled') return member.isDisabled
                if (filters.reportType === 'widows') return member.isWidow
                if (filters.reportType === 'elderly') return (member.age || 0) >= 60
                return true
              })
              .filter((member: any) => {
                // Age filter
                if (filters.minAge && (member.age || 0) < parseInt(filters.minAge)) return false
                if (filters.maxAge && (member.age || 0) > parseInt(filters.maxAge)) return false
                // Gender filter
                if (filters.gender && member.gender !== filters.gender) return false
                return true
              })
              .map((member: any) => ({
                ...member,
                familyHead: family.headName,
                familyHeadNIC: family.headNIC,
                address: family.addressLine1,
                city: family.city,
                phone: family.headPhone,
                masjidName: family.masjid?.name || '-',
              }))
          })
        } else {
          // Add member count for family reports
          transformedData = transformedData.map((family: any) => ({
            ...family,
            memberCount: family._count?.members || family.members?.length || 0,
            masjidName: family.masjid?.name || '-',
          }))
        }

        setData(transformedData)
        setPreviewMode(true)
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getReportTitle = () => {
    const type = reportTypes.find((t) => t.value === filters.reportType)
    return type?.label || 'Custom Report'
  }

  const getReportSubtitle = () => {
    if (isAdmin) {
      if (filters.selectedMasjids.length === 1) {
        const masjid = allMasjids.find((m) => m.id === filters.selectedMasjids[0])
        return masjid?.name || 'Selected Masjid'
      } else if (filters.selectedMasjids.length > 1) {
        return `${filters.selectedMasjids.length} Masjids Selected`
      } else if (filters.selectedDistricts.length > 0) {
        return filters.selectedDistricts.join(', ')
      }
      return 'All Masjids'
    }
    return 'Masjid Family Database'
  }

  const getColumns = () => {
    const baseColumns = (() => {
      switch (filters.reportType) {
        case 'zakat':
          return reportColumns.zakatFamilies
        case 'orphans':
          return reportColumns.orphans
        case 'disabled':
          return reportColumns.disabled
        case 'widows':
          return reportColumns.widows
        case 'elderly':
          return reportColumns.elderly
        default:
          return reportColumns.families
      }
    })()

    // Add masjid column for admin users if multiple masjids selected
    if (isAdmin && (filters.selectedMasjids.length !== 1)) {
      return [...baseColumns, { header: 'Masjid', key: 'masjidName', width: 20 }]
    }

    return baseColumns
  }

  const [masjidName, setMasjidName] = useState<string>('')
  const [exportingPDF, setExportingPDF] = useState(false)

  // Fetch masjid name for the logged-in user
  useEffect(() => {
    const fetchMasjidInfo = async () => {
      try {
        const res = await fetch('/api/user/profile')
        if (res.ok) {
          const data = await res.json()
          if (data.user?.masjid?.name) {
            setMasjidName(data.user.masjid.name)
          }
        }
      } catch (error) {
        console.error('Failed to fetch masjid info')
      }
    }
    fetchMasjidInfo()
  }, [])

  const handleExportPDF = async () => {
    setExportingPDF(true)
    try {
      await generatePDF({
        title: `${getReportTitle()} Report`,
        subtitle: getReportSubtitle(),
        filename: `${filters.reportType}-report-${new Date().toISOString().split('T')[0]}`,
        columns: getColumns(),
        data,
        orientation: data.length > 0 && getColumns().length > 6 ? 'landscape' : 'portrait',
        masjidName: isAdmin ? getReportSubtitle() : (masjidName || undefined),
      })
    } finally {
      setExportingPDF(false)
    }
  }

  const handleExportExcel = () => {
    generateExcel({
      title: `${getReportTitle()} Report`,
      filename: `${filters.reportType}-report-${new Date().toISOString().split('T')[0]}`,
      columns: getColumns(),
      data,
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Export</h1>
          <p className="text-gray-500 mt-1">Generate and export custom reports</p>
        </div>
        <Button variant="ghost" size="sm" onClick={resetFilters}>
          <RefreshCw className="h-4 w-4 mr-1" />
          Reset All Filters
        </Button>
      </div>

      {/* Step 1: GERSL Admin - District Selection */}
      {isAdmin && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-emerald-100 text-emerald-700 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">1</div>
                <MapPin className="h-5 w-5 text-emerald-600" />
                <h3 className="text-lg font-semibold text-gray-900">Select District(s)</h3>
              </div>
              {filters.selectedDistricts.length > 0 && (
                <Button variant="ghost" size="sm" onClick={clearDistrictSelection}>
                  <X className="h-4 w-4 mr-1" />
                  Clear
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <div
                onClick={() => setShowDistrictDropdown(!showDistrictDropdown)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg cursor-pointer bg-white min-h-[48px] flex flex-wrap gap-2 items-center hover:border-emerald-400 transition-colors"
              >
                {filters.selectedDistricts.length === 0 ? (
                  <span className="text-gray-400">Click to select districts (leave empty for all)</span>
                ) : (
                  filters.selectedDistricts.map((district) => (
                    <span
                      key={district}
                      className="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1"
                    >
                      {district}
                      <X
                        className="h-3 w-3 cursor-pointer hover:text-emerald-900"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleDistrict(district)
                        }}
                      />
                    </span>
                  ))
                )}
                <ChevronDown className="h-5 w-5 text-gray-400 ml-auto" />
              </div>

              {showDistrictDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                  {sriLankaDistricts.map((district) => (
                    <div
                      key={district}
                      onClick={() => toggleDistrict(district)}
                      className={`px-4 py-2 cursor-pointer hover:bg-gray-50 flex items-center justify-between ${
                        filters.selectedDistricts.includes(district) ? 'bg-emerald-50' : ''
                      }`}
                    >
                      <span className="text-gray-900">{district}</span>
                      {filters.selectedDistricts.includes(district) && (
                        <Check className="h-4 w-4 text-emerald-600" />
                      )}
                    </div>
                  ))}
                  <div className="p-2 border-t bg-gray-50 sticky bottom-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full"
                      onClick={() => setShowDistrictDropdown(false)}
                    >
                      Done
                    </Button>
                  </div>
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {filters.selectedDistricts.length > 0
                ? `${availableMasjids.length} masjids available in selected district(s)`
                : 'Select districts to filter available masjids, or leave empty for all'}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Step 2: GERSL Admin - Masjid Selection */}
      {isAdmin && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-emerald-100 text-emerald-700 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">2</div>
                <Building2 className="h-5 w-5 text-emerald-600" />
                <h3 className="text-lg font-semibold text-gray-900">Select Masjid(s)</h3>
                {filters.selectedMasjids.length > 0 && (
                  <Badge variant="success">{filters.selectedMasjids.length} selected</Badge>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={selectAllMasjids} disabled={loadingMasjids}>
                  Select All
                </Button>
                {filters.selectedMasjids.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={clearMasjidSelection}>
                    <X className="h-4 w-4 mr-1" />
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <div
                onClick={() => setShowMasjidDropdown(!showMasjidDropdown)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg cursor-pointer bg-white min-h-[48px] flex flex-wrap gap-2 items-center hover:border-emerald-400 transition-colors"
              >
                {filters.selectedMasjids.length === 0 ? (
                  <span className="text-gray-400">
                    {filters.selectedDistricts.length > 0
                      ? `Click to select from ${availableMasjids.length} masjids`
                      : 'Click to select masjids (leave empty for all)'}
                  </span>
                ) : (
                  <>
                    {filters.selectedMasjids.slice(0, 4).map((id) => {
                      const masjid = allMasjids.find((m) => m.id === id)
                      return (
                        <span
                          key={id}
                          className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1"
                        >
                          {masjid?.name || id}
                          <X
                            className="h-3 w-3 cursor-pointer hover:text-blue-900"
                            onClick={(e) => {
                              e.stopPropagation()
                              toggleMasjid(id)
                            }}
                          />
                        </span>
                      )
                    })}
                    {filters.selectedMasjids.length > 4 && (
                      <span className="text-gray-500 text-sm">
                        +{filters.selectedMasjids.length - 4} more
                      </span>
                    )}
                  </>
                )}
                <ChevronDown className="h-5 w-5 text-gray-400 ml-auto" />
              </div>

              {showMasjidDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-80 overflow-hidden">
                  {/* Search */}
                  <div className="p-3 border-b sticky top-0 bg-white">
                    <Input
                      placeholder="Search masjids..."
                      value={masjidSearchQuery}
                      onChange={(e) => setMasjidSearchQuery(e.target.value)}
                    />
                  </div>

                  {/* Masjid List */}
                  <div className="max-h-56 overflow-y-auto">
                    {loadingMasjids ? (
                      <div className="p-4 text-center text-gray-500">Loading...</div>
                    ) : filteredMasjids.length === 0 ? (
                      <div className="p-4 text-center text-gray-500">No masjids found</div>
                    ) : (
                      filteredMasjids.map((masjid) => (
                        <div
                          key={masjid.id}
                          onClick={() => toggleMasjid(masjid.id)}
                          className={`px-4 py-3 cursor-pointer hover:bg-gray-50 flex items-center justify-between border-b border-gray-100 ${
                            filters.selectedMasjids.includes(masjid.id) ? 'bg-blue-50' : ''
                          }`}
                        >
                          <div>
                            <p className="font-medium text-gray-900">{masjid.name}</p>
                            <p className="text-sm text-gray-500">
                              {masjid.district || 'No district'} • {masjid.division || 'No division'}
                            </p>
                          </div>
                          {filters.selectedMasjids.includes(masjid.id) && (
                            <Check className="h-5 w-5 text-blue-600" />
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Close button */}
                  <div className="p-2 border-t bg-gray-50 sticky bottom-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full"
                      onClick={() => setShowMasjidDropdown(false)}
                    >
                      Done
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Report Type Selection */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <div className="bg-emerald-100 text-emerald-700 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">3</div>
            )}
            <h3 className="text-lg font-semibold text-gray-900">Select Beneficiary Type / Report</h3>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {reportTypes.map((type) => {
              const Icon = type.icon
              const isSelected = filters.reportType === type.value
              return (
                <button
                  key={type.value}
                  onClick={() => {
                    updateFilter('reportType', type.value)
                    setPreviewMode(false)
                  }}
                  className={`p-4 rounded-lg border-2 transition-all text-center ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50 shadow-md'
                      : 'border-gray-200 hover:border-emerald-300 hover:bg-gray-50'
                  }`}
                >
                  <Icon
                    className={`h-8 w-8 mx-auto mb-2 ${isSelected ? 'text-emerald-600' : 'text-gray-400'}`}
                  />
                  <p
                    className={`font-semibold text-sm ${
                      isSelected ? 'text-emerald-700' : 'text-gray-700'
                    }`}
                  >
                    {type.label}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">{type.description}</p>
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Step 4: Additional Filters */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            {isAdmin && (
              <div className="bg-emerald-100 text-emerald-700 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">4</div>
            )}
            <Filter className="h-5 w-5 text-gray-500" />
            <h3 className="text-lg font-semibold text-gray-900">Additional Filters</h3>
            {activeFiltersCount > 0 && (
              <Badge variant="info">{activeFiltersCount} active</Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
          >
            {showAdvancedFilters ? (
              <ChevronUp className="h-4 w-4 mr-1" />
            ) : (
              <ChevronDown className="h-4 w-4 mr-1" />
            )}
            {showAdvancedFilters ? 'Less' : 'More'} Filters
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search */}
          <div>
            <Input
              placeholder="Search by name, NIC, phone, or address..."
              value={filters.searchQuery}
              onChange={(e) => updateFilter('searchQuery', e.target.value)}
              className="w-full"
            />
          </div>

          {/* Basic Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
              <Input
                placeholder="Filter by city"
                value={filters.city}
                onChange={(e) => updateFilter('city', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min Income</label>
              <Input
                type="number"
                placeholder="0"
                value={filters.minIncome}
                onChange={(e) => updateFilter('minIncome', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Income</label>
              <Input
                type="number"
                placeholder="No limit"
                value={filters.maxIncome}
                onChange={(e) => updateFilter('maxIncome', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Zakat Category</label>
              <select
                value={filters.zakatCategory}
                onChange={(e) => updateFilter('zakatCategory', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {zakatCategories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Advanced Filters */}
          {showAdvancedFilters && (
            <>
              {/* Category Checkboxes */}
              <div className="border-t pt-4">
                <p className="text-sm font-medium text-gray-700 mb-3">Include families with:</p>
                <div className="flex flex-wrap gap-4">
                  {[
                    { key: 'isZakatEligible', label: 'Zakat Eligible' },
                    { key: 'hasOrphans', label: 'Orphans' },
                    { key: 'hasDisabledMembers', label: 'Disabled Members' },
                    { key: 'hasWidows', label: 'Widows' },
                    { key: 'hasElderly', label: 'Elderly' },
                    { key: 'hasChronicIllness', label: 'Chronic Illness' },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filters[item.key as keyof FilterState] === true}
                        onChange={(e) =>
                          updateFilter(
                            item.key as keyof FilterState,
                            e.target.checked ? true : null
                          )
                        }
                        className="h-4 w-4 text-emerald-600 rounded"
                      />
                      <span className="text-sm text-gray-700">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* More filters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 border-t pt-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Employment Status
                  </label>
                  <select
                    value={filters.employmentStatus}
                    onChange={(e) => updateFilter('employmentStatus', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {employmentStatuses.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Housing Status
                  </label>
                  <select
                    value={filters.housingStatus}
                    onChange={(e) => updateFilter('housingStatus', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {housingStatuses.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min Age</label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={filters.minAge}
                    onChange={(e) => updateFilter('minAge', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Age</label>
                  <Input
                    type="number"
                    placeholder="No limit"
                    value={filters.maxAge}
                    onChange={(e) => updateFilter('maxAge', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                  <select
                    value={filters.gender}
                    onChange={(e) => updateFilter('gender', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">All</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Postal Code</label>
                  <Input
                    placeholder="Filter by postal code"
                    value={filters.postalCode}
                    onChange={(e) => updateFilter('postalCode', e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          {/* Generate Button */}
          <div className="flex justify-end pt-4 border-t">
            <Button onClick={fetchData} isLoading={loading} size="lg">
              <Search className="h-5 w-5 mr-2" />
              Generate Report
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Preview & Export - Full Width */}
      {previewMode && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-gray-900">{getReportTitle()} Report</h3>
              <p className="text-sm text-gray-500 mt-1">
                {data.length} records found
                {isAdmin && ` • ${getReportSubtitle()}`}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleExportPDF} disabled={exportingPDF}>
                <FileText className="h-4 w-4 mr-2" />
                {exportingPDF ? 'Generating...' : 'Export PDF'}
              </Button>
              <Button variant="outline" onClick={handleExportExcel}>
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Export Excel
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {data.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No records found matching your criteria</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-emerald-600 text-white">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">
                        #
                      </th>
                      {getColumns().map((col) => (
                        <th
                          key={col.key}
                          className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider"
                        >
                          {col.header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {data.slice(0, 50).map((row, index) => (
                      <tr
                        key={index}
                        className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-emerald-50 transition-colors`}
                      >
                        <td className="px-4 py-3 text-sm text-gray-500 font-medium">
                          {index + 1}
                        </td>
                        {getColumns().map((col) => (
                          <td key={col.key} className="px-4 py-3 text-sm text-gray-900">
                            {formatValue(row[col.key], col.key)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.length > 50 && (
                  <div className="text-center py-4 text-sm text-gray-500 bg-gray-100 border-t">
                    Showing 50 of {data.length} records. Export to see all.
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

function formatValue(value: any, key: string): string {
  if (value === null || value === undefined) return '-'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (key.toLowerCase().includes('income') || key.toLowerCase().includes('amount')) {
    return `LKR ${Number(value).toLocaleString()}`
  }
  if (key === 'zakatCategory') {
    const categories: Record<string, string> = {
      FAQIR: 'Faqir',
      MISKIN: 'Miskin',
      GHARIMIN: 'Gharimin',
      FI_SABILILLAH: 'Fi Sabilillah',
      IBN_SABIL: 'Ibn Sabil',
    }
    return categories[value] || value
  }
  if (key === 'gender') {
    return value === 'MALE' ? 'Male' : 'Female'
  }
  return String(value)
}
