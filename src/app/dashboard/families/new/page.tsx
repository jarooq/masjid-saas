'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import FamilyForm from '@/components/forms/FamilyForm'
import { FamilyInput } from '@/lib/validations'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import Button from '@/components/ui/Button'

export default function NewFamilyPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (data: FamilyInput) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/families', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!response.ok) {
        if (result.error === 'DUPLICATE_NIC') {
          setError(result.message)
        } else {
          setError(result.error || 'Failed to register family')
        }
        return
      }

      router.push(`/dashboard/families/${result.family.id}`)
    } catch (err) {
      setError('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <Link href="/dashboard/families">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Families
          </Button>
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-4">
          Register New Family
        </h1>
        <p className="text-gray-500 mt-1">
          Add a new family to your Mahalla database
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Form */}
      <FamilyForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  )
}
