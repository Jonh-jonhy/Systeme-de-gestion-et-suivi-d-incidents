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

const GENERIC_ERROR_MESSAGE = 'Une erreur est survenue. Réessaie.';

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
  } catch (error) {
    console.error(`[API] ${method} ${path} — échec réseau`, error);
    throw new ApiError('network_error', GENERIC_ERROR_MESSAGE, 0);
  }

  if (res.status === 401 && auth) {
    await clearToken();
    onUnauthorized?.();
  }

  let json: any = null;
  try {
    json = await res.json();
  } catch (error) {
    console.error(`[API] ${method} ${path} — réponse non JSON (HTTP ${res.status})`, error);
    throw new ApiError('invalid_response', GENERIC_ERROR_MESSAGE, res.status);
  }

  if (!res.ok || !json?.success) {
    const code = json?.error?.code ?? 'unknown';
    const message = json?.error?.message ?? 'Erreur inconnue.';
    if (res.status >= 500) {
      console.error(`[API] ${method} ${path} — erreur serveur (HTTP ${res.status})`, { code, message });
      throw new ApiError(code, GENERIC_ERROR_MESSAGE, res.status);
    }
    console.warn(`[API] ${method} ${path} — requête refusée (HTTP ${res.status})`, { code, message });
    throw new ApiError(code, message, res.status);
  }
  return json.data as T;
}