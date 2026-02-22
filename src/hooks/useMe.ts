import { useQuery } from '@tanstack/react-query'

import { apiFetch } from '@/utils/api'
import { useAuthStore } from '@/store/useAuthStore'

export type Me = {
  id: string
  email: string
  role: 'admin' | 'merchant'
  merchant_id: string | null
}

export function useMe() {
  const token = useAuthStore((s) => s.token)
  return useQuery({
    queryKey: ['me', token],
    queryFn: () => apiFetch<Me>('/api/auth/me'),
    enabled: !!token,
    retry: false,
  })
}
