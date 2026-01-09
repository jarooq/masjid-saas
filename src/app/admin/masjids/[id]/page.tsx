'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Badge from '@/components/ui/Badge'
import {
  Building2,
  Users,
  ArrowLeft,
  Plus,
  User,
  Mail,
  Phone,
  X,
  Check,
  Copy,
} from 'lucide-react'
import Link from 'next/link'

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

interface MasjidUser {
  id: string
  name: string
  username?: string
  email?: string
  phone?: string
  role: string
  createdAt: string
}

export default function MasjidDetailPage() {
  const { data: session, status: authStatus } = useSession()
  const router = useRouter()
  const params = useParams()
  const masjidId = params.id as string

  const [masjid, setMasjid] = useState<Masjid | null>(null)
  const [users, setUsers] = useState<MasjidUser[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddUser, setShowAddUser] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [copiedCredentials, setCopiedCredentials] = useState<string | null>(null)

  // New user form state
  const [newUser, setNewUser] = useState({
    name: '',
    username: '',
    password: '',
    email: '',
    phone: '',
    role: 'MASJID_ADMIN',
  })

  const isGERSL =
    session?.user?.role === 'SUPER_ADMIN' ||
    session?.user?.role === 'GERSL_VIEWER'

  const isSuperAdmin = session?.user?.role === 'SUPER_ADMIN'

  useEffect(() => {
    if (authStatus === 'authenticated' && !isGERSL) {
      router.push('/dashboard')
    }
  }, [authStatus, isGERSL, router])

  const fetchMasjidData = async () => {
    setLoading(true)
    try {
      // Fetch masjid details
      const masjidRes = await fetch(`/api/masjids/${masjidId}`)
      if (masjidRes.ok) {
        const data = await masjidRes.json()
        setMasjid(data.masjid)
      }

      // Fetch masjid users
      const usersRes = await fetch(`/api/admin/users?masjidId=${masjidId}`)
      if (usersRes.ok) {
        const data = await usersRes.json()
        setUsers(data.users || [])
      }
    } catch (error) {
      console.error('Failed to fetch masjid data:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isGERSL && masjidId) {
      fetchMasjidData()
    }
  }, [isGERSL, masjidId])

  const generateUsername = () => {
    if (masjid?.name) {
      const base = masjid.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10)
      const random = Math.floor(Math.random() * 1000)
      setNewUser((prev) => ({ ...prev, username: `${base}_${random}` }))
    }
  }

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
    let password = ''
    for (let i = 0; i < 10; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setNewUser((prev) => ({ ...prev, password }))
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newUser,
          masjidId,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Failed to create user')
        return
      }

      setSuccess(`User created! Username: ${newUser.username}, Password: ${newUser.password}`)
      setCopiedCredentials(`Username: ${newUser.username}\nPassword: ${newUser.password}`)
      setNewUser({
        name: '',
        username: '',
        password: '',
        email: '',
        phone: '',
        role: 'MASJID_ADMIN',
      })
      fetchMasjidData()
    } catch {
      setError('An unexpected error occurred')
    } finally {
      setSubmitting(false)
    }
  }

  const copyCredentials = () => {
    if (copiedCredentials) {
      navigator.clipboard.writeText(copiedCredentials)
    }
  }

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'MASJID_ADMIN':
        return <Badge variant="success">Admin</Badge>
      case 'MASJID_EDITOR':
        return <Badge variant="info">Editor</Badge>
      case 'MASJID_VIEWER':
        return <Badge variant="default">Viewer</Badge>
      default:
        return <Badge>{role}</Badge>
    }
  }

  if (authStatus === 'loading' || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
      </div>
    )
  }

  if (!isGERSL || !masjid) {
    return null
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/masjids">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center">
              <Building2 className="h-6 w-6 text-emerald-600 mr-2" />
              {masjid.name}
            </h1>
            <p className="text-gray-500 mt-1">
              {masjid.district && `${masjid.district}`}
              {masjid.division && `, ${masjid.division}`}
            </p>
          </div>
        </div>
        <Badge variant={masjid.isActive ? 'success' : 'default'} className="text-sm">
          {masjid.isActive ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-emerald-600">{masjid._count?.families || 0}</p>
            <p className="text-sm text-gray-500">Families</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-blue-600">{masjid._count?.users || 0}</p>
            <p className="text-sm text-gray-500">Users</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-purple-600">{masjid.registrationNo || '-'}</p>
            <p className="text-sm text-gray-500">Registration No</p>
          </CardContent>
        </Card>
      </div>

      {/* Masjid Details */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">Masjid Information</h2>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {masjid.address && (
              <div>
                <p className="text-sm text-gray-500">Address</p>
                <p className="font-medium">{masjid.address}</p>
              </div>
            )}
            {masjid.city && (
              <div>
                <p className="text-sm text-gray-500">City</p>
                <p className="font-medium">{masjid.city}</p>
              </div>
            )}
            {masjid.phone && (
              <div>
                <p className="text-sm text-gray-500">Phone</p>
                <p className="font-medium">{masjid.phone}</p>
              </div>
            )}
            {masjid.email && (
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p className="font-medium">{masjid.email}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Users Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="text-lg font-semibold flex items-center">
            <Users className="h-5 w-5 text-emerald-600 mr-2" />
            Masjid Users
          </h2>
          {isSuperAdmin && (
            <Button onClick={() => setShowAddUser(!showAddUser)}>
              {showAddUser ? (
                <>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Add User
                </>
              )}
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {/* Add User Form */}
          {showAddUser && isSuperAdmin && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <h3 className="font-medium text-gray-900 mb-4">Create New User</h3>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              {success && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-green-800 font-medium">{success}</p>
                      <p className="text-xs text-green-600 mt-1">Save these credentials - the password cannot be recovered!</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={copyCredentials}>
                      <Copy className="h-4 w-4 mr-1" />
                      Copy
                    </Button>
                  </div>
                </div>
              )}

              <form onSubmit={handleCreateUser} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    value={newUser.name}
                    onChange={(e) => setNewUser((prev) => ({ ...prev, name: e.target.value }))}
                    required
                  />
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-sm font-medium text-gray-700">Username</label>
                      <button
                        type="button"
                        onClick={generateUsername}
                        className="text-xs text-emerald-600 hover:text-emerald-700"
                      >
                        Generate
                      </button>
                    </div>
                    <input
                      type="text"
                      value={newUser.username}
                      onChange={(e) => setNewUser((prev) => ({ ...prev, username: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="username"
                      required
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-sm font-medium text-gray-700">Password</label>
                      <button
                        type="button"
                        onClick={generatePassword}
                        className="text-xs text-emerald-600 hover:text-emerald-700"
                      >
                        Generate
                      </button>
                    </div>
                    <input
                      type="text"
                      value={newUser.password}
                      onChange={(e) => setNewUser((prev) => ({ ...prev, password: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="Min 8 characters"
                      required
                      minLength={8}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                    <select
                      value={newUser.role}
                      onChange={(e) => setNewUser((prev) => ({ ...prev, role: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="MASJID_ADMIN">Admin (Full Access)</option>
                      <option value="MASJID_EDITOR">Editor (Can Edit)</option>
                      <option value="MASJID_VIEWER">Viewer (Read Only)</option>
                    </select>
                  </div>
                  <Input
                    label="Email (Optional)"
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser((prev) => ({ ...prev, email: e.target.value }))}
                  />
                  <Input
                    label="Phone (Optional)"
                    type="tel"
                    value={newUser.phone}
                    onChange={(e) => setNewUser((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" isLoading={submitting}>
                    <Check className="h-4 w-4 mr-2" />
                    Create User
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* Users Table */}
          {users.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <User className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No users found for this masjid</p>
              {isSuperAdmin && (
                <Button variant="outline" size="sm" onClick={() => setShowAddUser(true)} className="mt-4">
                  <Plus className="h-4 w-4 mr-2" />
                  Add First User
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">User</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Username</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Contact</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Role</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="py-4 px-4">
                        <p className="font-medium text-gray-900">{user.name}</p>
                      </td>
                      <td className="py-4 px-4">
                        <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                          {user.username || '-'}
                        </code>
                      </td>
                      <td className="py-4 px-4">
                        {user.email && (
                          <div className="flex items-center text-sm text-gray-600">
                            <Mail className="h-3 w-3 mr-1" />
                            {user.email}
                          </div>
                        )}
                        {user.phone && (
                          <div className="flex items-center text-sm text-gray-600">
                            <Phone className="h-3 w-3 mr-1" />
                            {user.phone}
                          </div>
                        )}
                        {!user.email && !user.phone && (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="py-4 px-4">{getRoleBadge(user.role)}</td>
                      <td className="py-4 px-4 text-sm text-gray-500">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
