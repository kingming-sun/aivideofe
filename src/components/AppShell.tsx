import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'

import { useMe } from '@/hooks/useMe'
import { useAuthStore } from '@/store/useAuthStore'
import { cn } from '@/lib/utils'

export function AppShell({ children, hideSidebar = false, fullWidth = false }: { children: React.ReactNode; hideSidebar?: boolean; fullWidth?: boolean }) {
  const me = useMe()
  const setToken = useAuthStore((s) => s.setToken)
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(148,163,184,0.25)_0,_rgba(241,245,249,0.95)_60%)]">
        <header className={`mx-auto px-6 pt-8 ${fullWidth ? 'max-w-none' : 'max-w-6xl'}`}>
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-indigo-500 px-6 py-4 text-white">
              <Link to="/app" className="flex flex-col">
                <div className="text-lg font-semibold">AI Agent</div>
                <div className="text-xs opacity-90">基于大模型的电商视频工作流</div>
              </Link>
              <div className="flex items-center gap-3">
                <div className="hidden text-xs opacity-90 md:block">{me.data?.email || ''}</div>
                <button
                  className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/25"
                  onClick={() => {
                    setToken(null)
                    navigate('/auth')
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  退出
                </button>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-6 bg-slate-50 px-6 py-6">
              {hideSidebar ? null : (
                <aside className="col-span-12 md:col-span-3">
                  <nav className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
                    <NavLink
                      to="/app"
                      end
                      className={({ isActive }) =>
                        cn(
                          'block rounded-xl px-3 py-2 text-sm transition',
                          isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                        )
                      }
                    >
                      工作流控制台
                    </NavLink>
                    {me.data?.role === 'admin' ? (
                      <NavLink
                        to="/admin"
                        className={({ isActive }) =>
                          cn(
                            'mt-1 block rounded-xl px-3 py-2 text-sm transition',
                            isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                          )
                        }
                      >
                        管理后台
                      </NavLink>
                    ) : null}
                  </nav>
                </aside>
              )}

              <main className={`col-span-12 ${hideSidebar ? '' : 'md:col-span-9'}`}>{children}</main>
            </div>
          </div>
        </header>
      </div>
    </div>
  )
}
