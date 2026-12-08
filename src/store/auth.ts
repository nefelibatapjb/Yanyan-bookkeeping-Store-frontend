import {create} from 'zustand'

interface AuthState {
    token: string | null
    nickname: string | null
    permissions: string[]
    setAuth: (token: string, nickname: string, permissions: string[]) => void
    logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
    token: localStorage.getItem('token') || null,
    nickname: localStorage.getItem('nickname') || null,
    permissions: JSON.parse(localStorage.getItem('permissions') || '[]'),
    setAuth: (token, nickname, permissions) => {
        localStorage.setItem('token', token)
        localStorage.setItem('nickname', nickname)
        localStorage.setItem('permissions', JSON.stringify(permissions))
        set({token, nickname, permissions})
    },
    logout: () => {
        localStorage.removeItem('token')
        localStorage.removeItem('nickname')
        localStorage.removeItem('permissions')
        set({token: null, nickname: null, permissions: []})
    },
}))