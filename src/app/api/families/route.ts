import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { familySchema } from '@/lib/validations'

// GET - List families (for current masjid or all for GERSL)
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const search = searchParams.get('search') || ''
    const masjidId = searchParams.get('masjidId')
    const masjidIds = searchParams.get('masjidIds') // comma-separated masjid IDs
    const district = searchParams.get('district')

    // Category filters
    const zakatOnly = searchParams.get('zakatOnly') === 'true'
    const orphansOnly = searchParams.get('orphansOnly') === 'true'
    const disabledOnly = searchParams.get('disabledOnly') === 'true'
    const widowsOnly = searchParams.get('widowsOnly') === 'true'
    const elderlyOnly = searchParams.get('elderlyOnly') === 'true'
    const chronicIllnessOnly = searchParams.get('chronicIllnessOnly') === 'true'

    // Advanced filters
    const zakatCategory = searchParams.get('zakatCategory')
    const city = searchParams.get('city')
    const postalCode = searchParams.get('postalCode')
    const minIncome = searchParams.get('minIncome')
    const maxIncome = searchParams.get('maxIncome')
    const employmentStatus = searchParams.get('employmentStatus')
    const housingStatus = searchParams.get('housingStatus')

    const skip = (page - 1) * limit

    // Build where clause based on user role
    const where: any = { isActive: true }

    // GERSL can see all, Masjid users see only their masjid
    if (session.user.role === 'SUPER_ADMIN' || session.user.role === 'GERSL_VIEWER') {
      // Filter by multiple masjid IDs
      if (masjidIds) {
        const ids = masjidIds.split(',').filter(Boolean)
        if (ids.length > 0) {
          where.masjidId = { in: ids }
        }
      } else if (masjidId) {
        where.masjidId = masjidId
      }

      // Filter by district - get all masjids in the district
      if (district) {
        const masjidsInDistrict = await prisma.masjid.findMany({
          where: { district, isActive: true },
          select: { id: true },
        })
        const districtMasjidIds = masjidsInDistrict.map(m => m.id)
        if (districtMasjidIds.length > 0) {
          // Combine with existing masjid filter if any
          if (where.masjidId?.in) {
            where.masjidId.in = where.masjidId.in.filter((id: string) => districtMasjidIds.includes(id))
          } else if (where.masjidId) {
            // Single masjid ID - check if it's in the district
            if (!districtMasjidIds.includes(where.masjidId)) {
              where.masjidId = { in: [] } // No results
            }
          } else {
            where.masjidId = { in: districtMasjidIds }
          }
        } else {
          where.masjidId = { in: [] } // No masjids in district
        }
      }
    } else {
      if (!session.user.masjidId) {
        return NextResponse.json(
          { error: 'User not associated with any Masjid' },
          { status: 403 }
        )
      }
      where.masjidId = session.user.masjidId
    }

    // Apply category filters
    if (zakatOnly) where.isZakatEligible = true
    if (orphansOnly) where.hasOrphans = true
    if (disabledOnly) where.hasDisabledMembers = true
    if (widowsOnly) where.hasWidows = true
    if (elderlyOnly) where.hasElderly = true
    if (chronicIllnessOnly) where.hasChronicIllness = true

    // Apply advanced filters
    if (zakatCategory) where.zakatCategory = zakatCategory
    if (city) where.city = { contains: city, mode: 'insensitive' }
    if (postalCode) where.postalCode = { contains: postalCode, mode: 'insensitive' }
    if (employmentStatus) where.employmentStatus = employmentStatus
    if (housingStatus) where.housingStatus = housingStatus

    // Income range filter
    if (minIncome || maxIncome) {
      where.monthlyIncome = {}
      if (minIncome) where.monthlyIncome.gte = parseFloat(minIncome)
      if (maxIncome) where.monthlyIncome.lte = parseFloat(maxIncome)
    }

    // Search by name, NIC, phone, or address
    if (search) {
      where.OR = [
        { headName: { contains: search, mode: 'insensitive' } },
        { headNIC: { contains: search, mode: 'insensitive' } },
        { headPhone: { contains: search, mode: 'insensitive' } },
        { addressLine1: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [families, total] = await Promise.all([
      prisma.family.findMany({
        where,
        include: {
          masjid: { select: { id: true, name: true } },
          members: true,
          _count: { select: { members: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.family.count({ where }),
    ])

    return NextResponse.json({
      families,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching families:', error)
    return NextResponse.json(
      { error: 'Failed to fetch families' },
      { status: 500 }
    )
  }
}

// POST - Create new family with duplicate NIC check
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only admins and editors can create
    if (!['SUPER_ADMIN', 'MASJID_ADMIN', 'MASJID_EDITOR'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const body = await request.json()
    const validatedData = familySchema.parse(body)

    // Determine which masjid to use
    let targetMasjidId: string

    if (session.user.role === 'SUPER_ADMIN' && body.masjidId) {
      targetMasjidId = body.masjidId
    } else if (session.user.masjidId) {
      targetMasjidId = session.user.masjidId
    } else {
      return NextResponse.json(
        { error: 'No Masjid associated with user' },
        { status: 400 }
      )
    }

    // CRITICAL: Check for duplicate NIC across ALL masjids
    const existingFamily = await prisma.family.findUnique({
      where: { headNIC: validatedData.headNIC },
      include: { masjid: { select: { id: true, name: true } } },
    })

    if (existingFamily) {
      // Create duplicate alert for GERSL
      await prisma.duplicateAlert.create({
        data: {
          nic: validatedData.headNIC,
          existingMasjidId: existingFamily.masjidId,
          attemptedMasjidId: targetMasjidId,
          existingFamilyHead: existingFamily.headName,
          attemptedFamilyHead: validatedData.headName,
          status: 'PENDING',
        },
      })

      return NextResponse.json(
        {
          error: 'DUPLICATE_NIC',
          message: `This NIC is already registered under family "${existingFamily.headName}" at ${existingFamily.masjid.name}`,
          existingFamily: {
            id: existingFamily.id,
            headName: existingFamily.headName,
            masjidName: existingFamily.masjid.name,
          },
        },
        { status: 409 }
      )
    }

    // Create family
    const family = await prisma.family.create({
      data: {
        ...validatedData,
        monthlyIncome: validatedData.monthlyIncome
          ? validatedData.monthlyIncome
          : null,
        masjidId: targetMasjidId,
      },
      include: {
        masjid: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(
      { message: 'Family registered successfully', family },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Error creating family:', error)

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      )
    }

    // Handle Prisma unique constraint error
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'DUPLICATE_NIC', message: 'This NIC is already registered' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create family' },
      { status: 500 }
    )
  }
}
