import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { nicSchema } from '@/lib/validations'

// POST - Check if NIC exists (for real-time validation)
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { nic, excludeFamilyId } = body

    // Validate NIC format
    const nicValidation = nicSchema.safeParse(nic)
    if (!nicValidation.success) {
      return NextResponse.json(
        { error: 'Invalid NIC format', valid: false },
        { status: 400 }
      )
    }

    // Check for existing NIC in families (head of family)
    const existingFamily = await prisma.family.findFirst({
      where: {
        headNIC: nic,
        isActive: true,
        ...(excludeFamilyId && { id: { not: excludeFamilyId } }),
      },
      include: {
        masjid: { select: { id: true, name: true } },
      },
    })

    if (existingFamily) {
      return NextResponse.json({
        exists: true,
        type: 'FAMILY_HEAD',
        message: `NIC registered as family head "${existingFamily.headName}"`,
        details: {
          familyId: existingFamily.id,
          headName: existingFamily.headName,
          masjidId: existingFamily.masjidId,
          masjidName: existingFamily.masjid.name,
        },
      })
    }

    // Check for existing NIC in family members
    const existingMember = await prisma.familyMember.findFirst({
      where: {
        nic,
        isActive: true,
      },
      include: {
        family: {
          include: {
            masjid: { select: { id: true, name: true } },
          },
        },
      },
    })

    if (existingMember) {
      return NextResponse.json({
        exists: true,
        type: 'FAMILY_MEMBER',
        message: `NIC registered as family member "${existingMember.fullName}"`,
        details: {
          memberId: existingMember.id,
          memberName: existingMember.fullName,
          familyId: existingMember.familyId,
          familyHead: existingMember.family.headName,
          masjidId: existingMember.family.masjidId,
          masjidName: existingMember.family.masjid.name,
        },
      })
    }

    return NextResponse.json({
      exists: false,
      message: 'NIC is available',
    })
  } catch (error) {
    console.error('Error checking NIC:', error)
    return NextResponse.json(
      { error: 'Failed to check NIC' },
      { status: 500 }
    )
  }
}
