import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const updateUserSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
  email: z.string().email('Invalid email address').optional().nullable(),
  phone: z.string().optional().nullable(),
  password: z.string().min(8, 'Password must be at least 8 characters').optional(),
  role: z
    .enum([
      'SUPER_ADMIN',
      'GERSL_VIEWER',
      'MASJID_ADMIN',
      'MASJID_EDITOR',
      'MASJID_VIEWER',
    ])
    .optional(),
  masjidId: z.string().optional().nullable(),
})

// GET single user
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only SUPER_ADMIN can view other users
    if (session.user.role !== 'SUPER_ADMIN' && session.user.id !== id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        createdAt: true,
        masjid: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({ user })
  } catch (error) {
    console.error('Failed to fetch user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// UPDATE user
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only SUPER_ADMIN can update other users
    if (session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({ where: { id } })
    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const body = await request.json()
    const validationResult = updateUserSchema.safeParse(body)

    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid data', details: validationResult.error.issues },
        { status: 400 }
      )
    }

    const { name, email, phone, password, role, masjidId } = validationResult.data

    // Check for email uniqueness
    if (email && email !== existingUser.email) {
      const existingEmail = await prisma.user.findUnique({ where: { email } })
      if (existingEmail) {
        return NextResponse.json({ error: 'Email is already registered' }, { status: 400 })
      }
    }

    // Check for phone uniqueness
    if (phone && phone !== existingUser.phone) {
      const existingPhone = await prisma.user.findFirst({
        where: {
          phone,
          id: { not: id },
        },
      })
      if (existingPhone) {
        return NextResponse.json({ error: 'Phone number is already registered' }, { status: 400 })
      }
    }

    // Validate masjidId for masjid-level roles
    const effectiveRole = role || existingUser.role
    if (['MASJID_ADMIN', 'MASJID_EDITOR', 'MASJID_VIEWER'].includes(effectiveRole)) {
      const effectiveMasjidId = masjidId !== undefined ? masjidId : existingUser.masjidId
      if (!effectiveMasjidId) {
        return NextResponse.json(
          { error: 'Masjid ID is required for this role' },
          { status: 400 }
        )
      }

      const masjid = await prisma.masjid.findUnique({ where: { id: effectiveMasjidId } })
      if (!masjid) {
        return NextResponse.json({ error: 'Masjid not found' }, { status: 404 })
      }
    }

    // Build update data
    const updateData: any = {}
    if (name !== undefined) updateData.name = name
    if (email !== undefined) {
      updateData.email = email
      if (email !== existingUser.email) {
        updateData.emailVerified = null
      }
    }
    if (phone !== undefined) {
      updateData.phone = phone
      if (phone !== existingUser.phone) {
        updateData.phoneVerified = null
      }
    }
    if (password) {
      updateData.password = await bcrypt.hash(password, 12)
    }
    if (role !== undefined) {
      updateData.role = role
    }
    if (masjidId !== undefined) {
      updateData.masjidId = ['SUPER_ADMIN', 'GERSL_VIEWER'].includes(effectiveRole)
        ? null
        : masjidId
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        createdAt: true,
        masjid: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    return NextResponse.json({ message: 'User updated successfully', user })
  } catch (error) {
    console.error('Failed to update user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE user
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only SUPER_ADMIN can delete users
    if (session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Prevent self-deletion
    if (session.user.id === id) {
      return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 })
    }

    // Check if user exists
    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Delete user
    await prisma.user.delete({ where: { id } })

    return NextResponse.json({ message: 'User deleted successfully' })
  } catch (error) {
    console.error('Failed to delete user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
