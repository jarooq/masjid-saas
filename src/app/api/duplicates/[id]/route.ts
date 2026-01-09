import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/db'
import { authOptions } from '@/lib/auth'

// PUT - Resolve duplicate alert (GERSL only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only SUPER_ADMIN can resolve duplicates
    if (session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const body = await request.json()
    const { status, resolution } = body

    if (!['RESOLVED_MERGED', 'RESOLVED_KEPT_SEPARATE', 'RESOLVED_REMOVED', 'FALSE_POSITIVE'].includes(status)) {
      return NextResponse.json(
        { error: 'Invalid resolution status' },
        { status: 400 }
      )
    }

    const alert = await prisma.duplicateAlert.update({
      where: { id },
      data: {
        status,
        resolution,
        resolvedBy: session.user.id,
        resolvedAt: new Date(),
      },
    })

    return NextResponse.json({
      message: 'Duplicate alert resolved',
      alert,
    })
  } catch (error) {
    console.error('Error resolving duplicate:', error)
    return NextResponse.json(
      { error: 'Failed to resolve duplicate alert' },
      { status: 500 }
    )
  }
}
