'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Input from '@/components/ui/Input'
import {
  Building2,
  Users,
  Search,
  MapPin,
  Phone,
  Mail,
  Plus,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Filter,
  X,
} from 'lucide-react'
import { getDistrictNames, getDivisionsByDistrict } from '@/lib/sriLankaLocations'

interface Masjid {
  id: string
  name: string
  registrationNo?: string
  address?: string
  city?: string
  district?: string
  division?: string
  phone?: string
  email?: string
  isActive: boolean
  _count?: {
    families: number
    users: number
  }
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

interface Stats {
  totalMasjids: number
  totalFamilies: number
  byDistrict: { district: string | null; _count: { id: number } }[]
}

interface MasjidFormData {
  name: string
  registrationNo: string
  address: string
  city: string
  district: string
  division: string
  phone: string
  email: string
  mahallaArea: string
}

const initialFormData: MasjidFormData = {
  name: '',
  registrationNo: '',
  address: '',
  city: '',
  district: '',
  division: '',
  phone: '',
  email: '',
  mahallaArea: '',
}

export default function MasjidsPage() {
  const { data: session, status: authStatus } = useSession()
  const router = useRouter()
  const [masjids, setMasjids] = useState<Masjid[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  })
  const [stats, setStats] = useState<Stats | null>(null)
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table')
  const [selectedDistrict, setSelectedDistrict] = useState('')
  const [selectedDivision, setSelectedDivision] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  // Add Masjid Modal State
  const [showAddModal, setShowAddModal] = useState(false)
  const [formData, setFormData] = useState<MasjidFormData>(initialFormData)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const districts = getDistrictNames()
  const divisions = selectedDistrict ? getDivisionsByDistrict(selectedDistrict) : []
  const formDivisions = formData.district ? getDivisionsByDistrict(formData.district) : []

  const isGERSL =
    session?.user?.role === 'SUPER_ADMIN' ||
    session?.user?.role === 'GERSL_VIEWER'

  useEffect(() => {
    if (authStatus === 'authenticated' && !isGERSL) {
      router.push('/dashboard')
    }
  }, [authStatus, isGERSL, router])

  const fetchMasjids = async (page = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...(search && { search }),
        ...(selectedDistrict && { district: selectedDistrict }),
        ...(selectedDivision && { division: selectedDivision }),
      })

      const response = await fetch(`/api/masjids?${params}`)
      const data = await response.json()
      setMasjids(data.masjids || [])
      setPagination(data.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 })
      if (data.stats) {
        setStats(data.stats)
      }
    } catch (error) {
      console.error('Failed to fetch masjids:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isGERSL) {
      fetchMasjids(1)
    }
  }, [isGERSL, search, selectedDistrict, selectedDivision])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSearch(searchInput)
  }

  const clearFilters = () => {
    setSearch('')
    setSearchInput('')
    setSelectedDistrict('')
    setSelectedDivision('')
  }

  const hasActiveFilters = search || selectedDistrict || selectedDivision

  // Form handlers
  const handleFormChange = (field: keyof MasjidFormData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
      // Clear division when district changes
      ...(field === 'district' && { division: '' }),
    }))
    // Clear error for the field
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {}

    if (!formData.name.trim()) {
      errors.name = 'Masjid name is required'
    } else if (formData.name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters'
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Invalid email format'
    }

    if (formData.phone && !/^(\+94|0)?[0-9]{9}$/.test(formData.phone.replace(/\s/g, ''))) {
      errors.phone = 'Invalid phone number format'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/masjids', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          registrationNo: formData.registrationNo.trim() || undefined,
          address: formData.address.trim() || undefined,
          city: formData.city.trim() || undefined,
          district: formData.district || undefined,
          division: formData.division || undefined,
          phone: formData.phone.trim() || undefined,
          email: formData.email.trim() || undefined,
          mahallaArea: formData.mahallaArea.trim() || undefined,
        }),
      })

      const result = await response.json()

      if (response.ok) {
        setShowAddModal(false)
        setFormData(initialFormData)
        setFormErrors({})
        // Refresh the list
        fetchMasjids(1)
        // Optionally navigate to the new masjid
        if (result.masjid?.id) {
          router.push(`/admin/masjids/${result.masjid.id}`)
        }
      } else {
        setFormErrors({ submit: result.error || 'Failed to create masjid' })
      }
    } catch (error) {
      console.error('Failed to create masjid:', error)
      setFormErrors({ submit: 'Failed to create masjid. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  const closeModal = () => {
    setShowAddModal(false)
    setFormData(initialFormData)
    setFormErrors({})
  }

  if (authStatus === 'loading') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
      </div>
    )
  }

  if (!isGERSL) {
    return null
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Building2 className="h-6 w-6 text-emerald-600 mr-2" />
            All Masjids
          </h1>
          <p className="text-gray-500 mt-1">
            Manage {stats?.totalMasjids || 0} registered Masjids across Sri Lanka
          </p>
        </div>
        <div className="flex gap-2">
          <div className="flex border border-gray-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('table')}
              className={`p-2 ${viewMode === 'table' ? 'bg-emerald-100 text-emerald-600' : 'text-gray-500 hover:bg-gray-100'}`}
              title="Table view"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 ${viewMode === 'grid' ? 'bg-emerald-100 text-emerald-600' : 'text-gray-500 hover:bg-gray-100'}`}
              title="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
          {session?.user?.role === 'SUPER_ADMIN' && (
            <Button onClick={() => setShowAddModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Masjid
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-emerald-600">{stats?.totalMasjids || 0}</p>
            <p className="text-sm text-gray-500">Total Masjids</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-blue-600">{stats?.totalFamilies || 0}</p>
            <p className="text-sm text-gray-500">Total Families</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-purple-600">
              {stats?.byDistrict?.length || 0}
            </p>
            <p className="text-sm text-gray-500">Districts Covered</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-amber-600">
              {pagination.total}
            </p>
            <p className="text-sm text-gray-500">Matching Results</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <form onSubmit={handleSearch} className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name, city, district, or registration..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <Button type="submit">Search</Button>
            </form>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
              {hasActiveFilters && (
                <Badge variant="danger" className="ml-2">!</Badge>
              )}
            </Button>
          </div>

          {showFilters && (
            <div className="flex flex-wrap gap-4 pt-4 border-t border-gray-200">
              <div className="w-48">
                <label className="block text-sm font-medium text-gray-700 mb-1">District</label>
                <select
                  value={selectedDistrict}
                  onChange={(e) => {
                    setSelectedDistrict(e.target.value)
                    setSelectedDivision('')
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">All Districts</option>
                  {districts.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="w-48">
                <label className="block text-sm font-medium text-gray-700 mb-1">Division</label>
                <select
                  value={selectedDivision}
                  onChange={(e) => setSelectedDivision(e.target.value)}
                  disabled={!selectedDistrict}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-gray-100"
                >
                  <option value="">All Divisions</option>
                  {divisions.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              {hasActiveFilters && (
                <div className="flex items-end">
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                    <X className="h-4 w-4 mr-1" />
                    Clear Filters
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
        </div>
      ) : masjids.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            <Building2 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p>No Masjids found</p>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="mt-2">
                Clear filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : viewMode === 'table' ? (
        /* Table View */
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Masjid</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Location</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Contact</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Families</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Users</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {masjids.map((masjid) => (
                    <tr
                      key={masjid.id}
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => router.push(`/admin/masjids/${masjid.id}`)}
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center mr-3">
                            <Building2 className="h-5 w-5 text-emerald-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{masjid.name}</p>
                            {masjid.registrationNo && (
                              <p className="text-xs text-gray-500">Reg: {masjid.registrationNo}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-sm text-gray-900">{masjid.district || '-'}</p>
                        <p className="text-xs text-gray-500">{masjid.division || masjid.city || '-'}</p>
                      </td>
                      <td className="py-4 px-4">
                        {masjid.phone && (
                          <p className="text-sm text-gray-600">{masjid.phone}</p>
                        )}
                        {masjid.email && (
                          <p className="text-xs text-gray-500 truncate max-w-[150px]">{masjid.email}</p>
                        )}
                        {!masjid.phone && !masjid.email && (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className="font-medium text-emerald-600">
                          {masjid._count?.families || 0}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-gray-600">
                          {masjid._count?.users || 0}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <Badge variant={masjid.isActive ? 'success' : 'default'}>
                          {masjid.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
              <p className="text-sm text-gray-500">
                Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
                {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                {pagination.total} masjids
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page === 1}
                  onClick={() => fetchMasjids(pagination.page - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="flex items-center px-3 text-sm text-gray-600">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page === pagination.totalPages}
                  onClick={() => fetchMasjids(pagination.page + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      ) : (
        /* Grid View */
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {masjids.map((masjid) => (
              <Card
                key={masjid.id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => router.push(`/admin/masjids/${masjid.id}`)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 text-lg">
                        {masjid.name}
                      </h3>
                      {masjid.registrationNo && (
                        <p className="text-xs text-gray-500 mt-0.5">
                          Reg: {masjid.registrationNo}
                        </p>
                      )}
                    </div>
                    <Badge variant={masjid.isActive ? 'success' : 'default'}>
                      {masjid.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>

                  <div className="mt-4 space-y-2">
                    {(masjid.district || masjid.city) && (
                      <div className="flex items-center text-sm text-gray-600">
                        <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                        {[masjid.district, masjid.division || masjid.city].filter(Boolean).join(', ')}
                      </div>
                    )}
                    {masjid.phone && (
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone className="h-4 w-4 mr-2 text-gray-400" />
                        {masjid.phone}
                      </div>
                    )}
                    {masjid.email && (
                      <div className="flex items-center text-sm text-gray-600">
                        <Mail className="h-4 w-4 mr-2 text-gray-400" />
                        <span className="truncate">{masjid.email}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                    <div className="flex items-center text-sm text-gray-600">
                      <Users className="h-4 w-4 mr-1 text-emerald-500" />
                      <span className="font-medium">
                        {masjid._count?.families || 0}
                      </span>
                      <span className="ml-1">families</span>
                    </div>
                    <Button variant="ghost" size="sm">
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination for Grid */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-6">
              <Button
                variant="outline"
                disabled={pagination.page === 1}
                onClick={() => fetchMasjids(pagination.page - 1)}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              <span className="text-sm text-gray-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={pagination.page === pagination.totalPages}
                onClick={() => fetchMasjids(pagination.page + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          )}
        </>
      )}

      {/* Add Masjid Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-emerald-100 p-2 rounded-lg">
                  <Building2 className="h-6 w-6 text-emerald-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Add New Masjid</h2>
                  <p className="text-sm text-gray-500">Register a new masjid in the system</p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600 p-2"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {formErrors.submit && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {formErrors.submit}
                </div>
              )}

              {/* Basic Info */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
                  Basic Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Input
                      label="Masjid Name *"
                      value={formData.name}
                      onChange={(e) => handleFormChange('name', e.target.value)}
                      placeholder="Enter masjid name"
                      error={formErrors.name}
                    />
                  </div>
                  <Input
                    label="Registration Number"
                    value={formData.registrationNo}
                    onChange={(e) => handleFormChange('registrationNo', e.target.value)}
                    placeholder="e.g., ACMC/2024/001"
                  />
                  <Input
                    label="Mahalla Area"
                    value={formData.mahallaArea}
                    onChange={(e) => handleFormChange('mahallaArea', e.target.value)}
                    placeholder="e.g., Colombo 06"
                  />
                </div>
              </div>

              {/* Location */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
                  Location
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      District
                    </label>
                    <select
                      value={formData.district}
                      onChange={(e) => handleFormChange('district', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="">Select District</option>
                      {districts.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      DS Division
                    </label>
                    <select
                      value={formData.division}
                      onChange={(e) => handleFormChange('division', e.target.value)}
                      disabled={!formData.district}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-gray-100"
                    >
                      <option value="">Select Division</option>
                      {formDivisions.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <Input
                      label="Address"
                      value={formData.address}
                      onChange={(e) => handleFormChange('address', e.target.value)}
                      placeholder="Street address"
                    />
                  </div>
                  <Input
                    label="City"
                    value={formData.city}
                    onChange={(e) => handleFormChange('city', e.target.value)}
                    placeholder="City name"
                  />
                </div>
              </div>

              {/* Contact */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
                  Contact Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Phone"
                    value={formData.phone}
                    onChange={(e) => handleFormChange('phone', e.target.value)}
                    placeholder="e.g., 0112345678"
                    error={formErrors.phone}
                  />
                  <Input
                    label="Email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleFormChange('email', e.target.value)}
                    placeholder="masjid@example.com"
                    error={formErrors.email}
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <Button type="button" variant="outline" onClick={closeModal}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={submitting}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Masjid
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
