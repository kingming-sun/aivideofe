import { create } from 'zustand'

type AuthState = {
  token: string | null
  setToken: (token: string | null) => void
}

function readToken(): string | null {
  try {
    const v = localStorage.getItem('token')
    return v || null
  } catch {
    return null
  }
}

function writeToken(token: string | null) {
  try {
    if (!token) localStorage.removeItem('token')
    else localStorage.setItem('token', token)
  } catch {
    return
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  token: readToken(),
  setToken: (token) => {
    writeToken(token)
    set({ token })
  },
}))
