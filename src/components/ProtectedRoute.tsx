import { Navigate } from 'react-router-dom'

import { useMe } from '@/hooks/useMe'
import { useAuthStore } from '@/store/useAuthStore'

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token)
  const me = useMe()

  if (!token) return <Navigate to="/auth" replace />
  if (me.isLoading) return <div className="p-6 text-sm text-zinc-400">加载中...</div>
  if (me.isError) return <Navigate to="/auth" replace />
  return <>{children}</>
}

export function RequireRole({ role, children }: { role: 'admin' | 'merchant'; children: React.ReactNode }) {
  const me = useMe()
  if (me.isLoading) return <div className="p-6 text-sm text-zinc-400">加载中...</div>
  if (me.isError) return <Navigate to="/auth" replace />
  if (me.data?.role !== role) return <Navigate to="/app" replace />
  return <>{children}</>
}
