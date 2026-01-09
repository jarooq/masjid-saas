import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { PrismaAdapter } from '@auth/prisma-adapter'
import bcrypt from 'bcryptjs'
import prisma from './db'

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as any,
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [
    CredentialsProvider({
      id: 'credentials',
      name: 'Username/Email & Password',
      credentials: {
        identifier: { label: 'Username or Email', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.identifier || !credentials?.password) {
          throw new Error('Username/Email and password required')
        }

        // Check if identifier is email or username
        const isEmail = credentials.identifier.includes('@')

        let user
        if (isEmail) {
          user = await prisma.user.findUnique({
            where: { email: credentials.identifier },
            include: { masjid: true },
          })
        } else {
          user = await prisma.user.findUnique({
            where: { username: credentials.identifier },
            include: { masjid: true },
          })
        }

        if (!user || !user.password) {
          throw new Error('Invalid credentials')
        }

        const isValid = await bcrypt.compare(credentials.password, user.password)

        if (!isValid) {
          throw new Error('Invalid credentials')
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          masjidId: user.masjidId,
          masjidName: user.masjid?.name,
        }
      },
    }),
    CredentialsProvider({
      id: 'phone-otp',
      name: 'Phone OTP',
      credentials: {
        phone: { label: 'Phone', type: 'tel' },
        otp: { label: 'OTP', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.phone || !credentials?.otp) {
          throw new Error('Phone and OTP required')
        }

        // Verify OTP
        const otpRecord = await prisma.oTPVerification.findFirst({
          where: {
            phone: credentials.phone,
            otp: credentials.otp,
            verified: false,
            expires: { gt: new Date() },
          },
        })

        if (!otpRecord) {
          throw new Error('Invalid or expired OTP')
        }

        // Mark OTP as verified
        await prisma.oTPVerification.update({
          where: { id: otpRecord.id },
          data: { verified: true },
        })

        // Find or create user
        let user = await prisma.user.findUnique({
          where: { phone: credentials.phone },
          include: { masjid: true },
        })

        if (!user) {
          throw new Error('User not found. Please register first.')
        }

        // Update phone verification status
        await prisma.user.update({
          where: { id: user.id },
          data: { phoneVerified: new Date() },
        })

        return {
          id: user.id,
          email: user.email,
          phone: user.phone,
          name: user.name,
          role: user.role,
          masjidId: user.masjidId,
          masjidName: user.masjid?.name,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = (user as any).role
        token.masjidId = (user as any).masjidId
        token.masjidName = (user as any).masjidName
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id
        ;(session.user as any).role = token.role
        ;(session.user as any).masjidId = token.masjidId
        ;(session.user as any).masjidName = token.masjidName
      }
      return session
    },
  },
}
