import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create GERSL Super Admin
  const adminPassword = await bcrypt.hash('Admin@123', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@gersl.lk' },
    update: {},
    create: {
      email: 'admin@gersl.lk',
      name: 'GERSL Administrator',
      password: adminPassword,
      role: 'SUPER_ADMIN',
      emailVerified: new Date(),
    },
  })
  console.log('Created GERSL admin:', admin.email)

  // Create Main Super Admin
  const mainAdminPassword = await bcrypt.hash('Gerdb@2025', 12)
  const mainAdmin = await prisma.user.upsert({
    where: { email: 'gersrilanka@gmail.com' },
    update: {
      password: mainAdminPassword,
      role: 'SUPER_ADMIN',
      name: 'GERSL Main Admin',
      username: 'gersl_admin',
    },
    create: {
      email: 'gersrilanka@gmail.com',
      username: 'gersl_admin',
      name: 'GERSL Main Admin',
      password: mainAdminPassword,
      role: 'SUPER_ADMIN',
      emailVerified: new Date(),
    },
  })
  console.log('Created Main Super Admin:', mainAdmin.email)

  // Create sample Masjids
  const masjid1 = await prisma.masjid.upsert({
    where: { registrationNo: 'MJ-COL-001' },
    update: {},
    create: {
      name: 'Jumma Masjid Colombo',
      registrationNo: 'MJ-COL-001',
      address: '123 Main Street',
      city: 'Colombo',
      district: 'Colombo',
      province: 'Western',
      postalCode: '00100',
      phone: '+94112345678',
      email: 'info@jummamasjidcolombo.lk',
      mahallaArea: 'Pettah, Fort, Slave Island areas',
    },
  })
  console.log('Created Masjid:', masjid1.name)

  const masjid2 = await prisma.masjid.upsert({
    where: { registrationNo: 'MJ-KDY-001' },
    update: {},
    create: {
      name: 'Meera Makam Masjid Kandy',
      registrationNo: 'MJ-KDY-001',
      address: '45 Temple Street',
      city: 'Kandy',
      district: 'Kandy',
      province: 'Central',
      postalCode: '20000',
      phone: '+94812345678',
      email: 'info@meeramakamkandy.lk',
      mahallaArea: 'Kandy city center and surrounding areas',
    },
  })
  console.log('Created Masjid:', masjid2.name)

  // Create Masjid Admin users
  const masjidAdminPassword = await bcrypt.hash('Masjid@123', 12)

  const masjidAdmin1 = await prisma.user.upsert({
    where: { email: 'admin@jummamasjidcolombo.lk' },
    update: {},
    create: {
      email: 'admin@jummamasjidcolombo.lk',
      name: 'Colombo Masjid Admin',
      password: masjidAdminPassword,
      role: 'MASJID_ADMIN',
      emailVerified: new Date(),
      masjidId: masjid1.id,
    },
  })
  console.log('Created Masjid admin:', masjidAdmin1.email)

  const masjidAdmin2 = await prisma.user.upsert({
    where: { email: 'admin@meeramakamkandy.lk' },
    update: {},
    create: {
      email: 'admin@meeramakamkandy.lk',
      name: 'Kandy Masjid Admin',
      password: masjidAdminPassword,
      role: 'MASJID_ADMIN',
      emailVerified: new Date(),
      masjidId: masjid2.id,
    },
  })
  console.log('Created Masjid admin:', masjidAdmin2.email)

  // Create sample families for Colombo Masjid
  const family1 = await prisma.family.upsert({
    where: { headNIC: '199012345678' },
    update: {},
    create: {
      headName: 'Mohamed Farook',
      headNIC: '199012345678',
      headPhone: '+94771234567',
      addressLine1: '56/A, Messenger Street',
      addressLine2: 'Pettah',
      city: 'Colombo',
      postalCode: '00100',
      monthlyIncome: 45000,
      incomeSource: 'Small Business',
      employmentStatus: 'SELF_EMPLOYED',
      housingStatus: 'RENTED',
      isZakatEligible: true,
      zakatCategory: 'MISKIN',
      zakatNotes: 'Family struggling with medical expenses',
      hasDisabledMembers: true,
      hasOrphans: false,
      hasWidows: false,
      hasElderly: true,
      hasChronicIllness: true,
      isVerified: true,
      verifiedAt: new Date(),
      masjidId: masjid1.id,
    },
  })
  console.log('Created family:', family1.headName)

  // Add family members
  await prisma.familyMember.createMany({
    data: [
      {
        fullName: 'Fathima Farook',
        nic: '199512345679',
        gender: 'FEMALE',
        relationship: 'SPOUSE',
        maritalStatus: 'MARRIED',
        isDisabled: true,
        disabilityType: 'Mobility impairment',
        hasChronicIllness: true,
        healthConditions: 'Diabetes, Arthritis',
        familyId: family1.id,
      },
      {
        fullName: 'Ahmed Farook',
        gender: 'MALE',
        relationship: 'SON',
        age: 16,
        currentlyStudying: true,
        schoolName: 'Zahira College Colombo',
        educationLevel: 'SECONDARY',
        familyId: family1.id,
      },
      {
        fullName: 'Aisha Farook',
        gender: 'FEMALE',
        relationship: 'DAUGHTER',
        age: 12,
        currentlyStudying: true,
        schoolName: 'Muslim Ladies College',
        educationLevel: 'PRIMARY',
        familyId: family1.id,
      },
    ],
    skipDuplicates: true,
  })
  console.log('Added family members for:', family1.headName)

  // Create another family for Kandy Masjid
  const family2 = await prisma.family.upsert({
    where: { headNIC: '198523456789' },
    update: {},
    create: {
      headName: 'Abdul Rahman',
      headNIC: '198523456789',
      headPhone: '+94812345678',
      addressLine1: '23, Lake Road',
      city: 'Kandy',
      postalCode: '20000',
      monthlyIncome: 30000,
      incomeSource: 'Daily Wages',
      employmentStatus: 'EMPLOYED_PART_TIME',
      housingStatus: 'FAMILY_OWNED',
      isZakatEligible: true,
      zakatCategory: 'FAQIR',
      hasOrphans: true,
      hasWidows: true,
      isVerified: true,
      verifiedAt: new Date(),
      masjidId: masjid2.id,
    },
  })
  console.log('Created family:', family2.headName)

  // Add orphan children
  await prisma.familyMember.createMany({
    data: [
      {
        fullName: 'Hassan Rahman',
        gender: 'MALE',
        relationship: 'SON',
        age: 10,
        isOrphan: true,
        currentlyStudying: true,
        schoolName: 'Dharmaraja College',
        educationLevel: 'PRIMARY',
        familyId: family2.id,
      },
      {
        fullName: 'Mariam Rahman',
        gender: 'FEMALE',
        relationship: 'DAUGHTER',
        age: 8,
        isOrphan: true,
        currentlyStudying: true,
        schoolName: 'Girls High School Kandy',
        educationLevel: 'PRIMARY',
        familyId: family2.id,
      },
    ],
    skipDuplicates: true,
  })
  console.log('Added family members for:', family2.headName)

  console.log('\n--- Seed completed successfully! ---')
  console.log('\nTest Accounts:')
  console.log('GERSL Admin: admin@gersl.lk / Admin@123')
  console.log('Colombo Masjid: admin@jummamasjidcolombo.lk / Masjid@123')
  console.log('Kandy Masjid: admin@meeramakamkandy.lk / Masjid@123')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
