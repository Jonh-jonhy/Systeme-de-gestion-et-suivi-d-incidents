import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const DATABASE = 'iusjc';
const TOKEN_KEY = 'auth_token';

export class ApiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export const getToken = () => SecureStore.getItemAsync(TOKEN_KEY);
export const setToken = (token: string) => SecureStore.setItemAsync(TOKEN_KEY, token);
export const clearToken = () => SecureStore.deleteItemAsync(TOKEN_KEY);

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn;
};

type Options = { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown; auth?: boolean };

export async function api<T>(path: string, { method = 'GET', body, auth = true }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Odoo-Database': DATABASE,
  };
  if (auth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('network_error', 'Impossible de joindre le serveur.', 0);
  }

  if (res.status === 401 && auth) {
    await clearToken();
    onUnauthorized?.();
  }

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    throw new ApiError('invalid_response', 'Réponse inattendue du serveur.', res.status);
  }

  if (!res.ok || !json.success) {
    throw new ApiError(json?.error?.code ?? 'unknown', json?.error?.message ?? 'Erreur inconnue.', res.status);
  }
  return json.data as T;
}