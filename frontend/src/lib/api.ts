export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const TOKEN_KEY = 'loons_seek_token';
/** Name used before the rename to Loons Seek; read once and moved so nobody is signed out. */
const OLD_TOKEN_KEY = 'rassa_token';
function migrateToken() {
  const old = window.localStorage.getItem(OLD_TOKEN_KEY);
  if (old && !window.localStorage.getItem(TOKEN_KEY)) window.localStorage.setItem(TOKEN_KEY, old);
  if (old) window.localStorage.removeItem(OLD_TOKEN_KEY);
}

export const tokenStore = {
  get: () => {
    if (typeof window === 'undefined') return null;
    migrateToken();
    return window.localStorage.getItem(TOKEN_KEY);
  },
  set: (t: string) => window.localStorage.setItem(TOKEN_KEY, t),
  clear: () => window.localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Small fetch wrapper: adds the JWT, JSON-encodes bodies and surfaces API error messages. */
export async function api<T = any>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = tokenStore.get();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let body = init.body;
  if (init.json !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(init.json);
  }
  const res = await fetch(`${API_URL}/api${path}`, { ...init, headers, body, cache: 'no-store' });
  if (!res.ok) {
    let message = res.statusText;
    try {
      const data = await res.json();
      message = Array.isArray(data.message) ? data.message[0] : data.message || message;
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, message);
  }
  const type = res.headers.get('content-type') || '';
  return (type.includes('application/json') ? res.json() : res.text()) as Promise<T>;
}

/** Download a protected file (e.g. a CV) with the user's token. */
export async function downloadFile(path: string, filename = 'cv') {
  const res = await fetch(`${API_URL}/api${path}`, { headers: { Authorization: `Bearer ${tokenStore.get()}` } });
  if (!res.ok) throw new ApiError(res.status, 'Download failed');
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const assetUrl = (path?: string | null) => (path ? `${API_URL}${path}` : undefined);

/** Server-side fetch for public data (SEO pages). Cached for 60 seconds, then refreshed in the background. */
export async function serverApi<T = any>(path: string, revalidate = 60): Promise<T | null> {
  try {
    const res = await fetch(`${process.env.API_INTERNAL_URL || API_URL}/api${path}`, { next: { revalidate } });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

// ---------- Shared types ----------
export type Role = 'SEEKER' | 'EMPLOYER' | 'ADMIN';
export type Lang = 'EN' | 'SI' | 'TA';
export type JobType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'TEMPORARY';
export type WorkMode = 'ONSITE' | 'HYBRID' | 'REMOTE';

export interface Category { id: string; slug: string; nameEn: string; nameSi: string; nameTa: string; icon?: string; jobCount?: number }
export interface CompanyLite { id: string; name: string; slug: string; logoUrl?: string | null; verified: boolean; industry?: string | null; about?: string | null; website?: string | null; size?: string | null; district?: string | null }
export interface Job {
  id: string; title: string; description: string; requirements?: string | null;
  district: string; city?: string | null; type: JobType; workMode: WorkMode;
  salaryMin?: number | null; salaryMax?: number | null; showSalary: boolean;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CLOSED'; rejectReason?: string | null;
  featured: boolean; featuredUntil?: string | null; views: number; expiresAt: string; createdAt: string;
  categoryId: string; category?: Category; company?: CompanyLite;
  applied?: boolean; saved?: boolean; isOwner?: boolean; expired?: boolean; applicationCount?: number;
}
export interface Paged<T> { items: T[]; total: number; page: number; pages: number }
export interface User { id: string; email: string; name: string; role: Role; phone?: string | null; language: Lang; company?: CompanyLite | null }
