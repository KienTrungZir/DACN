export type UserRole =
  | 'SUPER_ADMIN'
  | 'SCHOOL_ADMIN'
  | 'TEACHER'
  | 'SCHOOL_NURSE'
  | 'PARENT'
  | 'STUDENT';

export interface SemesterInfo {
  id: string;
  academicYearId: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface AcademicYearInfo {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  semesters: SemesterInfo[];
}

export interface SchoolInfo {
  id: string;
  code: string;
  name: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  logoUrl?: string | null;
  status?: string;
  settings?: Record<string, any> | null;
}

export interface ProfileData {
  id: string;
  phone: string;
  email?: string | null;
  fullName: string;
  avatarUrl?: string | null;
  currentRole: UserRole;
  currentSchool: SchoolInfo | null;
  currentAcademicYear: AcademicYearInfo | null;
  teacherProfile?: {
    id: string;
    teacherCode: string;
    specialtySubject?: string | null;
    qualification?: string | null;
    homeroomClasses: Array<{ id: string; name: string; gradeLevel: number; roomNumber?: string | null }>;
    assignments: Array<{
      id: string;
      class: { id: string; name: string; gradeLevel: number };
      subject: { id: string; name: string; code: string };
    }>;
  } | null;
  studentProfile?: {
    id: string;
    studentCode: string;
    fullName: string;
    currentClass?: {
      id: string;
      name: string;
      gradeLevel: number;
      roomNumber?: string | null;
      homeroomTeacher?: { user: { id: string; fullName: string; phone: string } } | null;
    } | null;
  } | null;
  children?: Array<{
    id: string;
    studentCode: string;
    fullName: string;
    relationship: string;
    currentClass?: {
      id: string;
      name: string;
      gradeLevel: number;
      roomNumber?: string | null;
      homeroomTeacher?: { user: { id: string; fullName: string; phone: string } } | null;
    } | null;
  }>;
}

export function getApiBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('localexplorerai.site')) {
    return 'https://api-classo.localexplorerai.site/api/v1';
  }
  return 'http://localhost:4100/api/v1';
}

export function getWsBaseUrl(): string {
  const api = getApiBaseUrl();
  return api.replace(/\/api\/v1\/?$/, '');
}

const TOKEN_STORAGE_KEY = 'classo_access_token';
const USER_STORAGE_KEY = 'classo_auth_user';

export const SEEDED_ROLE_ACCOUNTS: Record<
  Exclude<UserRole, 'SUPER_ADMIN'>,
  { phone: string; password: string; label: string; defaultPath: string }
> = {
  SCHOOL_ADMIN: {
    phone: '0900000002',
    password: 'Password@123',
    label: 'BGH / Quản trị trường',
    defaultPath: '/admin',
  },
  TEACHER: {
    phone: '0900000003',
    password: 'Password@123',
    label: 'Giáo viên (GVCN & Bộ môn)',
    defaultPath: '/teacher/attendance',
  },
  SCHOOL_NURSE: {
    phone: '0900000006',
    password: 'Password@123',
    label: 'Y tế trường (Duyệt thuốc & Dinh dưỡng)',
    defaultPath: '/teacher/medications',
  },
  PARENT: {
    phone: '0900000004',
    password: 'Password@123',
    label: 'Phụ huynh học sinh',
    defaultPath: '/parent',
  },
  STUDENT: {
    phone: '0900000005',
    password: 'Password@123',
    label: 'Học sinh',
    defaultPath: '/student',
  },
};

export function getDefaultPathForRole(role?: UserRole | null): string {
  switch (role) {
    case 'SUPER_ADMIN':
    case 'SCHOOL_ADMIN':
      return '/admin';
    case 'TEACHER':
      return '/teacher/attendance';
    case 'SCHOOL_NURSE':
      return '/teacher/medications';
    case 'PARENT':
      return '/parent';
    case 'STUDENT':
      return '/student';
    default:
      return '/login';
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): {
  id: string;
  phone: string;
  fullName: string;
  currentRole: UserRole;
  currentSchool?: SchoolInfo | null;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredSession(token: string, user?: any) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  if (user) {
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  }
  window.dispatchEvent(new Event('classo:auth-changed'));
}

export function clearStoredSession() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
  window.dispatchEvent(new Event('classo:auth-changed'));
}

export async function loginWithCredentials(phone: string, password: string) {
  let res: Response;
  try {
    res = await fetch(`${getApiBaseUrl()}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: phone.trim(), password }),
    });
  } catch {
    throw new Error(
      'Không kết nối được Backend API (localhost:4100). Vui lòng bật Docker PostgreSQL/Redis và chạy Backend.',
    );
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.data?.accessToken) {
    throw new Error(json?.message || 'Số điện thoại hoặc mật khẩu không chính xác');
  }

  setStoredSession(json.data.accessToken, json.data.user);
  return json.data as {
    accessToken: string;
    user: {
      id: string;
      phone: string;
      fullName: string;
      currentRole: UserRole;
      currentSchool: SchoolInfo;
    };
  };
}

export async function switchSeededRoleSession(
  role: Exclude<UserRole, 'SUPER_ADMIN'>,
): Promise<string> {
  const acc = SEEDED_ROLE_ACCOUNTS[role];
  await loginWithCredentials(acc.phone, acc.password);
  return acc.defaultPath;
}

export async function apiFetchWithAuth(path: string, init: RequestInit = {}): Promise<Response> {
  const token = getStoredToken();
  if (!token) {
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/login?next=${next}`;
    }
    throw new Error('Phiên đăng nhập chưa xác thực. Vui lòng đăng nhập.');
  }

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${getApiBaseUrl()}${path}`, { ...init, headers });
  } catch {
    throw new Error(
      'Không thể kết nối tới máy chủ Backend (http://localhost:4100). Hãy kiểm tra Docker & NestJS server.',
    );
  }

  if (res.status === 401 && typeof window !== 'undefined') {
    clearStoredSession();
    if (!window.location.pathname.startsWith('/login')) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/login?next=${next}`;
    }
    throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }

  return res;
}

export async function apiJson<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await apiFetchWithAuth(path, { ...init, headers });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = Array.isArray(json?.message)
      ? json.message.join(', ')
      : json?.message || `Yêu cầu thất bại (HTTP ${res.status})`;
    throw new Error(msg);
  }
  return (json && typeof json === 'object' && 'data' in json ? json.data : json) as T;
}

export async function fetchCurrentProfile(): Promise<ProfileData> {
  return apiJson<ProfileData>('/auth/me');
}

export function computeRankFromAverage(avg: number | null): {
  rank: string;
  badgeClass: string;
} {
  if (avg === null || Number.isNaN(avg)) {
    return { rank: 'Chưa xếp loại', badgeClass: 'bg-slate-100 text-slate-600' };
  }
  if (avg >= 8.0) {
    return { rank: 'Giỏi', badgeClass: 'bg-emerald-100 text-emerald-700' };
  }
  if (avg >= 6.5) {
    return { rank: 'Khá', badgeClass: 'bg-blue-100 text-blue-700' };
  }
  if (avg >= 5.0) {
    return { rank: 'Trung bình', badgeClass: 'bg-amber-100 text-amber-700' };
  }
  return { rank: 'Yếu', badgeClass: 'bg-rose-100 text-rose-700' };
}
