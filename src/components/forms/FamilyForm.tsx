'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { familySchema, FamilyInput } from '@/lib/validations'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Button from '@/components/ui/Button'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import { AlertCircle, CheckCircle } from 'lucide-react'

interface FamilyFormProps {
  initialData?: Partial<FamilyInput>
  onSubmit: (data: FamilyInput) => Promise<void>
  isLoading?: boolean
  familyId?: string
}

const employmentOptions = [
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
  { value: 'OWNED', label: 'Owned' },
  { value: 'RENTED', label: 'Rented' },
  { value: 'FAMILY_OWNED', label: 'Family Owned' },
  { value: 'GOVERNMENT_HOUSING', label: 'Government Housing' },
  { value: 'TEMPORARY', label: 'Temporary' },
  { value: 'HOMELESS', label: 'Homeless' },
]

const zakatCategoryOptions = [
  { value: 'FAQIR', label: 'Faqir (Poor)' },
  { value: 'MISKIN', label: 'Miskin (Needy)' },
  { value: 'AMIL', label: 'Amil (Zakat Collector)' },
  { value: 'MUALLAF', label: 'Muallaf (New Convert)' },
  { value: 'RIQAB', label: 'Riqab (Freeing Captives)' },
  { value: 'GHARIMIN', label: 'Gharimin (In Debt)' },
  { value: 'FI_SABILILLAH', label: 'Fi Sabilillah (In Cause of Allah)' },
  { value: 'IBN_SABIL', label: 'Ibn Sabil (Stranded Traveler)' },
]

export default function FamilyForm({
  initialData,
  onSubmit,
  isLoading,
  familyId,
}: FamilyFormProps) {
  const [nicStatus, setNicStatus] = useState<{
    checking: boolean
    exists: boolean
    message?: string
  }>({ checking: false, exists: false })

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FamilyInput>({
    resolver: zodResolver(familySchema),
    defaultValues: {
      isZakatEligible: false,
      hasDisabledMembers: false,
      hasOrphans: false,
      hasWidows: false,
      hasElderly: false,
      hasChronicIllness: false,
      ...initialData,
    },
  })

  const watchNIC = watch('headNIC')
  const watchZakatEligible = watch('isZakatEligible')

  // Check NIC availability with debounce
  useEffect(() => {
    const checkNIC = async () => {
      if (!watchNIC || watchNIC.length < 10) {
        setNicStatus({ checking: false, exists: false })
        return
      }

      setNicStatus({ checking: true, exists: false })

      try {
        const response = await fetch('/api/families/check-nic', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nic: watchNIC, excludeFamilyId: familyId }),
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
  }, [watchNIC, familyId])

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Head of Family Information */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold text-gray-900">
            Head of Family Information
          </h3>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              {...register('headName')}
              error={errors.headName?.message}
              required
            />
            <div>
              <Input
                label="NIC Number"
                {...register('headNIC')}
                error={errors.headNIC?.message}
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
              {!nicStatus.checking && !nicStatus.exists && watchNIC?.length >= 10 && (
                <div className="flex items-center mt-1 text-emerald-600">
                  <CheckCircle className="h-4 w-4 mr-1" />
                  <span className="text-sm">NIC is available</span>
                </div>
              )}
            </div>
            <Input
              label="Phone Number"
              type="tel"
              {...register('headPhone')}
              error={errors.headPhone?.message}
            />
            <Input
              label="Email"
              type="email"
              {...register('headEmail')}
              error={errors.headEmail?.message}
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
            {...register('addressLine1')}
            error={errors.addressLine1?.message}
            required
          />
          <Input
            label="Address Line 2"
            {...register('addressLine2')}
            error={errors.addressLine2?.message}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="City"
              {...register('city')}
              error={errors.city?.message}
            />
            <Input
              label="Postal Code"
              {...register('postalCode')}
              error={errors.postalCode?.message}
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
              {...register('monthlyIncome', { valueAsNumber: true })}
              error={errors.monthlyIncome?.message}
            />
            <Input
              label="Income Source"
              {...register('incomeSource')}
              error={errors.incomeSource?.message}
            />
            <Select
              label="Employment Status"
              options={employmentOptions}
              placeholder="Select status"
              {...register('employmentStatus')}
              error={errors.employmentStatus?.message}
            />
            <Select
              label="Housing Status"
              options={housingOptions}
              placeholder="Select status"
              {...register('housingStatus')}
              error={errors.housingStatus?.message}
            />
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
              {...register('isZakatEligible')}
              className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
            />
            <label htmlFor="isZakatEligible" className="text-sm font-medium text-gray-700">
              This family is eligible for Zakat
            </label>
          </div>
          {watchZakatEligible && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <Select
                label="Zakat Category"
                options={zakatCategoryOptions}
                placeholder="Select category"
                {...register('zakatCategory')}
                error={errors.zakatCategory?.message}
              />
              <Input
                label="Notes"
                {...register('zakatNotes')}
                error={errors.zakatNotes?.message}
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
            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="hasOrphans"
                {...register('hasOrphans')}
                className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
              />
              <label htmlFor="hasOrphans" className="text-sm font-medium text-gray-700">
                Has Orphans
              </label>
            </div>
            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="hasDisabledMembers"
                {...register('hasDisabledMembers')}
                className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
              />
              <label htmlFor="hasDisabledMembers" className="text-sm font-medium text-gray-700">
                Has Disabled Members
              </label>
            </div>
            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="hasWidows"
                {...register('hasWidows')}
                className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
              />
              <label htmlFor="hasWidows" className="text-sm font-medium text-gray-700">
                Has Widows
              </label>
            </div>
            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="hasElderly"
                {...register('hasElderly')}
                className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
              />
              <label htmlFor="hasElderly" className="text-sm font-medium text-gray-700">
                Has Elderly Members
              </label>
            </div>
            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="hasChronicIllness"
                {...register('hasChronicIllness')}
                className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 rounded"
              />
              <label htmlFor="hasChronicIllness" className="text-sm font-medium text-gray-700">
                Has Chronic Illness
              </label>
            </div>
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
            {...register('notes')}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            placeholder="Any additional information about the family..."
          />
        </CardContent>
      </Card>

      {/* Submit Button */}
      <div className="flex justify-end space-x-4">
        <Button type="button" variant="secondary">
          Cancel
        </Button>
        <Button
          type="submit"
          isLoading={isLoading}
          disabled={nicStatus.exists}
        >
          {initialData ? 'Update Family' : 'Register Family'}
        </Button>
      </div>
    </form>
  )
}
