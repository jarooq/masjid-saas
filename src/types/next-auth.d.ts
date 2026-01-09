import { UserRole } from '@prisma/client'
import 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      email?: string | null
      phone?: string | null
      name?: string | null
      image?: string | null
      role: UserRole
      masjidId?: string | null
      masjidName?: string | null
    }
  }

  interface User {
    id: string
    email?: string | null
    phone?: string | null
    name?: string | null
    role: UserRole
    masjidId?: string | null
    masjidName?: string | null
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    role: UserRole
    masjidId?: string | null
    masjidName?: string | null
  }
}
