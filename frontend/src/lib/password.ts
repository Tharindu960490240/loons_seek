/**
 * Password strength scoring. Mirrors backend/src/common/password.ts so the meter
 * and the server always agree on what is acceptable.
 */
const COMMON = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwerty123', 'qwertyuiop',
  '11111111', '00000000', 'iloveyou', 'abc12345', 'admin123', 'welcome1', 'letmein1', 'sunshine', 'football',
  'srilanka', 'srilanka1', 'srilanka123', 'colombo1', 'colombo123', 'lanka123', 'kandy123', 'abcd1234',
  'passw0rd', 'p@ssw0rd', 'qwerty12', '1q2w3e4r', 'zaq12wsx', 'monkey12', 'dragon12', 'master12',
]);

export type StrengthLevel = 0 | 1 | 2 | 3 | 4;

export interface Strength {
  score: StrengthLevel;
  valid: boolean;
  rules: { key: 'length' | 'case' | 'number' | 'symbol' | 'personal'; ok: boolean }[];
}

export function checkPassword(pw: string, ctx: { email?: string; name?: string } = {}): Strength {
  const lower = pw.toLowerCase();
  const hasLower = /[a-z]/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  const hasNumber = /\d/.test(pw);
  const hasSymbol = /[^A-Za-z0-9]/.test(pw);
  const classes = [hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;

  const emailName = ctx.email?.split('@')[0]?.toLowerCase();
  const nameParts = (ctx.name ?? '').toLowerCase().split(/\s+/).filter((p) => p.length >= 4);
  const personal =
    COMMON.has(lower) ||
    /^(.)\1+$/.test(pw) ||
    (!!emailName && emailName.length >= 4 && lower.includes(emailName)) ||
    nameParts.some((p) => lower.includes(p));

  const valid = pw.length >= 8 && pw.length <= 100 && !personal && (classes >= 3 || pw.length >= 14);

  let score = 0;
  if (pw.length >= 8) score++;
  if (classes >= 3) score++;
  if (pw.length >= 12) score++;
  if (pw.length >= 16 || (classes === 4 && pw.length >= 10)) score++;
  if (!valid) score = Math.min(score, 1);
  if (!pw) score = 0;

  return {
    score: score as StrengthLevel,
    valid,
    rules: [
      { key: 'length', ok: pw.length >= 8 },
      { key: 'case', ok: hasLower && hasUpper },
      { key: 'number', ok: hasNumber },
      { key: 'symbol', ok: hasSymbol },
      { key: 'personal', ok: !!pw && !personal },
    ],
  };
}

export const STRENGTH_COLORS = ['#E11D48', '#F97316', '#F59E0B', '#0EA5E9', '#059669'];
