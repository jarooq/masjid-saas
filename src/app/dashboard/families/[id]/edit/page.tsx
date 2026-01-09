'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Badge from '@/components/ui/Badge'
import { ArrowLeft, AlertCircle, CheckCircle, Save } from 'lucide-react'
import Link from 'next/link'

interface Family {
  id: string
  headName: string
  headNIC: string
  headPhone?: string
  headEmail?: string
  addressLine1: string
  addressLine2?: string
  city?: string
  postalCode?: string
  monthlyIncome?: number
  incomeSource?: string
  employmentStatus?: string
  housingStatus?: string
  isZakatEligible: boolean
  zakatCategory?: string
  zakatNotes?: string
  hasDisabledMembers: boolean
  hasOrphans: boolean
  hasWidows: boolean
  hasElderly: boolean
  hasChronicIllness: boolean
  isVerified: boolean
  notes?: string
}

const employmentOptions = [
  { value: '', label: 'Select status' },
  { value: 'EMPLOYED_FULL_TIME', label: 'Employed Full Time' },
  { value: 'EMPLOYED_PART_TIME', label: 'Employed Part Time' },
  { value: 'SELF_EMPLOYED', label: 'Self Employed' },
  { value: 'UNEMPLOYED', label: 'Unemployed' },
  { value: 'RETIRED', label: 'Retired' },
  { value: 'STUDENT', label: 'Student' },
  { value: 'HOMEMAKER', label: 'Homemaker' },
  { value: 'UNABLE_TO_WORK', label: 'Unable to Work' },
]

const housingOptions = [
  { value: '', label: 'Select status' },
  { value: 'OWNED', label: 'Owned' },
  { value: 'RENTED', label: 'Rented' },
  { value: 'FAMILY_OWNED', label: 'Family Owned' },
  { value: 'GOVERNMENT_HOUSING', label: 'Government Housing' },
  { value: 'TEMPORARY', label: 'Temporary' },
  { value: 'HOMELESS', label: 'Homeless' },
]

const zakatCategoryOptions = [
  { value: '', label: 'Select category' },
  { value: 'FAQIR', label: 'Faqir (Poor)' },
  { value: 'MISKIN', label: 'Miskin (Needy)' },
  { value: 'AMIL', label: 'Amil (Zakat Collector)' },
  { value: 'MUALLAF', label: 'Muallaf (New Convert)' },
  { value: 'RIQAB', label: 'Riqab (Freeing Captives)' },
  { value: 'GHARIMIN', label: 'Gharimin (In Debt)' },
  { value: 'FI_SABILILLAH', label: 'Fi Sabilillah (In Cause of Allah)' },
  { value: 'IBN_SABIL', label: 'Ibn Sabil (Stranded Traveler)' },
]

export default function EditFamilyPage() {
  const params = useParams()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [nicStatus, setNicStatus] = useState<{
    checking: boolean
    exists: boolean
    message?: string
  }>({ checking: false, exists: false })

  const [formData, setFormData] = useState<Family>({
    id: '',
    headName: '',
    headNIC: '',
    headPhone: '',
    headEmail: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    postalCode: '',
    monthlyIncome: undefined,
    incomeSource: '',
    employmentStatus: '',
    housingStatus: '',
    isZakatEligible: false,
    zakatCategory: '',
    zakatNotes: '',
    hasDisabledMembers: false,
    hasOrphans: false,
    hasWidows: false,
    hasElderly: false,
    hasChronicIllness: false,
    isVerified: false,
    notes: '',
  })

  const [originalNIC, setOriginalNIC] = useState('')

  useEffect(() => {
    const fetchFamily = async () => {
      try {
        const response = await fetch(`/api/families/${params.id}`)
        const data = await response.json()
        if (response.ok && data.family) {
          setFormData({
            ...data.family,
            monthlyIncome: data.family.monthlyIncome ? Number(data.family.monthlyIncome) : undefined,
          })
          setOriginalNIC(data.family.headNIC)
        } else {
          setError('Family not found')
        }
      } catch {
        setError('Failed to load family data')
      } finally {
        setLoading(false)
      }
    }

    if (params.id) {
      fetchFamily()
    }
  }, [params.id])

  // Check NIC availability when changed
  useEffect(() => {
    const checkNIC = async () => {
      if (!formData.headNIC || formData.headNIC.length < 10) {
        setNicStatus({ checking: false, exists: false })
        return
      }

      // If NIC hasn't changed from original, don't check
      if (formData.headNIC === originalNIC) {
        setNicStatus({ checking: false, exists: false })
        return
      }

      setNicStatus({ checking: true, exists: false })

      try {
        const response = await fetch('/api/families/check-nic', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nic: formData.headNIC, excludeFamilyId: params.id }),
        })

        const data = await response.json()
        setNicStatus({
          checking: false,
          exists: data.exists,
          message: data.message,
        })
      } catch {
        setNicStatus({ checking: false, exists: false })
      }
    }

    const timer = setTimeout(checkNIC, 500)
    return () => clearTimeout(timer)
  }, [formData.headNIC, originalNIC, params.id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (nicStatus.exists) {
      setError('This NIC is already registered with another family')
      return
    }

    setSaving(true)
    setError(null)
    setSuccess(false)

    try {
      const response = await fetch(`/api/families/${params.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headName: formData.headName,
          headNIC: formData.headNIC,
          headPhone: formData.headPhone || null,
          headEmail: formData.headEmail || null,
          addressLine1: formData.addressLine1,
          addressLine2: formData.addressLine2 || null,
          city: formData.city || null,
          postalCode: formData.postalCode || null,
          monthlyIncome: formData.monthlyIncome || null,
          incomeSource: formData.incomeSource || null,
          employmentStatus: formData.employmentStatus || null,
          housingStatus: formData.housingStatus || null,
          isZakatEligible: formData.isZakatEligible,
          zakatCategory: formData.isZakatEligible ? formData.zakatCategory || null : null,
          zakatNotes: formData.isZakatEligible ? formData.zakatNotes || null : null,
          hasDisabledMembers: formData.hasDisabledMembers,
          hasOrphans: formData.hasOrphans,
          hasWidows: formData.hasWidows,
          hasElderly: formData.hasElderly,
          hasChronicIllness: formData.hasChronicIllness,
          notes: formData.notes || null,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Failed to update family')
        return
      }

      setSuccess(true)
      setOriginalNIC(formData.headNIC)

      // Redirect after a short delay
      setTimeout(() => {
        router.push(`/dashboard/families/${params.id}`)
      }, 1500)
    } catch {
      setError('An unexpected error occurred')
    } finally {
      setSaving(false)
    }
  }

  const updateField = (field: keyof Family, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
      </div>
    )
  }

  if (error && !formData.id) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900">{error}</h2>
        <Link href="/dashboard/families">
          <Button variant="outline" className="mt-4">
            Back to Families
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href={`/dashboard/families/${params.id}`}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Family Details
            </Button>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-2">Edit Family</h1>
          <p className="text-gray-500 mt-1">Update family information</p>
        </div>
      </div>

      {/* Alerts */}
      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center">
          <CheckCircle className="h-5 w-5 text-emerald-600 mr-2" />
          <p className="text-emerald-800">Family updated successfully! Redirecting...</p>
        </div>
      )}
      {error && formData.id && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
          <p className="text-red-800">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Head of Family Information */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Head of Family Information</h3>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={formData.headName}
                onChange={(e) => updateField('headName', e.target.value)}
                required
              />
              <div>
                <Input
                  label="NIC Number"
                  value={formData.headNIC}
                  onChange={(e) => updateField('headNIC', e.target.value)}
                  helperText="Old format: 9 digits + V/X | New format: 12 digits"
                  required
                />
                {nicStatus.checking && (
                  <p className="text-sm text-gray-500 mt-1">Checking NIC...</p>
                )}
                {!nicStatus.checking && nicStatus.exists && (
                  <div className="flex items-center mt-1 text-red-600">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    <span className="text-sm">{nicStatus.message}</span>
                  </div>
                )}
                {!nicStatus.checking &&
                  !nicStatus.exists &&
                  formData.headNIC?.length >= 10 &&
                  formData.headNIC !== originalNIC && (
                    <div className="flex items-center mt-1 text-emerald-600">
                      <CheckCircle className="h-4 w-4 mr-1" />
                      <span className="text-sm">NIC is available</span>
                    </div>
                  )}
              </div>
              <Input
                label="Phone Number"
                type="tel"
                value={formData.headPhone || ''}
                onChange={(e) => updateField('headPhone', e.target.value)}
              />
              <Input
                label="Email"
                type="email"
                value={formData.headEmail || ''}
                onChange={(e) => updateField('headEmail', e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Address Information */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Address</h3>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label="Address Line 1"
              value={formData.addressLine1}
              onChange={(e) => updateField('addressLine1', e.target.value)}
              required
            />
            <Input
              label="Address Line 2"
              value={formData.addressLine2 || ''}
              onChange={(e) => updateField('addressLine2', e.target.value)}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="City"
                value={formData.city || ''}
                onChange={(e) => updateField('city', e.target.value)}
              />
              <Input
                label="Postal Code"
                value={formData.postalCode || ''}
                onChange={(e) => updateField('postalCode', e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Economic Status */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Economic Status</h3>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Monthly Income (LKR)"
                type="number"
                value={formData.monthlyIncome || ''}
                onChange={(e) =>
                  updateField('monthlyIncome', e.target.value ? Number(e.target.value) : undefined)
                }
              />
              <Input
                label="Income Source"
                value={formData.incomeSource || ''}
                onChange={(e) => updateField('incomeSource', e.target.value)}
              />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Employment Status
                </label>
                <select
                  value={formData.employmentStatus || ''}
                  onChange={(e) => updateField('employmentStatus', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {employmentOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Housing Status</label>
                <select
                  value={formData.housingStatus || ''}
                  onChange={(e) => updateField('housingStatus', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {housingOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Zakat Eligibility */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Zakat Eligibility</h3>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="isZakatEligible"
                checked={formData.isZakatEligible}
                onChange={(e) => updateField('isZakatEligible', e.target.checked)}
                className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
              />
              <label htmlFor="isZakatEligible" className="text-sm font-medium text-gray-700">
                This family is eligible for Zakat
              </label>
            </div>
            {formData.isZakatEligible && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Zakat Category
                  </label>
                  <select
                    value={formData.zakatCategory || ''}
                    onChange={(e) => updateField('zakatCategory', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {zakatCategoryOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <Input
                  label="Zakat Notes"
                  value={formData.zakatNotes || ''}
                  onChange={(e) => updateField('zakatNotes', e.target.value)}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Special Categories */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Special Categories</h3>
            <p className="text-sm text-gray-500 mt-1">
              Select if any family member falls under these categories
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={formData.hasOrphans}
                  onChange={(e) => updateField('hasOrphans', e.target.checked)}
                  className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">Has Orphans</span>
              </label>
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={formData.hasDisabledMembers}
                  onChange={(e) => updateField('hasDisabledMembers', e.target.checked)}
                  className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">Has Disabled Members</span>
              </label>
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={formData.hasWidows}
                  onChange={(e) => updateField('hasWidows', e.target.checked)}
                  className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">Has Widows</span>
              </label>
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={formData.hasElderly}
                  onChange={(e) => updateField('hasElderly', e.target.checked)}
                  className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">Has Elderly Members</span>
              </label>
              <label className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={formData.hasChronicIllness}
                  onChange={(e) => updateField('hasChronicIllness', e.target.checked)}
                  className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">Has Chronic Illness</span>
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Additional Notes */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Additional Notes</h3>
          </CardHeader>
          <CardContent>
            <textarea
              value={formData.notes || ''}
              onChange={(e) => updateField('notes', e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              placeholder="Any additional information about the family..."
            />
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <Link href={`/dashboard/families/${params.id}`}>
            <Button type="button" variant="secondary">
              Cancel
            </Button>
          </Link>
          <Button type="submit" isLoading={saving} disabled={nicStatus.exists}>
            <Save className="h-4 w-4 mr-2" />
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  )
}
