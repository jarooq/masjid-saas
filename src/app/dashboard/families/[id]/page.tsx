'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import {
  ArrowLeft,
  Edit,
  Trash2,
  Plus,
  User,
  Phone,
  Mail,
  MapPin,
  Banknote,
  Heart,
  Users,
  Building2,
  Calendar,
  GraduationCap,
  Briefcase,
  AlertCircle,
} from 'lucide-react'
import Link from 'next/link'
import { formatCurrency, formatDate } from '@/lib/utils'

interface FamilyMember {
  id: string
  fullName: string
  nic?: string
  age?: number
  gender: string
  relationship: string
  isOrphan: boolean
  isDisabled: boolean
  disabilityType?: string
  isWidow: boolean
  educationLevel?: string
  currentlyStudying: boolean
  schoolName?: string
  isEmployed: boolean
  occupation?: string
  hasChronicIllness: boolean
  healthConditions?: string
}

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
  verifiedAt?: string
  notes?: string
  createdAt: string
  updatedAt: string
  masjid: { id: string; name: string }
  members: FamilyMember[]
  supportRecords: any[]
}

export default function FamilyDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const [family, setFamily] = useState<Family | null>(null)
  const [loading, setLoading] = useState(true)
  const [showAddMember, setShowAddMember] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const fetchFamily = async () => {
      try {
        const response = await fetch(`/api/families/${params.id}`)
        const data = await response.json()
        if (response.ok) {
          setFamily(data.family)
        }
      } catch (error) {
        console.error('Failed to fetch family:', error)
      } finally {
        setLoading(false)
      }
    }

    if (params.id) {
      fetchFamily()
    }
  }, [params.id])

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this family? This action cannot be undone.')) {
      return
    }

    setDeleting(true)
    try {
      const response = await fetch(`/api/families/${params.id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        router.push('/dashboard/families')
      }
    } catch (error) {
      console.error('Failed to delete family:', error)
    } finally {
      setDeleting(false)
    }
  }

  const getRelationshipLabel = (rel: string) => {
    const labels: Record<string, string> = {
      HEAD: 'Head of Family',
      SPOUSE: 'Spouse',
      SON: 'Son',
      DAUGHTER: 'Daughter',
      FATHER: 'Father',
      MOTHER: 'Mother',
      BROTHER: 'Brother',
      SISTER: 'Sister',
      GRANDFATHER: 'Grandfather',
      GRANDMOTHER: 'Grandmother',
      GRANDSON: 'Grandson',
      GRANDDAUGHTER: 'Granddaughter',
      OTHER: 'Other',
    }
    return labels[rel] || rel
  }

  const getZakatCategoryLabel = (cat: string) => {
    const labels: Record<string, string> = {
      FAQIR: 'Faqir (Poor)',
      MISKIN: 'Miskin (Needy)',
      GHARIMIN: 'Gharimin (In Debt)',
      FI_SABILILLAH: 'Fi Sabilillah',
      IBN_SABIL: 'Ibn Sabil (Traveler)',
    }
    return labels[cat] || cat
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
      </div>
    )
  }

  if (!family) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900">Family not found</h2>
        <Link href="/dashboard/families">
          <Button variant="outline" className="mt-4">
            Back to Families
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href="/dashboard/families">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Families
            </Button>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-2">
            {family.headName}
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm text-gray-500 font-mono">{family.headNIC}</span>
            <span className="text-gray-300">|</span>
            <div className="flex items-center text-sm text-gray-500">
              <Building2 className="h-4 w-4 mr-1" />
              {family.masjid.name}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/dashboard/families/${family.id}/edit`}>
            <Button variant="outline">
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          </Link>
          <Button variant="danger" onClick={handleDelete} isLoading={deleting}>
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
        </div>
      </div>

      {/* Status Badges */}
      <div className="flex flex-wrap gap-2">
        {family.isZakatEligible && (
          <Badge variant="danger">Zakat Eligible - {getZakatCategoryLabel(family.zakatCategory || '')}</Badge>
        )}
        {family.hasOrphans && <Badge variant="warning">Has Orphans</Badge>}
        {family.hasDisabledMembers && <Badge variant="info">Has Disabled Members</Badge>}
        {family.hasWidows && <Badge variant="default">Has Widows</Badge>}
        {family.hasElderly && <Badge variant="default">Has Elderly</Badge>}
        {family.hasChronicIllness && <Badge variant="warning">Chronic Illness</Badge>}
        {family.isVerified && <Badge variant="success">Verified</Badge>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact & Address */}
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900">Contact Information</h3>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {family.headPhone && (
                  <div className="flex items-center">
                    <Phone className="h-5 w-5 text-gray-400 mr-3" />
                    <div>
                      <p className="text-sm text-gray-500">Phone</p>
                      <p className="font-medium">{family.headPhone}</p>
                    </div>
                  </div>
                )}
                {family.headEmail && (
                  <div className="flex items-center">
                    <Mail className="h-5 w-5 text-gray-400 mr-3" />
                    <div>
                      <p className="text-sm text-gray-500">Email</p>
                      <p className="font-medium">{family.headEmail}</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-start">
                <MapPin className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-500">Address</p>
                  <p className="font-medium">
                    {family.addressLine1}
                    {family.addressLine2 && <>, {family.addressLine2}</>}
                  </p>
                  {(family.city || family.postalCode) && (
                    <p className="text-gray-600">
                      {[family.city, family.postalCode].filter(Boolean).join(', ')}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Economic Status */}
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900">Economic Status</h3>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {family.monthlyIncome !== null && family.monthlyIncome !== undefined && (
                  <div className="flex items-center">
                    <Banknote className="h-5 w-5 text-gray-400 mr-3" />
                    <div>
                      <p className="text-sm text-gray-500">Monthly Income</p>
                      <p className="font-medium">{formatCurrency(Number(family.monthlyIncome))}</p>
                    </div>
                  </div>
                )}
                {family.incomeSource && (
                  <div className="flex items-center">
                    <Briefcase className="h-5 w-5 text-gray-400 mr-3" />
                    <div>
                      <p className="text-sm text-gray-500">Income Source</p>
                      <p className="font-medium">{family.incomeSource}</p>
                    </div>
                  </div>
                )}
                {family.employmentStatus && (
                  <div>
                    <p className="text-sm text-gray-500">Employment Status</p>
                    <p className="font-medium">{family.employmentStatus.replace(/_/g, ' ')}</p>
                  </div>
                )}
                {family.housingStatus && (
                  <div>
                    <p className="text-sm text-gray-500">Housing Status</p>
                    <p className="font-medium">{family.housingStatus.replace(/_/g, ' ')}</p>
                  </div>
                )}
              </div>
              {family.zakatNotes && (
                <div className="mt-4 p-3 bg-red-50 rounded-lg">
                  <p className="text-sm text-red-800">
                    <strong>Zakat Notes:</strong> {family.zakatNotes}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Family Members */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Family Members</h3>
                <p className="text-sm text-gray-500">{family.members.length} members</p>
              </div>
              <Button size="sm" onClick={() => setShowAddMember(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Add Member
              </Button>
            </CardHeader>
            <CardContent>
              {family.members.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p>No family members added yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {family.members.map((member) => (
                    <div
                      key={member.id}
                      className="flex items-start justify-between p-4 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                          <User className="h-5 w-5 text-emerald-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{member.fullName}</p>
                          <p className="text-sm text-gray-500">
                            {getRelationshipLabel(member.relationship)}
                            {member.age && ` - ${member.age} years old`}
                          </p>
                          {member.nic && (
                            <p className="text-xs text-gray-400 font-mono mt-1">{member.nic}</p>
                          )}
                          <div className="flex flex-wrap gap-1 mt-2">
                            {member.isOrphan && <Badge variant="warning">Orphan</Badge>}
                            {member.isDisabled && (
                              <Badge variant="info">
                                Disabled{member.disabilityType && `: ${member.disabilityType}`}
                              </Badge>
                            )}
                            {member.isWidow && <Badge variant="default">Widow</Badge>}
                            {member.currentlyStudying && (
                              <Badge variant="success">
                                <GraduationCap className="h-3 w-3 mr-1" />
                                {member.schoolName || 'Studying'}
                              </Badge>
                            )}
                            {member.isEmployed && (
                              <Badge variant="default">
                                <Briefcase className="h-3 w-3 mr-1" />
                                {member.occupation || 'Employed'}
                              </Badge>
                            )}
                            {member.hasChronicIllness && (
                              <Badge variant="danger">Chronic Illness</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900">Summary</h3>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Total Members</span>
                <span className="font-semibold">{family.members.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Orphans</span>
                <span className="font-semibold">
                  {family.members.filter((m) => m.isOrphan).length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Disabled</span>
                <span className="font-semibold">
                  {family.members.filter((m) => m.isDisabled).length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Students</span>
                <span className="font-semibold">
                  {family.members.filter((m) => m.currentlyStudying).length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Employed</span>
                <span className="font-semibold">
                  {family.members.filter((m) => m.isEmployed).length}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Timeline */}
          <Card>
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900">History</h3>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center">
                <Calendar className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-500">Registered</p>
                  <p className="font-medium">{formatDate(family.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-center">
                <Calendar className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-500">Last Updated</p>
                  <p className="font-medium">{formatDate(family.updatedAt)}</p>
                </div>
              </div>
              {family.isVerified && family.verifiedAt && (
                <div className="flex items-center">
                  <Calendar className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm text-gray-500">Verified</p>
                    <p className="font-medium">{formatDate(family.verifiedAt)}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          {family.notes && (
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold text-gray-900">Notes</h3>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 whitespace-pre-wrap">{family.notes}</p>
              </CardContent>
            </Card>
          )}

          {/* Support Records */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Support History</h3>
              <Button size="sm" variant="outline">
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            </CardHeader>
            <CardContent>
              {family.supportRecords.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  No support records yet
                </p>
              ) : (
                <div className="space-y-3">
                  {family.supportRecords.map((record: any) => (
                    <div key={record.id} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-sm">{record.supportType}</p>
                          <p className="text-xs text-gray-500">
                            {formatDate(record.supportDate)}
                          </p>
                        </div>
                        {record.amount && (
                          <span className="text-emerald-600 font-medium">
                            {formatCurrency(Number(record.amount))}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Member Modal */}
      {showAddMember && (
        <AddMemberModal
          familyId={family.id}
          onClose={() => setShowAddMember(false)}
          onSuccess={() => {
            setShowAddMember(false)
            // Refresh family data
            window.location.reload()
          }}
        />
      )}
    </div>
  )
}

// Add Member Modal Component
function AddMemberModal({
  familyId,
  onClose,
  onSuccess,
}: {
  familyId: string
  onClose: () => void
  onSuccess: () => void
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    fullName: '',
    nic: '',
    age: '',
    gender: 'MALE',
    relationship: 'SON',
    isOrphan: false,
    isDisabled: false,
    disabilityType: '',
    isWidow: false,
    currentlyStudying: false,
    schoolName: '',
    isEmployed: false,
    occupation: '',
    hasChronicIllness: false,
    healthConditions: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          familyId,
          age: formData.age ? parseInt(formData.age) : null,
          nic: formData.nic || null,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.message || data.error || 'Failed to add member')
        return
      }

      onSuccess()
    } catch {
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <h3 className="text-lg font-semibold text-gray-900">Add Family Member</h3>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  NIC (if adult)
                </label>
                <input
                  type="text"
                  value={formData.nic}
                  onChange={(e) => setFormData({ ...formData, nic: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Age</label>
                <input
                  type="number"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gender *</label>
                <select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Relationship *
                </label>
                <select
                  value={formData.relationship}
                  onChange={(e) => setFormData({ ...formData, relationship: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                >
                  <option value="SPOUSE">Spouse</option>
                  <option value="SON">Son</option>
                  <option value="DAUGHTER">Daughter</option>
                  <option value="FATHER">Father</option>
                  <option value="MOTHER">Mother</option>
                  <option value="BROTHER">Brother</option>
                  <option value="SISTER">Sister</option>
                  <option value="GRANDFATHER">Grandfather</option>
                  <option value="GRANDMOTHER">Grandmother</option>
                  <option value="GRANDSON">Grandson</option>
                  <option value="GRANDDAUGHTER">Granddaughter</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            {/* Special Status */}
            <div className="border-t pt-4">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Special Status</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.isOrphan}
                    onChange={(e) => setFormData({ ...formData, isOrphan: e.target.checked })}
                    className="h-4 w-4 text-emerald-600 rounded"
                  />
                  <span className="text-sm">Orphan</span>
                </label>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.isDisabled}
                    onChange={(e) => setFormData({ ...formData, isDisabled: e.target.checked })}
                    className="h-4 w-4 text-emerald-600 rounded"
                  />
                  <span className="text-sm">Disabled</span>
                </label>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.isWidow}
                    onChange={(e) => setFormData({ ...formData, isWidow: e.target.checked })}
                    className="h-4 w-4 text-emerald-600 rounded"
                  />
                  <span className="text-sm">Widow</span>
                </label>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.currentlyStudying}
                    onChange={(e) =>
                      setFormData({ ...formData, currentlyStudying: e.target.checked })
                    }
                    className="h-4 w-4 text-emerald-600 rounded"
                  />
                  <span className="text-sm">Studying</span>
                </label>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.isEmployed}
                    onChange={(e) => setFormData({ ...formData, isEmployed: e.target.checked })}
                    className="h-4 w-4 text-emerald-600 rounded"
                  />
                  <span className="text-sm">Employed</span>
                </label>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.hasChronicIllness}
                    onChange={(e) =>
                      setFormData({ ...formData, hasChronicIllness: e.target.checked })
                    }
                    className="h-4 w-4 text-emerald-600 rounded"
                  />
                  <span className="text-sm">Chronic Illness</span>
                </label>
              </div>
            </div>

            {/* Conditional Fields */}
            {formData.isDisabled && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Disability Type
                </label>
                <input
                  type="text"
                  value={formData.disabilityType}
                  onChange={(e) => setFormData({ ...formData, disabilityType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            )}

            {formData.currentlyStudying && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">School Name</label>
                <input
                  type="text"
                  value={formData.schoolName}
                  onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            )}

            {formData.isEmployed && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Occupation</label>
                <input
                  type="text"
                  value={formData.occupation}
                  onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            )}

            {formData.hasChronicIllness && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Health Conditions
                </label>
                <textarea
                  value={formData.healthConditions}
                  onChange={(e) => setFormData({ ...formData, healthConditions: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" isLoading={loading}>
                Add Member
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
