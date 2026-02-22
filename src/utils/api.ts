import { useAuthStore } from '@/store/useAuthStore'

export type ApiError = {
  status: number
  detail: unknown
}

const apiBase = import.meta.env.VITE_API_BASE || ''

function buildApiUrl(path: string) {
  if (!apiBase || path.startsWith('http')) return path
  const normalizedBase = apiBase.replace(/\/$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${normalizedBase}${normalizedPath}`
}

async function parseJsonSafe(res: Response) {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = useAuthStore.getState().token
  const headers = new Headers(init?.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (!headers.has('Content-Type') && init?.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(buildApiUrl(path), {
    ...init,
    headers,
  })

  if (!res.ok) {
    const detail = await parseJsonSafe(res)
    const err: ApiError = { status: res.status, detail }
    throw err
  }

  const data = await parseJsonSafe(res)
  return data as T
}
