/** The 25 administrative districts of Sri Lanka. */
export const DISTRICTS = [
  'Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya',
  'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi', 'Mannar',
  'Vavuniya', 'Mullaitivu', 'Batticaloa', 'Ampara', 'Trincomalee',
  'Kurunegala', 'Puttalam', 'Anuradhapura', 'Polonnaruwa', 'Badulla',
  'Monaragala', 'Ratnapura', 'Kegalle',
] as const;

export const JOB_DEFAULT_DAYS = 30;

/**
 * Version of the Terms of Use + Privacy Policy that new sign-ups accept (stored on each user).
 * Keep in step with LEGAL.version in frontend/src/lib/legal.ts.
 */
export const TERMS_VERSION = '2026-12-01';

/** Normalise a Sri Lankan mobile number to 94XXXXXXXXX (format used by SMS/WhatsApp APIs). */
export function normaliseLkPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (/^94\d{9}$/.test(digits)) return digits;
  if (/^0\d{9}$/.test(digits)) return '94' + digits.slice(1);
  if (/^7\d{8}$/.test(digits)) return '94' + digits;
  return null;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9඀-෿஀-௿]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/**
 * Paid "featured" listings. Off for now: posting is free for everyone and no payment screens show.
 * Set FEATURED_ENABLED=true (with the PayHere keys) to bring featured listings back.
 */
export const featuredEnabled = () => process.env.FEATURED_ENABLED === 'true';
