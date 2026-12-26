import { CONCERN_SUBJECT_LABELS } from '../config/constants';
import type { ConcernStatus, ConcernSubject, MealType } from '../types/models';

export function formatCurrencyINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  try {
    return `₹${safe.toLocaleString('en-IN')}`;
  } catch {
    return `₹${safe}`;
  }
}

export function formatDate(isoDate?: string | Date): string {
  if (!isoDate) return '';
  const d = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(isoDate?: string | Date): string {
  if (!isoDate) return '';
  const d = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  if (Number.isNaN(d.getTime())) return '';
  const datePart = d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} · ${timePart}`;
}

export function formatRelativeDate(isoDate?: string): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(date);
}

export function formatTime24To12(hhmm?: string): string {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr} ${period}`;
}

export function formatSubjectLabel(subject: ConcernSubject | string): string {
  if (subject in CONCERN_SUBJECT_LABELS) {
    return CONCERN_SUBJECT_LABELS[subject as ConcernSubject];
  }
  return subject ? subject.charAt(0).toUpperCase() + subject.slice(1) : 'General';
}

export function formatStatusLabel(status: ConcernStatus): string {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'forwarded':
      return 'Forwarded';
    case 'resolved':
      return 'Resolved';
    case 'rejected':
      return 'Rejected';
  }
}

export function formatMealTypeLabel(type: MealType): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

export function getInitials(name?: string): string {
  if (!name?.trim()) return 'AP';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
