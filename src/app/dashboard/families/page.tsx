'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Badge from '@/components/ui/Badge'
import { Plus, Search, Filter, Building2, ChevronLeft, ChevronRight, FileText, FileSpreadsheet } from 'lucide-react'
import Link from 'next/link'
import { generatePDF, generateExcel, reportColumns } from '@/lib/export'

interface Family {
  id: string
  headName: string
  headNIC: string
  addressLine1: string
  isZakatEligible: boolean
  hasOrphans: boolean
  hasDisabledMembers: boolean
  hasWidows: boolean
  masjid?: { id: string; name: string }
  _count?: { members: number }
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export default function FamiliesPage() {
  const router = useRouter()

  const [families, setFamilies] = useState<Family[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({
    zakatOnly: false,
    orphansOnly: false,
    disabledOnly: false,
  })

  const fetchFamilies = async (page = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...(search && { search }),
        ...(filters.zakatOnly && { zakatOnly: 'true' }),
        ...(filters.orphansOnly && { orphansOnly: 'true' }),
        ...(filters.disabledOnly && { disabledOnly: 'true' }),
      })

      const response = await fetch(`/api/families?${params}`)
      const data = await response.json()

      setFamilies(data.families || [])
      setPagination(data.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 })
    } catch (error) {
      console.error('Failed to fetch families:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFamilies()
  }, [filters])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    fetchFamilies(1)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Families</h1>
          <p className="text-gray-500 mt-1">
            Manage and view all registered families
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              const exportData = families.map((f) => ({
                ...f,
                memberCount: f._count?.members || 0,
              }))
              generatePDF({
                title: 'Families Report',
                subtitle: 'Masjid Family Database',
                filename: `families-${new Date().toISOString().split('T')[0]}`,
                columns: reportColumns.families,
                data: exportData,
              })
            }}
            disabled={families.length === 0}
          >
            <FileText className="h-4 w-4 mr-2" />
            PDF
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const exportData = families.map((f) => ({
                ...f,
                memberCount: f._count?.members || 0,
              }))
              generateExcel({
                title: 'Families Report',
                filename: `families-${new Date().toISOString().split('T')[0]}`,
                columns: reportColumns.families,
                data: exportData,
              })
            }}
            disabled={families.length === 0}
          >
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Excel
          </Button>
          <Link href="/dashboard/families/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Family
            </Button>
          </Link>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <form onSubmit={handleSearch} className="flex-1 flex gap-2">
              <div className="flex-1">
                <Input
                  placeholder="Search by name, NIC, or address..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Button type="submit">
                <Search className="h-4 w-4" />
              </Button>
            </form>
            <div className="flex gap-2 flex-wrap">
              <Button
                variant={filters.zakatOnly ? 'primary' : 'outline'}
                size="sm"
                onClick={() =>
                  setFilters((f) => ({ ...f, zakatOnly: !f.zakatOnly }))
                }
              >
                Zakat Eligible
              </Button>
              <Button
                variant={filters.orphansOnly ? 'primary' : 'outline'}
                size="sm"
                onClick={() =>
                  setFilters((f) => ({ ...f, orphansOnly: !f.orphansOnly }))
                }
              >
                Has Orphans
              </Button>
              <Button
                variant={filters.disabledOnly ? 'primary' : 'outline'}
                size="sm"
                onClick={() =>
                  setFilters((f) => ({ ...f, disabledOnly: !f.disabledOnly }))
                }
              >
                Has Disabled
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Families Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
            </div>
          ) : families.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p>No families found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                      Head of Family
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                      NIC
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                      Masjid
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                      Status
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">
                      Members
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {families.map((family) => (
                    <tr
                      key={family.id}
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() =>
                        router.push(`/dashboard/families/${family.id}`)
                      }
                    >
                      <td className="py-4 px-4">
                        <p className="font-medium text-gray-900">
                          {family.headName}
                        </p>
                        <p className="text-sm text-gray-500">
                          {family.addressLine1}
                        </p>
                      </td>
                      <td className="py-4 px-4 text-sm text-gray-600 font-mono">
                        {family.headNIC}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center">
                          <Building2 className="h-4 w-4 text-gray-400 mr-2" />
                          <span className="text-sm text-gray-600">
                            {family.masjid?.name || 'Unknown'}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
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
                          {family.hasWidows && (
                            <Badge variant="default">Widows</Badge>
                          )}
                          {!family.isZakatEligible &&
                            !family.hasOrphans &&
                            !family.hasDisabledMembers &&
                            !family.hasWidows && (
                              <Badge variant="success">Normal</Badge>
                            )}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-sm text-gray-600">
                        {family._count?.members || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
              {pagination.total} results
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page === 1}
                onClick={() => fetchFamilies(pagination.page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page === pagination.totalPages}
                onClick={() => fetchFamilies(pagination.page + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
