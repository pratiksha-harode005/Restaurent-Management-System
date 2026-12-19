// Base API Client Configuration (Connected to Django + Neon Postgres API with frontend-first fallback)
const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const requestWithFallback = async (method, url, body, fallbackResponse, extraHeaders = {}, timeoutMs = 15000) => {
  const normalizedPath = url.startsWith('/api') ? url.slice(4) : url;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${BASE_URL}${normalizedPath}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...extraHeaders },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ok: false,
        data,
        status: res.status,
        error: data?.error || data?.detail || res.statusText || 'Request failed'
      };
    }
    return { ok: true, data, status: res.status };
  } catch (err) {
    return {
      ...fallbackResponse,
      ok: false,
      fallback: true,
      error: err?.name === 'AbortError' ? 'Request timed out. Please try again.' : undefined
    };
  } finally {
    clearTimeout(timer);
  }
};

export const apiClient = {
  get: async (url, headers = {}) => requestWithFallback('GET', url, undefined, { data: null, status: 0 }, headers),
  post: async (url, body = {}, headers = {}) => requestWithFallback('POST', url, body, { data: body, status: 0 }, headers),
  put: async (url, body = {}, headers = {}) => requestWithFallback('PUT', url, body, { data: body, status: 0 }, headers),
  patch: async (url, body = {}, headers = {}) => requestWithFallback('PATCH', url, body, { data: body, status: 0 }, headers),
  delete: async (url, headers = {}) => requestWithFallback('DELETE', url, undefined, { status: 0 }, headers)
};

export default apiClient;
