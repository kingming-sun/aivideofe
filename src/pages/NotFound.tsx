import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(148,163,184,0.25)_0,_rgba(241,245,249,0.95)_60%)]">
        <div className="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-6">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="text-lg font-semibold">页面不存在</div>
            <div className="mt-2 text-sm text-slate-500">返回首页继续操作</div>
            <Link to="/app" className="mt-5 inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm text-white">
              返回
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
