export function getApiBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('localexplorerai.site')) {
    return 'https://api-classo.localexplorerai.site/api/v1';
  }
  return 'http://localhost:4100/api/v1';
}

const TOKEN_STORAGE_KEY = 'classo_access_token';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

/** Đăng nhập nhanh bằng tài khoản BGH mẫu nếu phiên hiện tại chưa có token */
export async function ensureAdminToken(): Promise<string> {
  const existing = getStoredToken();
  if (existing) return existing;

  const res = await fetch(`${getApiBaseUrl()}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '0900000002', password: 'Password@123' }),
  });

  if (!res.ok) {
    throw new Error('Không thể kết nối Backend để xác thực BGH');
  }

  const json = await res.json();
  const token = json?.data?.accessToken;
  if (!token) {
    throw new Error('Phản hồi đăng nhập thiếu accessToken');
  }
  setStoredToken(token);
  return token;
}

export async function apiFetchWithAuth(path: string, init: RequestInit = {}): Promise<Response> {
  let token = await ensureAdminToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  let res = await fetch(`${getApiBaseUrl()}${path}`, { ...init, headers });

  // Nếu token hết hạn hoặc DB vừa reset -> đăng nhập lại 1 lần
  if (res.status === 401 && typeof window !== 'undefined') {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    token = await ensureAdminToken();
    headers.set('Authorization', `Bearer ${token}`);
    res = await fetch(`${getApiBaseUrl()}${path}`, { ...init, headers });
  }

  return res;
}
