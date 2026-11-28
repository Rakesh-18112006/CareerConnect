import { z } from 'zod';
import { CAMPUS_CONFIGS, RGUKTCampus, EngineeringBranch } from '../../../shared/types';

export const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters'),
    email: z
      .string()
      .email('Please enter a valid email address')
      .toLowerCase()
      .trim(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must contain at least one letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    campus: z.enum(
      ['RGUKT Nuzvid', 'RGUKT RK Valley', 'RGUKT Srikakulam', 'RGUKT Ongole'],
      { errorMap: () => ({ message: 'Please select a valid RGUKT campus' }) }
    ),
    branch: z.enum(['ECE', 'CSE', 'EEE', 'ME', 'CE', 'CHE', 'MME'], {
      errorMap: () => ({ message: 'Please select a valid academic branch' }),
    }),
    academicLevel: z.enum(['PUC', 'B.Tech'], {
      errorMap: () => ({ message: 'Academic level must be PUC or B.Tech' }),
    }),
    currentYear: z.enum(
      ['PUC-1', 'PUC-2', 'B.Tech-1', 'B.Tech-2', 'B.Tech-3', 'B.Tech-4'],
      { errorMap: () => ({ message: 'Please select your current academic year' }) }
    ),
    currentSemester: z.enum(['Sem-1', 'Sem-2'], {
      errorMap: () => ({ message: 'Please select your current semester' }),
    }),
    studentId: z
      .string({ required_error: 'Student ID Number is required' })
      .trim()
      .toUpperCase()
      .regex(/^[NRSO]\d{5,12}$/, 'Please enter a valid RGUKT Student ID Number (e.g. N200145 or N2010012345)'),
    skills: z.array(z.string()).optional().default([]),
    interests: z.array(z.string()).optional().default([]),
  })
  .superRefine((data, ctx) => {
    // 1. Verify that the branch is actually offered at the selected RGUKT campus
    const campusConfig = CAMPUS_CONFIGS[data.campus as RGUKTCampus];
    if (campusConfig && !campusConfig.allowedBranches.includes(data.branch as EngineeringBranch)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['branch'],
        message: `${data.branch} is not offered at ${data.campus}. Available branches: ${campusConfig.allowedBranches.join(', ')}`,
      });
    }

    // 2. Verify academic level matches current year
    if (data.academicLevel === 'PUC' && !['PUC-1', 'PUC-2'].includes(data.currentYear)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['currentYear'],
        message: 'PUC students can only be in PUC-1 or PUC-2',
      });
    }

    if (
      data.academicLevel === 'B.Tech' &&
      !['B.Tech-1', 'B.Tech-2', 'B.Tech-3', 'B.Tech-4'].includes(data.currentYear)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['currentYear'],
        message: 'B.Tech students can only be in B.Tech-1, B.Tech-2, B.Tech-3, or B.Tech-4',
      });
    }
  });

export const verifyEmailOTPSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  otp: z.string().length(6, 'OTP must be exactly 6 digits').regex(/^\d+$/, 'OTP must contain numbers only'),
});

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address').toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
});

export const verifyLoginOTPSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  otp: z.string().length(6, 'OTP must be exactly 6 digits').regex(/^\d+$/, 'OTP must contain numbers only'),
});

export const resendOTPSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  type: z.enum(['email_verification', 'login_otp', 'otp_only_login', 'password_reset']),
});

export const emailOnlySchema = z.object({
  email: z.string().email('Please enter a valid email address').toLowerCase().trim(),
});

export const resetPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address').toLowerCase().trim(),
  otp: z.string().length(6, 'OTP must be exactly 6 digits').regex(/^\d+$/, 'OTP must contain numbers only'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).optional(),
  profilePhoto: z.string().optional(),
  gender: z.enum(['Male', 'Female', 'Other', 'Prefer not to say']).optional(),
  dateOfBirth: z.string().optional(),
  state: z.string().optional(),
  district: z.string().optional(),
  permanentAddress: z.string().optional(),
  collegeName: z.string().optional(),
  university: z.string().optional(),
  course: z.string().optional(),
  currentYear: z.enum(['PUC-1', 'PUC-2', 'B.Tech-1', 'B.Tech-2', 'B.Tech-3', 'B.Tech-4']).optional(),
  currentSemester: z.enum(['Sem-1', 'Sem-2']).optional(),
  admissionYear: z.number().int().min(2000).max(2100).optional(),
  backlogs: z.number().int().min(0).max(50).optional(),
  academicAchievements: z.array(z.string()).optional(),
  category: z.enum(['General', 'OBC', 'SC', 'ST', 'EWS']).optional(),
  subcategory: z.string().optional(),
  annualFamilyIncome: z.number().min(0).optional(),
  disabilityStatus: z.enum(['None', 'PwD', 'Prefer not to say']).optional(),
  domicileState: z.string().optional(),
  skills: z.array(z.string()).optional(),
  interests: z.array(z.string()).optional(),
  careerGoal: z.string().optional(),
  cgpa: z.number().min(0).max(10).optional(),
  phone: z.string().optional(),
  linkedinUrl: z.string().url().or(z.literal('')).optional(),
  githubUrl: z.string().url().or(z.literal('')).optional(),
  portfolioUrl: z.string().url().or(z.literal('')).optional(),
});

