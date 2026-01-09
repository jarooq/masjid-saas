import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/db'
import { authOptions } from '@/lib/auth'

// GET single masjid
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const isGERSL =
      session.user.role === 'SUPER_ADMIN' || session.user.role === 'GERSL_VIEWER'

    // Regular users can only see their own masjid
    if (!isGERSL && session.user.masjidId !== id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const masjid = await prisma.masjid.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            families: true,
            users: true,
          },
        },
      },
    })

    if (!masjid) {
      return NextResponse.json({ error: 'Masjid not found' }, { status: 404 })
    }

    return NextResponse.json({ masjid })
  } catch (error) {
    console.error('Error fetching masjid:', error)
    return NextResponse.json(
      { error: 'Failed to fetch masjid' },
      { status: 500 }
    )
  }
}

// UPDATE masjid (SUPER_ADMIN only)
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

    if (session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const body = await request.json()

    const masjid = await prisma.masjid.update({
      where: { id },
      data: body,
    })

    return NextResponse.json({ message: 'Masjid updated successfully', masjid })
  } catch (error) {
    console.error('Error updating masjid:', error)
    return NextResponse.json(
      { error: 'Failed to update masjid' },
      { status: 500 }
    )
  }
}
