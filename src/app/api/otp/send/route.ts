import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'

// Generate 6-digit OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phone } = body

    if (!phone) {
      return NextResponse.json(
        { error: 'Phone number is required' },
        { status: 400 }
      )
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { phone },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Phone number not registered' },
        { status: 404 }
      )
    }

    // Generate OTP
    const otp = generateOTP()
    const expires = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

    // Delete any existing OTPs for this phone
    await prisma.oTPVerification.deleteMany({
      where: { phone },
    })

    // Create new OTP record
    await prisma.oTPVerification.create({
      data: {
        phone,
        otp,
        expires,
      },
    })

    // TODO: Integrate with SMS service (Twilio, Dialog SMS, etc.)
    // For now, we'll return the OTP in development mode only
    console.log(`OTP for ${phone}: ${otp}`)

    return NextResponse.json({
      message: 'OTP sent successfully',
      // Remove this in production - only for testing
      ...(process.env.NODE_ENV === 'development' && { otp }),
    })
  } catch (error) {
    console.error('OTP send error:', error)
    return NextResponse.json(
      { error: 'Failed to send OTP' },
      { status: 500 }
    )
  }
}
