'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { Heart, Users, Building2, ChevronRight, Filter, FileText, FileSpreadsheet } from 'lucide-react'
import { generatePDF, generateExcel, reportColumns } from '@/lib/export'

interface Family {
  id: string
  headName: string
  headNIC: string
  addressLine1: string
  zakatCategory?: string
  zakatNotes?: string
  monthlyIncome?: number
  masjid?: { id: string; name: string }
  _count?: { members: number }
}

const zakatCategories = [
  { value: 'FAQIR', label: 'Faqir (Poor)', description: 'Has nothing' },
  { value: 'MISKIN', label: 'Miskin (Needy)', description: 'Has some but not enough' },
  { value: 'GHARIMIN', label: 'Gharimin', description: 'In debt' },
  { value: 'FI_SABILILLAH', label: 'Fi Sabilillah', description: 'In cause of Allah' },
  { value: 'IBN_SABIL', label: 'Ibn Sabil', description: 'Stranded traveler' },
]

export default function ZakatPage() {
  const router = useRouter()
  const [families, setFamilies] = useState<Family[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [stats, setStats] = useState({
    total: 0,
    byCategory: {} as Record<string, number>,
  })

  useEffect(() => {
    const fetchFamilies = async () => {
      setLoading(true)
      try {
        const response = await fetch('/api/families?zakatOnly=true&limit=100')
        const data = await response.json()
        const zakatFamilies = data.families || []
        setFamilies(zakatFamilies)

        // Calculate stats
        const byCategory: Record<string, number> = {}
        zakatFamilies.forEach((f: Family) => {
          if (f.zakatCategory) {
            byCategory[f.zakatCategory] = (byCategory[f.zakatCategory] || 0) + 1
          }
        })
        setStats({
          total: zakatFamilies.length,
          byCategory,
        })
      } catch (error) {
        console.error('Failed to fetch families:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchFamilies()
  }, [])

  const filteredFamilies = selectedCategory
    ? families.filter((f) => f.zakatCategory === selectedCategory)
    : families

  const getCategoryLabel = (cat: string) => {
    return zakatCategories.find((c) => c.value === cat)?.label || cat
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
            <Heart className="h-6 w-6 text-red-500 mr-2" />
            Zakat Eligible Families
          </h1>
          <p className="text-gray-500 mt-1">
            Families eligible for Zakat based on Islamic guidelines
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              const exportData = filteredFamilies.map((f) => ({
                ...f,
                memberCount: f._count?.members || 0,
              }))
              generatePDF({
                title: 'Zakat Eligible Families',
                subtitle: selectedCategory ? getCategoryLabel(selectedCategory) : 'All Categories',
                filename: `zakat-families-${new Date().toISOString().split('T')[0]}`,
                columns: reportColumns.zakatFamilies,
                data: exportData,
              })
            }}
            disabled={filteredFamilies.length === 0}
          >
            <FileText className="h-4 w-4 mr-2" />
            PDF
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const exportData = filteredFamilies.map((f) => ({
                ...f,
                memberCount: f._count?.members || 0,
              }))
              generateExcel({
                title: 'Zakat Eligible Families',
                filename: `zakat-families-${new Date().toISOString().split('T')[0]}`,
                columns: reportColumns.zakatFamilies,
                data: exportData,
              })
            }}
            disabled={filteredFamilies.length === 0}
          >
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Excel
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card
          className={`cursor-pointer transition-all ${
            !selectedCategory ? 'ring-2 ring-emerald-500' : ''
          }`}
          onClick={() => setSelectedCategory(null)}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Eligible</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <div className="p-3 bg-red-100 rounded-xl">
                <Heart className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        {zakatCategories.slice(0, 3).map((cat) => (
          <Card
            key={cat.value}
            className={`cursor-pointer transition-all hover:shadow-md ${
              selectedCategory === cat.value ? 'ring-2 ring-emerald-500' : ''
            }`}
            onClick={() =>
              setSelectedCategory(selectedCategory === cat.value ? null : cat.value)
            }
          >
            <CardContent className="p-4">
              <div>
                <p className="text-sm text-gray-500">{cat.label}</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.byCategory[cat.value] || 0}
                </p>
                <p className="text-xs text-gray-400 mt-1">{cat.description}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={!selectedCategory ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setSelectedCategory(null)}
        >
          All Categories
        </Button>
        {zakatCategories.map((cat) => (
          <Button
            key={cat.value}
            variant={selectedCategory === cat.value ? 'primary' : 'outline'}
            size="sm"
            onClick={() =>
              setSelectedCategory(selectedCategory === cat.value ? null : cat.value)
            }
          >
            {cat.label} ({stats.byCategory[cat.value] || 0})
          </Button>
        ))}
      </div>

      {/* Families List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              {selectedCategory ? getCategoryLabel(selectedCategory) : 'All Zakat Eligible'} Families
            </h2>
            <Badge variant="danger">{filteredFamilies.length} families</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredFamilies.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Heart className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No Zakat eligible families found</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredFamilies.map((family) => (
                <div
                  key={family.id}
                  className="p-4 hover:bg-gray-50 cursor-pointer flex items-center justify-between"
                  onClick={() => router.push(`/dashboard/families/${family.id}`)}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <p className="font-medium text-gray-900">{family.headName}</p>
                      {family.zakatCategory && (
                        <Badge variant="danger">{getCategoryLabel(family.zakatCategory)}</Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">{family.addressLine1}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                      <span className="font-mono">{family.headNIC}</span>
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
                    {family.zakatNotes && (
                      <p className="text-sm text-red-600 mt-2 bg-red-50 p-2 rounded">
                        {family.zakatNotes}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="h-5 w-5 text-gray-400" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
