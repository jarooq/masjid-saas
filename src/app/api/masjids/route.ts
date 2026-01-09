import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { masjidSchema } from '@/lib/validations'

// GET - List all masjids (GERSL) or current masjid (Masjid users)
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const district = searchParams.get('district')
    const division = searchParams.get('division')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const skip = (page - 1) * limit

    const isGERSL =
      session.user.role === 'SUPER_ADMIN' || session.user.role === 'GERSL_VIEWER'

    if (isGERSL) {
      // Build where clause for filtering
      const where: any = { isActive: true }

      if (district) {
        where.district = district
      }
      if (division) {
        where.division = division
      }
      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { city: { contains: search, mode: 'insensitive' } },
          { district: { contains: search, mode: 'insensitive' } },
          { registrationNo: { contains: search, mode: 'insensitive' } },
        ]
      }

      // Run all queries in parallel for better performance
      const [masjids, total, districtStats, totalMasjids, totalFamilies] = await Promise.all([
        prisma.masjid.findMany({
          where,
          include: {
            _count: {
              select: {
                families: true,
                users: true,
              },
            },
          },
          orderBy: { name: 'asc' },
          skip,
          take: limit,
        }),
        prisma.masjid.count({ where }),
        prisma.masjid.groupBy({
          by: ['district'],
          where: { isActive: true, district: { not: null } },
          _count: { id: true },
          orderBy: { district: 'asc' },
        }),
        prisma.masjid.count({ where: { isActive: true } }),
        prisma.family.count(),
      ])

      return NextResponse.json({
        masjids,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
        stats: {
          totalMasjids,
          totalFamilies,
          byDistrict: districtStats,
        },
      })
    } else {
      // Regular users see only their masjid
      if (!session.user.masjidId) {
        return NextResponse.json(
          { error: 'User not associated with any Masjid' },
          { status: 404 }
        )
      }

      const masjid = await prisma.masjid.findUnique({
        where: { id: session.user.masjidId },
        include: {
          _count: {
            select: {
              families: true,
              users: true,
            },
          },
        },
      })

      return NextResponse.json({ masjid })
    }
  } catch (error) {
    console.error('Error fetching masjids:', error)
    return NextResponse.json(
      { error: 'Failed to fetch masjids' },
      { status: 500 }
    )
  }
}

// POST - Create new masjid (SUPER_ADMIN only)
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const body = await request.json()
    const validatedData = masjidSchema.parse(body)

    // Check for duplicate registration number
    if (validatedData.registrationNo) {
      const existing = await prisma.masjid.findUnique({
        where: { registrationNo: validatedData.registrationNo },
      })

      if (existing) {
        return NextResponse.json(
          { error: 'Registration number already exists' },
          { status: 409 }
        )
      }
    }

    const masjid = await prisma.masjid.create({
      data: validatedData,
    })

    return NextResponse.json(
      { message: 'Masjid created successfully', masjid },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Error creating masjid:', error)

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create masjid' },
      { status: 500 }
    )
  }
}
