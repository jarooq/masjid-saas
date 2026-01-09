import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { familySchema } from '@/lib/validations'

// GET - Get single family with members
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

    const family = await prisma.family.findUnique({
      where: { id },
      include: {
        masjid: { select: { id: true, name: true } },
        members: {
          where: { isActive: true },
          orderBy: { relationship: 'asc' },
        },
        supportRecords: {
          orderBy: { supportDate: 'desc' },
          take: 10,
        },
      },
    })

    if (!family) {
      return NextResponse.json({ error: 'Family not found' }, { status: 404 })
    }

    // Check access: GERSL can see all, others only their masjid
    if (
      session.user.role !== 'SUPER_ADMIN' &&
      session.user.role !== 'GERSL_VIEWER' &&
      family.masjidId !== session.user.masjidId
    ) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    return NextResponse.json({ family })
  } catch (error) {
    console.error('Error fetching family:', error)
    return NextResponse.json(
      { error: 'Failed to fetch family' },
      { status: 500 }
    )
  }
}

// PUT - Update family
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

    if (!['SUPER_ADMIN', 'MASJID_ADMIN', 'MASJID_EDITOR'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const existingFamily = await prisma.family.findUnique({
      where: { id },
    })

    if (!existingFamily) {
      return NextResponse.json({ error: 'Family not found' }, { status: 404 })
    }

    // Check masjid access
    if (
      session.user.role !== 'SUPER_ADMIN' &&
      existingFamily.masjidId !== session.user.masjidId
    ) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const body = await request.json()
    const validatedData = familySchema.parse(body)

    // If NIC is being changed, check for duplicates
    if (validatedData.headNIC !== existingFamily.headNIC) {
      const duplicateNIC = await prisma.family.findFirst({
        where: {
          headNIC: validatedData.headNIC,
          id: { not: id },
        },
        include: { masjid: { select: { name: true } } },
      })

      if (duplicateNIC) {
        return NextResponse.json(
          {
            error: 'DUPLICATE_NIC',
            message: `This NIC is already registered at ${duplicateNIC.masjid.name}`,
          },
          { status: 409 }
        )
      }
    }

    const updatedFamily = await prisma.family.update({
      where: { id },
      data: {
        ...validatedData,
        monthlyIncome: validatedData.monthlyIncome
          ? validatedData.monthlyIncome
          : null,
        updatedAt: new Date(),
      },
      include: {
        masjid: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json({
      message: 'Family updated successfully',
      family: updatedFamily,
    })
  } catch (error: any) {
    console.error('Error updating family:', error)

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      )
    }

    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'DUPLICATE_NIC', message: 'This NIC is already registered' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to update family' },
      { status: 500 }
    )
  }
}

// DELETE - Soft delete family
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!['SUPER_ADMIN', 'MASJID_ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const existingFamily = await prisma.family.findUnique({
      where: { id },
    })

    if (!existingFamily) {
      return NextResponse.json({ error: 'Family not found' }, { status: 404 })
    }

    // Check masjid access
    if (
      session.user.role !== 'SUPER_ADMIN' &&
      existingFamily.masjidId !== session.user.masjidId
    ) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Soft delete
    await prisma.family.update({
      where: { id },
      data: { isActive: false },
    })

    return NextResponse.json({ message: 'Family deleted successfully' })
  } catch (error) {
    console.error('Error deleting family:', error)
    return NextResponse.json(
      { error: 'Failed to delete family' },
      { status: 500 }
    )
  }
}
