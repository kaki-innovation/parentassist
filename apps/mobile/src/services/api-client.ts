const API_BASE = process.env['EXPO_PUBLIC_API_URL'] ?? 'http://localhost:3001/v1';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit,
  accessToken: string,
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...options.headers,
    },
  });

  const json = (await response.json()) as T;

  // 402 and 503 are expected application states — let the caller handle them
  if (!response.ok && response.status !== 402 && response.status !== 503) {
    throw new Error(`API ${response.status}: ${path}`);
  }

  return json;
}

export function apiPost<T>(
  path: string,
  body: unknown,
  accessToken: string,
): Promise<T> {
  return apiFetch<T>(
    path,
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
    accessToken,
  );
}

export function apiGet<T>(path: string, accessToken: string): Promise<T> {
  return apiFetch<T>(path, { method: 'GET' }, accessToken);
}

export function apiPut<T>(
  path: string,
  body: unknown,
  accessToken: string,
): Promise<T> {
  return apiFetch<T>(
    path,
    {
      method: 'PUT',
      body: JSON.stringify(body),
    },
    accessToken,
  );
}
