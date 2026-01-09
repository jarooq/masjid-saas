import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/db'
import { authOptions } from '@/lib/auth'

// GET - List all duplicate alerts (GERSL only)
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only GERSL admins can view duplicates
    if (session.user.role !== 'SUPER_ADMIN' && session.user.role !== 'GERSL_VIEWER') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'PENDING'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    const skip = (page - 1) * limit

    const where: any = {}
    if (status !== 'ALL') {
      where.status = status
    }

    const [alerts, total] = await Promise.all([
      prisma.duplicateAlert.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.duplicateAlert.count({ where }),
    ])

    // Fetch masjid names for the alerts
    const masjidIds = [
      ...new Set([
        ...alerts.map((a) => a.existingMasjidId),
        ...alerts.map((a) => a.attemptedMasjidId),
      ]),
    ]

    const masjids = await prisma.masjid.findMany({
      where: { id: { in: masjidIds } },
      select: { id: true, name: true },
    })

    const masjidMap = Object.fromEntries(masjids.map((m) => [m.id, m.name]))

    const enrichedAlerts = alerts.map((alert) => ({
      ...alert,
      existingMasjidName: masjidMap[alert.existingMasjidId] || 'Unknown',
      attemptedMasjidName: masjidMap[alert.attemptedMasjidId] || 'Unknown',
    }))

    return NextResponse.json({
      alerts: enrichedAlerts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching duplicates:', error)
    return NextResponse.json(
      { error: 'Failed to fetch duplicate alerts' },
      { status: 500 }
    )
  }
}
