export const DISTRICTS = [
  'Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya',
  'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi', 'Mannar',
  'Vavuniya', 'Mullaitivu', 'Batticaloa', 'Ampara', 'Trincomalee',
  'Kurunegala', 'Puttalam', 'Anuradhapura', 'Polonnaruwa', 'Badulla',
  'Monaragala', 'Ratnapura', 'Kegalle',
];

export const JOB_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'TEMPORARY'] as const;
export const WORK_MODES = ['ONSITE', 'HYBRID', 'REMOTE'] as const;

export function formatLkr(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return String(n);
}

export function salaryText(min?: number | null, max?: number | null) {
  if (!min && !max) return null;
  if (min && max) return `Rs. ${formatLkr(min)} – ${formatLkr(max)}`;
  return `Rs. ${formatLkr((min || max)!)}${min ? '+' : ''}`;
}

export function timeAgo(date: string, t: (k: string, v?: Record<string, string | number>) => string) {
  const s = (Date.now() - new Date(date).getTime()) / 1000;
  if (s < 3600) return t('time.minutes', { n: Math.max(1, Math.floor(s / 60)) });
  if (s < 86400) return t('time.hours', { n: Math.floor(s / 3600) });
  return t('time.days', { n: Math.floor(s / 86400) });
}

export const initials = (name: string) =>
  name.split(/\s+/).filter((w) => /^\p{L}/u.test(w)).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
