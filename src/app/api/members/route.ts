import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { familyMemberSchema } from '@/lib/validations'

// POST - Add family member
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!['SUPER_ADMIN', 'MASJID_ADMIN', 'MASJID_EDITOR'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const body = await request.json()
    const { familyId, ...memberData } = body

    if (!familyId) {
      return NextResponse.json(
        { error: 'Family ID is required' },
        { status: 400 }
      )
    }

    // Check family exists and user has access
    const family = await prisma.family.findUnique({
      where: { id: familyId },
    })

    if (!family) {
      return NextResponse.json({ error: 'Family not found' }, { status: 404 })
    }

    if (
      session.user.role !== 'SUPER_ADMIN' &&
      family.masjidId !== session.user.masjidId
    ) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const validatedData = familyMemberSchema.parse(memberData)

    // Check for duplicate NIC if provided
    if (validatedData.nic) {
      // Check in family heads
      const existingFamilyHead = await prisma.family.findFirst({
        where: { headNIC: validatedData.nic, isActive: true },
        include: { masjid: { select: { name: true } } },
      })

      if (existingFamilyHead) {
        return NextResponse.json(
          {
            error: 'DUPLICATE_NIC',
            message: `NIC already registered as family head "${existingFamilyHead.headName}" at ${existingFamilyHead.masjid.name}`,
          },
          { status: 409 }
        )
      }

      // Check in other members
      const existingMember = await prisma.familyMember.findFirst({
        where: { nic: validatedData.nic, isActive: true },
        include: {
          family: {
            include: { masjid: { select: { name: true } } },
          },
        },
      })

      if (existingMember) {
        return NextResponse.json(
          {
            error: 'DUPLICATE_NIC',
            message: `NIC already registered as "${existingMember.fullName}" in family "${existingMember.family.headName}" at ${existingMember.family.masjid.name}`,
          },
          { status: 409 }
        )
      }
    }

    const member = await prisma.familyMember.create({
      data: {
        ...validatedData,
        nic: validatedData.nic || null,
        dateOfBirth: validatedData.dateOfBirth
          ? new Date(validatedData.dateOfBirth)
          : null,
        monthlyIncome: validatedData.monthlyIncome || null,
        familyId,
      },
    })

    // Update family flags based on member status
    const updateData: any = {}
    if (validatedData.isOrphan) updateData.hasOrphans = true
    if (validatedData.isDisabled) updateData.hasDisabledMembers = true
    if (validatedData.isWidow) updateData.hasWidows = true
    if (validatedData.isElderly) updateData.hasElderly = true
    if (validatedData.hasChronicIllness) updateData.hasChronicIllness = true

    if (Object.keys(updateData).length > 0) {
      await prisma.family.update({
        where: { id: familyId },
        data: updateData,
      })
    }

    return NextResponse.json(
      { message: 'Member added successfully', member },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Error adding member:', error)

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
      { error: 'Failed to add member' },
      { status: 500 }
    )
  }
}
