import * as Yup from 'yup';
import { CONCERN_SUBJECTS } from '../config/constants';
import type { ConcernSubject } from '../types/models';

const validSubjects = CONCERN_SUBJECTS.map((item) => item.value) as ConcernSubject[];

export const studentLoginSchema = Yup.object({
  identifier: Yup.string()
    .trim()
    .required('Registration number is required'),
  password: Yup.string()
    .trim()
    .required('Password is required'),
});

export const adminLoginSchema = Yup.object({
  identifier: Yup.string()
    .trim()
    .matches(/^\d{10}$/, 'Enter a valid 10-digit mobile number')
    .required('Mobile number is required'),
  password: Yup.string()
    .trim()
    .required('Password is required'),
});

export const createConcernSchema = Yup.object({
  subject: Yup.mixed<ConcernSubject>()
    .oneOf(validSubjects, 'Please select a valid subject')
    .required('Subject is required'),
  complaint: Yup.string()
    .trim()
    .min(5, 'Please describe your concern in at least 5 characters')
    .required('Description is required'),
});

export const editConcernSchema = Yup.object({
  newConcern: Yup.string()
    .trim()
    .min(5, 'Please describe your concern in at least 5 characters')
    .required('Concern cannot be empty'),
});

export const changePasswordSchema = Yup.object({
  oldPassword: Yup.string()
    .trim()
    .required('Current password is required'),
  newPassword: Yup.string()
    .trim()
    .min(6, 'New password must be at least 6 characters')
    .required('New password is required'),
  confirmPassword: Yup.string()
    .trim()
    .oneOf([Yup.ref('newPassword')], 'Passwords do not match')
    .required('Please confirm your new password'),
});

export const createNoticeSchema = Yup.object({
  notice: Yup.string()
    .trim()
    .min(3, 'Notice cannot be too short')
    .required('Notice content is required'),
});

export const mealRatingSchema = Yup.object({
  rating: Yup.number()
    .integer('Rating must be a whole number')
    .min(1, 'Select at least 1 star')
    .max(5, 'Maximum rating is 5 stars')
    .required('Rating is required'),
  comment: Yup.string().trim().max(300, 'Comment must be under 300 characters'),
});
