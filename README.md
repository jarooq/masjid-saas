# Masjid Database - Mahalla Family Management System

A comprehensive SaaS platform for Masjids to manage their Mahalla family databases. Built with Next.js 14, PostgreSQL, and Prisma.

## Features

- **Multi-tenant Architecture**: Each Masjid manages their own Mahalla data
- **Family Database**: Complete family records with member details
- **Zakat Management**: Identify and categorize Zakat-eligible families
- **Special Categories**: Track orphans, disabled members, widows, elderly
- **Duplicate Prevention**: NIC-based detection prevents duplicate registrations
- **GERSL Integration**: Central authority can view all Masjid data
- **Dual Authentication**: Email/Password and Phone OTP login options

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React 19, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js
- **Validation**: Zod
- **Forms**: React Hook Form

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database (local or cloud)
- npm or yarn

### Installation

1. **Install dependencies**
   ```bash
   cd masjid-saas
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env` and update:
   ```bash
   cp .env.example .env
   ```

   Update the following in `.env`:
   ```env
   DATABASE_URL="postgresql://username:password@localhost:5432/masjid_db"
   NEXTAUTH_SECRET="your-secret-key"
   NEXTAUTH_URL="http://localhost:3000"
   ```

3. **Set up the database**

   Generate Prisma client:
   ```bash
   npm run db:generate
   ```

   Push schema to database:
   ```bash
   npm run db:push
   ```

   Seed with sample data:
   ```bash
   npm run db:seed
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open the app**

   Visit [http://localhost:3000](http://localhost:3000)

### Test Accounts

After seeding, use these accounts:

| Role | Email | Password |
|------|-------|----------|
| GERSL Admin | admin@gersl.lk | Admin@123 |
| Colombo Masjid | admin@jummamasjidcolombo.lk | Masjid@123 |
| Kandy Masjid | admin@meeramakamkandy.lk | Masjid@123 |

## Database Schema

### Key Models

- **User**: Authentication and role management
- **Masjid**: Tenant (mosque) information
- **Family**: Head of family with household data
- **FamilyMember**: Individual family members
- **SupportRecord**: Track aid/support given
- **DuplicateAlert**: Track duplicate NIC attempts

### User Roles

| Role | Description | Access |
|------|-------------|--------|
| SUPER_ADMIN | GERSL full access | All masjids, resolve duplicates |
| GERSL_VIEWER | GERSL read-only | View all masjids data |
| MASJID_ADMIN | Masjid administrator | Full access to own masjid |
| MASJID_EDITOR | Can edit family data | Edit families in own masjid |
| MASJID_VIEWER | Read-only access | View own masjid data |

## API Endpoints

### Families
- `GET /api/families` - List families
- `POST /api/families` - Create family
- `GET /api/families/[id]` - Get family details
- `PUT /api/families/[id]` - Update family
- `DELETE /api/families/[id]` - Delete family
- `POST /api/families/check-nic` - Check NIC availability

### Masjids
- `GET /api/masjids` - List masjids
- `POST /api/masjids` - Create masjid (Admin only)

### Duplicates
- `GET /api/duplicates` - List duplicate alerts (GERSL only)
- `PUT /api/duplicates/[id]` - Resolve duplicate (Admin only)

## Duplicate Detection

The system prevents families from registering in multiple Mahallas:

1. **NIC as Primary Key**: Each family head's NIC must be unique
2. **Real-time Check**: NIC validation during form entry
3. **Alert System**: Failed duplicate attempts are logged
4. **GERSL Review**: Central authority can review and resolve duplicates

## Project Structure

```
masjid-saas/
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.ts            # Seed data
├── src/
│   ├── app/
│   │   ├── api/           # API routes
│   │   ├── dashboard/     # Dashboard pages
│   │   ├── admin/         # GERSL admin pages
│   │   └── (auth)/        # Auth pages
│   ├── components/
│   │   ├── ui/            # Reusable UI components
│   │   ├── forms/         # Form components
│   │   └── dashboard/     # Dashboard components
│   ├── lib/
│   │   ├── auth.ts        # NextAuth config
│   │   ├── db.ts          # Prisma client
│   │   ├── utils.ts       # Utility functions
│   │   └── validations.ts # Zod schemas
│   └── types/
│       └── next-auth.d.ts # Type extensions
├── .env.example
└── README.md
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push schema to database |
| `npm run db:migrate` | Run migrations |
| `npm run db:seed` | Seed database |
| `npm run db:studio` | Open Prisma Studio |

## License

MIT License - feel free to use for the Muslim community.

---

Built with love for the Muslim community of Sri Lanka.
