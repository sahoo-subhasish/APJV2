import type { ConcernSubject, DayOfWeek } from '../types/models';

export const MESS_DAILY_RATE = 113;

export const CONCERN_SUBJECTS: ReadonlyArray<{
  value: ConcernSubject;
  label: string;
}> = [
  { value: 'electricity', label: 'Electricity' },
  { value: 'mess', label: 'Mess' },
  { value: 'antiragging', label: 'Anti-ragging' },
  { value: 'plumbing', label: 'Plumbing' },
  { value: 'hygiene', label: 'Hygiene' },
  { value: 'sports', label: 'Sports' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'antidrug', label: 'Anti-drug' },
];

export const CONCERN_SUBJECT_LABELS: Record<ConcernSubject, string> = {
  electricity: 'Electricity',
  mess: 'Mess',
  antiragging: 'Anti-ragging',
  plumbing: 'Plumbing',
  hygiene: 'Hygiene',
  sports: 'Sports',
  cultural: 'Cultural',
  antidrug: 'Anti-drug',
};

export const DAYS_OF_WEEK: ReadonlyArray<{
  full: DayOfWeek;
  short: string;
}> = [
  { full: 'Monday', short: 'Mon' },
  { full: 'Tuesday', short: 'Tue' },
  { full: 'Wednesday', short: 'Wed' },
  { full: 'Thursday', short: 'Thu' },
  { full: 'Friday', short: 'Fri' },
  { full: 'Saturday', short: 'Sat' },
  { full: 'Sunday', short: 'Sun' },
];

export const STORAGE_KEYS = {
  THEME_MODE: '@apj/theme_mode',
  USER_ROLE: '@apj/user_role',
  KEYCHAIN_SERVICE: 'com.apjv2.auth',
  LAST_VIBRATED_NOTIFICATION_ID: '@apj/last_notif_id',
} as const;

export const VIBRATION_PATTERN_THREE_PULSE = [0, 200, 140, 200, 140, 200] as const;

export const DEVELOPER_CREDIT = {
  name: 'Subhasish Sahoo',
  linkedinUrl: 'https://www.linkedin.com/in/subhasish-sahoo-35433137a/',
} as const;

/**
 * Temporary placeholder rules as requested by the project owner.
 * Replace with official APJ Hall of Residency rules once provided.
 */
export const HOSTEL_RULES_PLACEHOLDER: ReadonlyArray<{
  id: string;
  title: string;
  points: ReadonlyArray<string>;
}> = [
  {
    id: 'discipline',
    title: 'General Discipline',
    points: [
      'Placeholder: Residents are expected to maintain decorum and respect fellow students and staff at all times.',
      'Placeholder: Ragging in any form is strictly prohibited and punishable as per university and UGC guidelines.',
      'Placeholder: Possession or consumption of prohibited substances inside hostel premises is strictly banned.',
    ],
  },
  {
    id: 'timings',
    title: 'Entry & Attendance Timings',
    points: [
      'Placeholder: Residents must update their Hostel Presence status before leaving the campus overnight.',
      'Placeholder: Late entry outside approved hours requires prior intimation to the warden.',
    ],
  },
  {
    id: 'mess',
    title: 'Mess Guidelines',
    points: [
      'Placeholder: Scan the active meal QR during the official serving window to record meal attendance.',
      'Placeholder: Daily mess charges are calculated per active day based on scanned meal records.',
      'Placeholder: Help reduce food wastage and maintain cleanliness in the dining hall.',
    ],
  },
  {
    id: 'rooms',
    title: 'Rooms & Maintenance',
    points: [
      'Placeholder: Report electricity, plumbing, or hygiene issues promptly through the My Concerns section.',
      'Placeholder: Switch off fans, lights, and appliances before leaving the room.',
    ],
  },
];
