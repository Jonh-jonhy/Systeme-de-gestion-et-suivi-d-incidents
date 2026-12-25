import {api, setToken, clearToken} from '@/api/client'
import {User} from '@/types/user'

export const fetchMe = () => api<User>('/api/auth/me');

export async function login(login: string, password: string): Promise<User> {
    const data = await api<{token: string}>('/api/auth/login', {
        method: 'POST',
        body: {login, password},
        auth: false
    })
    console.log('LOGIN DATA :', JSON.stringify(data));
    await setToken(data.token)
    return fetchMe();
}

export const logout = clearToken;