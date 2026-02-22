import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { apiFetch } from '@/utils/api'
import { useAuthStore } from '@/store/useAuthStore'

export default function Auth() {
  const [email, setEmail] = useState('admin@example.com')
  const [password, setPassword] = useState('admin123456')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const setToken = useAuthStore((s) => s.setToken)
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(148,163,184,0.25)_0,_rgba(241,245,249,0.95)_60%)]">
        <div className="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-6">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="bg-indigo-500 px-6 py-5 text-white">
              <div className="text-lg font-semibold">AI Agent</div>
              <div className="mt-1 text-xs opacity-90">登录后进入工作流控制台</div>
            </div>
            <div className="px-6 py-6">
              <div className="text-sm font-semibold">账号登录</div>
              <div className="mt-1 text-xs text-slate-500">使用管理员创建的账号进入系统</div>

              <div className="mt-5 space-y-3">
                <label className="block">
                  <div className="text-xs text-slate-500">邮箱</div>
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
                    placeholder="merchant@example.com"
                  />
                </label>
                <label className="block">
                  <div className="text-xs text-slate-500">密码</div>
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type="password"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
                  />
                </label>
              </div>

              {error ? <div className="mt-3 text-xs text-rose-500">{error}</div> : null}

              <button
                className="mt-5 w-full rounded-xl bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:opacity-50"
                disabled={loading}
                onClick={async () => {
                  setError(null)
                  setLoading(true)
                  try {
                    const res = await apiFetch<{ access_token: string }>(`/api/auth/login`, {
                      method: 'POST',
                      body: JSON.stringify({ email, password }),
                    })
                    setToken(res.access_token)
                    navigate('/app')
                  } catch {
                    setError('登录失败，请检查账号或密码')
                  } finally {
                    setLoading(false)
                  }
                }}
              >
                登录
              </button>

              <div className="mt-4 text-xs text-slate-400">默认管理员：admin@example.com / admin123456</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
