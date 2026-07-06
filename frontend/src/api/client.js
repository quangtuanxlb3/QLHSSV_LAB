export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

export async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': options.role || 'admin',
      ...(options.userId ? { 'x-user-id': options.userId } : {}),
      ...(options.headers || {})
    }
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    throw new Error(typeof payload === 'string' ? payload : payload.message || 'Yêu cầu thất bại');
  }
  return payload;
}
