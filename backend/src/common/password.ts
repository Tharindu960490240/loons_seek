/**
 * Password strength rules. The frontend uses the same rules (frontend/src/lib/password.ts)
 * to show the strength meter, and the API enforces them so they can't be bypassed.
 */
const COMMON = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwerty123', 'qwertyuiop',
  '11111111', '00000000', 'iloveyou', 'abc12345', 'admin123', 'welcome1', 'letmein1', 'sunshine', 'football',
  'srilanka', 'srilanka1', 'srilanka123', 'colombo1', 'colombo123', 'lanka123', 'kandy123', 'abcd1234',
  'passw0rd', 'p@ssw0rd', 'qwerty12', '1q2w3e4r', 'zaq12wsx', 'monkey12', 'dragon12', 'master12',
]);

export function passwordProblem(password: string, context: { email?: string; name?: string } = {}): string | null {
  const pw = password ?? '';
  const lower = pw.toLowerCase();
  if (pw.length < 8) return 'Password must be at least 8 characters';
  if (pw.length > 100) return 'Password is too long';
  if (COMMON.has(lower)) return 'This password is too common. Choose something harder to guess';
  if (/^(.)\1+$/.test(pw)) return 'Password cannot be one repeated character';

  const emailName = context.email?.split('@')[0]?.toLowerCase();
  if (emailName && emailName.length >= 4 && lower.includes(emailName)) return 'Password should not contain your email address';
  const nameParts = (context.name ?? '').toLowerCase().split(/\s+/).filter((p) => p.length >= 4);
  if (nameParts.some((p) => lower.includes(p))) return 'Password should not contain your name';

  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  // Long passphrases are fine with fewer character types
  if (pw.length < 14 && classes < 3) return 'Use at least 3 of: lowercase, uppercase, numbers, symbols (or 14+ characters)';
  return null;
}
