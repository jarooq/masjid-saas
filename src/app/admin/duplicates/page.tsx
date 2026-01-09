'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardContent } from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { AlertTriangle, Building2, CheckCircle, XCircle, Eye } from 'lucide-react'

interface DuplicateAlert {
  id: string
  nic: string
  existingMasjidId: string
  attemptedMasjidId: string
  existingMasjidName: string
  attemptedMasjidName: string
  existingFamilyHead: string
  attemptedFamilyHead: string
  status: string
  resolution?: string
  createdAt: string
}

export default function DuplicatesPage() {
  const { data: session, status: authStatus } = useSession()
  const router = useRouter()
  const [alerts, setAlerts] = useState<DuplicateAlert[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('PENDING')
  const [selectedAlert, setSelectedAlert] = useState<DuplicateAlert | null>(null)
  const [resolution, setResolution] = useState('')
  const [resolving, setResolving] = useState(false)

  const isGERSL =
    session?.user?.role === 'SUPER_ADMIN' ||
    session?.user?.role === 'GERSL_VIEWER'

  useEffect(() => {
    if (authStatus === 'authenticated' && !isGERSL) {
      router.push('/dashboard')
    }
  }, [authStatus, isGERSL, router])

  useEffect(() => {
    const fetchAlerts = async () => {
      setLoading(true)
      try {
        const response = await fetch(`/api/duplicates?status=${filter}`)
        const data = await response.json()
        setAlerts(data.alerts || [])
      } catch (error) {
        console.error('Failed to fetch alerts:', error)
      } finally {
        setLoading(false)
      }
    }

    if (isGERSL) {
      fetchAlerts()
    }
  }, [filter, isGERSL])

  const handleResolve = async (alertId: string, status: string) => {
    setResolving(true)
    try {
      const response = await fetch(`/api/duplicates/${alertId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, resolution }),
      })

      if (response.ok) {
        setAlerts((prev) =>
          prev.map((a) =>
            a.id === alertId ? { ...a, status, resolution } : a
          )
        )
        setSelectedAlert(null)
        setResolution('')
      }
    } catch (error) {
      console.error('Failed to resolve alert:', error)
    } finally {
      setResolving(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Badge variant="warning">Pending</Badge>
      case 'RESOLVED_MERGED':
        return <Badge variant="success">Merged</Badge>
      case 'RESOLVED_KEPT_SEPARATE':
        return <Badge variant="info">Kept Separate</Badge>
      case 'RESOLVED_REMOVED':
        return <Badge variant="danger">Removed</Badge>
      case 'FALSE_POSITIVE':
        return <Badge variant="default">False Positive</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  if (authStatus === 'loading' || loading) {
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
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <AlertTriangle className="h-6 w-6 text-amber-500 mr-2" />
          Duplicate NIC Alerts
        </h1>
        <p className="text-gray-500 mt-1">
          Review and resolve duplicate family registrations across Masjids
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {['PENDING', 'RESOLVED_MERGED', 'RESOLVED_KEPT_SEPARATE', 'FALSE_POSITIVE', 'ALL'].map(
          (status) => (
            <Button
              key={status}
              variant={filter === status ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setFilter(status)}
            >
              {status.replace(/_/g, ' ')}
            </Button>
          )
        )}
      </div>

      {/* Alerts List */}
      <Card>
        <CardContent className="p-0">
          {alerts.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <CheckCircle className="h-12 w-12 mx-auto mb-4 text-emerald-500" />
              <p>No duplicate alerts found</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="p-4 hover:bg-gray-50"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-mono text-lg font-bold text-gray-900">
                          {alert.nic}
                        </span>
                        {getStatusBadge(alert.status)}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                        {/* Existing Registration */}
                        <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-200">
                          <p className="text-xs font-medium text-emerald-600 uppercase mb-2">
                            Existing Registration
                          </p>
                          <p className="font-medium text-gray-900">
                            {alert.existingFamilyHead}
                          </p>
                          <div className="flex items-center mt-2 text-sm text-gray-600">
                            <Building2 className="h-4 w-4 mr-1" />
                            {alert.existingMasjidName}
                          </div>
                        </div>

                        {/* Attempted Registration */}
                        <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                          <p className="text-xs font-medium text-red-600 uppercase mb-2">
                            Attempted Registration
                          </p>
                          <p className="font-medium text-gray-900">
                            {alert.attemptedFamilyHead}
                          </p>
                          <div className="flex items-center mt-2 text-sm text-gray-600">
                            <Building2 className="h-4 w-4 mr-1" />
                            {alert.attemptedMasjidName}
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-gray-500 mt-3">
                        Reported: {new Date(alert.createdAt).toLocaleString()}
                      </p>
                    </div>

                    {alert.status === 'PENDING' &&
                      session?.user?.role === 'SUPER_ADMIN' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedAlert(alert)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Resolve
                        </Button>
                      )}
                  </div>

                  {alert.resolution && (
                    <div className="mt-3 p-3 bg-gray-100 rounded-lg">
                      <p className="text-sm text-gray-700">
                        <span className="font-medium">Resolution:</span>{' '}
                        {alert.resolution}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Resolution Modal */}
      {selectedAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <h3 className="text-lg font-semibold text-gray-900">
                Resolve Duplicate Alert
              </h3>
              <p className="text-sm text-gray-500">
                NIC: {selectedAlert.nic}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Resolution Notes
                </label>
                <textarea
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Enter resolution details..."
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  onClick={() =>
                    handleResolve(selectedAlert.id, 'RESOLVED_MERGED')
                  }
                  isLoading={resolving}
                >
                  Merge Records
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    handleResolve(selectedAlert.id, 'RESOLVED_KEPT_SEPARATE')
                  }
                  isLoading={resolving}
                >
                  Keep Separate
                </Button>
                <Button
                  variant="danger"
                  onClick={() =>
                    handleResolve(selectedAlert.id, 'RESOLVED_REMOVED')
                  }
                  isLoading={resolving}
                >
                  Remove Duplicate
                </Button>
                <Button
                  variant="secondary"
                  onClick={() =>
                    handleResolve(selectedAlert.id, 'FALSE_POSITIVE')
                  }
                  isLoading={resolving}
                >
                  False Positive
                </Button>
              </div>

              <div className="flex justify-end pt-4 border-t">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSelectedAlert(null)
                    setResolution('')
                  }}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
