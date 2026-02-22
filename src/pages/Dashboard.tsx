import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'

import { apiFetch } from '@/utils/api'
import { AppShell } from '@/components/AppShell'
import { useMe } from '@/hooks/useMe'

type Pipeline = {
  id: string
  name: string
  category: string
  created_at: string
}

const categories = ['电商视频'] as const

export default function Dashboard() {
  const me = useMe()
  const qc = useQueryClient()
  const pipelines = useQuery({
    queryKey: ['pipelines'],
    queryFn: () => apiFetch<Pipeline[]>('/api/pipelines'),
    enabled: me.data?.role === 'merchant',
  })

  const createPipeline = useMutation({
    mutationFn: (body: { name: string; category: string }) =>
      apiFetch<Pipeline>('/api/pipelines', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['pipelines'] })
    },
  })

  const del = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/pipelines/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['pipelines'] })
    },
  })

  return (
    <AppShell>
      {me.data?.role !== 'merchant' ? (
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="text-sm font-semibold text-slate-900">该账号为管理员</div>
          <div className="mt-1 text-sm text-slate-500">管理员不参与内容创作，请进入管理后台完成配置。</div>
          <Link
            to="/admin"
            className="mt-4 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-800"
          >
            打开管理后台
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-semibold text-slate-900">工作流控制台</div>
              <div className="text-sm text-slate-500">每条工作流可独立配置与执行</div>
            </div>
            <button
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400 disabled:opacity-50"
              disabled={createPipeline.isPending}
              onClick={() => {
                const name = `工作流-${new Date().toISOString().slice(11, 19).replace(/:/g, '')}`
                createPipeline.mutate({ name, category: categories[0] })
              }}
            >
              <Plus className="h-4 w-4" />
              新建工作流
            </button>
          </div>

          <div className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="grid grid-cols-12 gap-2 border-b border-slate-100 px-4 py-3 text-xs text-slate-500">
              <div className="col-span-5">名称</div>
              <div className="col-span-3">类型</div>
              <div className="col-span-3">创建时间</div>
              <div className="col-span-1 text-right">操作</div>
            </div>
            {pipelines.isLoading ? (
              <div className="px-4 py-6 text-sm text-slate-500">加载中...</div>
            ) : pipelines.data?.length ? (
              <div className="divide-y divide-slate-100">
                {pipelines.data.map((p) => (
                  <div key={p.id} className="grid grid-cols-12 items-center gap-2 px-4 py-3">
                    <div className="col-span-5">
                      <Link to={`/app/pipelines/${p.id}`} className="text-sm font-medium text-slate-900 hover:underline">
                        {p.name}
                      </Link>
                      <div className="mt-1 text-xs text-slate-400">{p.id}</div>
                    </div>
                    <div className="col-span-3 text-sm text-slate-600">{p.category}</div>
                    <div className="col-span-3 text-sm text-slate-500">{new Date(p.created_at).toLocaleString()}</div>
                    <div className="col-span-1 flex justify-end">
                      <button
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        onClick={() => del.mutate(p.id)}
                        title="删除"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-4 py-10 text-center text-sm text-slate-500">暂无工作流，点击右上角新建</div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  )
}
