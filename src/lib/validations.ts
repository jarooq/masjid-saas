import { z } from 'zod'

// NIC validation for Sri Lanka (old format: 9 digits + V/X, new format: 12 digits)
export const nicSchema = z.string().refine(
  (val) => {
    const oldFormat = /^[0-9]{9}[vVxX]$/
    const newFormat = /^[0-9]{12}$/
    return oldFormat.test(val) || newFormat.test(val)
  },
  { message: 'Invalid NIC format. Use 9 digits + V/X or 12 digits' }
)

export const phoneSchema = z.string().regex(
  /^(\+94|0)?[0-9]{9}$/,
  'Invalid phone number format'
)

export const emailSchema = z.string().email('Invalid email address')

// Family registration schema
export const familySchema = z.object({
  headName: z.string().min(2, 'Name must be at least 2 characters'),
  headNIC: nicSchema,
  headPhone: phoneSchema.optional().or(z.literal('')),
  headEmail: emailSchema.optional().or(z.literal('')),

  addressLine1: z.string().min(5, 'Address is required'),
  addressLine2: z.string().optional(),
  city: z.string().optional(),
  postalCode: z.string().optional(),
  gpsCoordinates: z.string().optional(),

  monthlyIncome: z.number().min(0).optional(),
  incomeSource: z.string().optional(),
  employmentStatus: z.enum([
    'EMPLOYED_FULL_TIME',
    'EMPLOYED_PART_TIME',
    'SELF_EMPLOYED',
    'UNEMPLOYED',
    'RETIRED',
    'STUDENT',
    'HOMEMAKER',
    'UNABLE_TO_WORK',
  ]).optional(),
  housingStatus: z.enum([
    'OWNED',
    'RENTED',
    'FAMILY_OWNED',
    'GOVERNMENT_HOUSING',
    'TEMPORARY',
    'HOMELESS',
  ]).optional(),

  isZakatEligible: z.boolean(),
  zakatCategory: z.enum([
    'FAQIR',
    'MISKIN',
    'AMIL',
    'MUALLAF',
    'RIQAB',
    'GHARIMIN',
    'FI_SABILILLAH',
    'IBN_SABIL',
  ]).optional(),
  zakatNotes: z.string().optional(),

  hasDisabledMembers: z.boolean(),
  hasOrphans: z.boolean(),
  hasWidows: z.boolean(),
  hasElderly: z.boolean(),
  hasChronicIllness: z.boolean(),

  notes: z.string().optional(),
})

// Family member schema
export const familyMemberSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  nic: nicSchema.optional().or(z.literal('')),
  dateOfBirth: z.string().optional(),
  age: z.number().min(0).max(150).optional(),
  gender: z.enum(['MALE', 'FEMALE']),
  relationship: z.enum([
    'HEAD',
    'SPOUSE',
    'SON',
    'DAUGHTER',
    'FATHER',
    'MOTHER',
    'BROTHER',
    'SISTER',
    'GRANDFATHER',
    'GRANDMOTHER',
    'GRANDSON',
    'GRANDDAUGHTER',
    'UNCLE',
    'AUNT',
    'NEPHEW',
    'NIECE',
    'COUSIN',
    'OTHER',
  ]),

  phone: phoneSchema.optional().or(z.literal('')),
  email: emailSchema.optional().or(z.literal('')),

  maritalStatus: z.enum([
    'SINGLE',
    'MARRIED',
    'DIVORCED',
    'WIDOWED',
    'SEPARATED',
  ]).optional(),

  isOrphan: z.boolean().default(false),
  isDisabled: z.boolean().default(false),
  disabilityType: z.string().optional(),
  isWidow: z.boolean().default(false),
  isElderly: z.boolean().default(false),

  educationLevel: z.enum([
    'NO_FORMAL_EDUCATION',
    'PRIMARY',
    'SECONDARY',
    'OL_COMPLETED',
    'AL_COMPLETED',
    'DIPLOMA',
    'BACHELOR',
    'MASTER',
    'DOCTORATE',
    'VOCATIONAL',
    'ISLAMIC_EDUCATION',
  ]).optional(),
  currentlyStudying: z.boolean().default(false),
  schoolName: z.string().optional(),

  isEmployed: z.boolean().default(false),
  occupation: z.string().optional(),
  monthlyIncome: z.number().min(0).optional(),

  hasChronicIllness: z.boolean().default(false),
  healthConditions: z.string().optional(),

  specialNeeds: z.string().optional(),
  notes: z.string().optional(),
})

// User registration schema
export const userRegistrationSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
}).refine((data) => data.email || data.phone, {
  message: 'Either email or phone is required',
  path: ['email'],
})

// Masjid registration schema
export const masjidSchema = z.object({
  name: z.string().min(2, 'Masjid name is required'),
  registrationNo: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  division: z.string().optional(), // DS Division
  province: z.string().optional(),
  postalCode: z.string().optional(),
  phone: phoneSchema.optional().or(z.literal('')),
  email: emailSchema.optional().or(z.literal('')),
  website: z.string().url().optional().or(z.literal('')),
  mahallaArea: z.string().optional(),
})

export type FamilyInput = z.infer<typeof familySchema>
export type FamilyMemberInput = z.infer<typeof familyMemberSchema>
export type UserRegistrationInput = z.infer<typeof userRegistrationSchema>
export type MasjidInput = z.infer<typeof masjidSchema>
