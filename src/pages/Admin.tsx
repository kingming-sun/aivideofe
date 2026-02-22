import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { AppShell } from '@/components/AppShell'
import { apiFetch } from '@/utils/api'

type Merchant = {
  id: string
  name: string
  status: string
  created_at: string
}

type MerchantUser = {
  id: string
  email: string
  role: string
  merchant_id: string | null
  status: string
  created_at: string
}

export default function Admin() {
  const [merchantName, setMerchantName] = useState('示例商户')
  const [selectedMerchantId, setSelectedMerchantId] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState('merchant@example.com')
  const [userPassword, setUserPassword] = useState('merchant123456')
  const [logRunId, setLogRunId] = useState('')
  const [merchantDrafts, setMerchantDrafts] = useState<Record<string, { name: string; status: string }>>({})
  const [userDrafts, setUserDrafts] = useState<Record<string, { email: string; status: string; password: string }>>({})
  const qc = useQueryClient()

  const nodeConfigs = useQuery({
    queryKey: ['node-configs'],
    queryFn: () => apiFetch<Array<{
      id: string
      node_key: string
      provider: string
      api_base: string
      model_params: Record<string, unknown>
      queue_name?: string | null
      enabled: boolean
      created_at: string
      updated_at: string
    }>>('/api/workflow/nodes'),
  })

  const updateNode = useMutation({
    mutationFn: async (args: {
      node_key: string
      provider: string
      api_base: string
      api_key?: string | null
      model_params: Record<string, unknown>
      queue_name?: string | null
      enabled: boolean
    }) => {
      return apiFetch(`/api/workflow/nodes/${args.node_key}`, {
        method: 'PUT',
        body: JSON.stringify({
          provider: args.provider,
          api_base: args.api_base,
          api_key: args.api_key || null,
          model_params: args.model_params,
          queue_name: args.queue_name || null,
          enabled: args.enabled,
        }),
      })
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['node-configs'] })
    },
  })

  const nodeForms = useMemo(() => {
    return (nodeConfigs.data || []).map((c) => ({
      ...c,
      model_params_text: JSON.stringify(c.model_params || {}, null, 2),
      api_key: '',
    }))
  }, [nodeConfigs.data])

  const logs = useQuery({
    queryKey: ['node-logs', logRunId],
    queryFn: () => apiFetch<Array<{
      id: string
      run_id: string
      node_key: string
      status: string
      provider?: string | null
      input_snapshot: Record<string, unknown>
      output_snapshot: Record<string, unknown>
      error_message?: string | null
      created_at: string
    }>>(`/api/workflow/logs?run_id=${encodeURIComponent(logRunId)}`),
    enabled: !!logRunId,
  })

  const merchants = useQuery({
    queryKey: ['admin-merchants'],
    queryFn: () => apiFetch<Merchant[]>('/api/admin/merchants'),
  })

  const users = useQuery({
    queryKey: ['admin-merchant-users', selectedMerchantId],
    queryFn: () => apiFetch<MerchantUser[]>(`/api/admin/merchants/${selectedMerchantId}/users`),
    enabled: !!selectedMerchantId,
  })

  const createMerchant = useMutation({
    mutationFn: () => apiFetch<{ id: string; name: string }>(`/api/admin/merchants`, { method: 'POST', body: JSON.stringify({ name: merchantName }) }),
    onSuccess: async (m) => {
      setSelectedMerchantId(m.id)
      await qc.invalidateQueries({ queryKey: ['admin-merchants'] })
    },
  })

  const updateMerchant = useMutation({
    mutationFn: (args: { id: string; name: string; status: string }) =>
      apiFetch(`/api/admin/merchants/${args.id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: args.name, status: args.status }),
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['admin-merchants'] })
    },
  })

  const deleteMerchant = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/admin/merchants/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['admin-merchants'] })
      setSelectedMerchantId(null)
    },
  })

  const createUser = useMutation({
    mutationFn: () => {
      if (!selectedMerchantId) throw new Error('missing')
      return apiFetch(`/api/admin/merchants/${selectedMerchantId}/users`, {
        method: 'POST',
        body: JSON.stringify({ email: userEmail, password: userPassword }),
      })
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['admin-merchant-users', selectedMerchantId] })
    },
  })

  const updateUser = useMutation({
    mutationFn: (args: { merchantId: string; userId: string; email: string; status: string; password?: string }) =>
      apiFetch(`/api/admin/merchants/${args.merchantId}/users/${args.userId}`, {
        method: 'PUT',
        body: JSON.stringify({
          email: args.email,
          status: args.status,
          password: args.password || null,
        }),
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['admin-merchant-users', selectedMerchantId] })
    },
  })

  const deleteUser = useMutation({
    mutationFn: (args: { merchantId: string; userId: string }) =>
      apiFetch(`/api/admin/merchants/${args.merchantId}/users/${args.userId}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['admin-merchant-users', selectedMerchantId] })
    },
  })

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="text-lg font-semibold text-slate-900">管理后台</div>
          <div className="mt-1 text-sm text-slate-500">配置模型密钥、监控节点运行、管理商户账号</div>
        </div>

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 lg:col-span-7 space-y-4">
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="text-sm font-semibold text-slate-900">节点密钥与参数</div>
              <div className="mt-1 text-xs text-slate-500">Model Params 用于配置 endpoint、超时等参数，并参与节点缓存匹配</div>
              <div className="mt-4 space-y-4">
                {(nodeForms || []).map((node) => (
                  <div key={node.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="text-xs font-semibold text-slate-700">节点 {node.node_key}</div>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <label className="block">
                        <div className="text-xs text-slate-500">Provider</div>
                        <input
                          defaultValue={node.provider}
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          onBlur={(e) => (node.provider = e.target.value)}
                        />
                      </label>
                      <label className="block">
                        <div className="text-xs text-slate-500">API Base</div>
                        <input
                          defaultValue={node.api_base}
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          onBlur={(e) => (node.api_base = e.target.value)}
                        />
                      </label>
                      <label className="block">
                        <div className="text-xs text-slate-500">API Key</div>
                        <input
                          type="password"
                          placeholder="如需更新请填写"
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          onBlur={(e) => (node.api_key = e.target.value)}
                        />
                      </label>
                      <label className="block">
                        <div className="text-xs text-slate-500">Queue</div>
                        <input
                          defaultValue={node.queue_name || ''}
                          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          onBlur={(e) => (node.queue_name = e.target.value)}
                        />
                      </label>
                      <label className="block md:col-span-2">
                        <div className="text-xs text-slate-500">Model Params (JSON)</div>
                        <textarea
                          defaultValue={node.model_params_text}
                          className="mt-1 h-28 w-full rounded-lg border border-slate-200 p-3 text-sm"
                          onBlur={(e) => (node.model_params_text = e.target.value)}
                        />
                      </label>
                      <label className="flex items-center gap-2 text-xs text-slate-600">
                        <input
                          type="checkbox"
                          defaultChecked={node.enabled}
                          onChange={(e) => (node.enabled = e.target.checked)}
                        />
                        启用节点
                      </label>
                    </div>
                    <button
                      className="mt-3 rounded-lg bg-slate-900 px-3 py-2 text-xs text-white hover:bg-slate-800"
                      onClick={() => {
                        let params: Record<string, unknown> = {}
                        try {
                          params = JSON.parse(node.model_params_text || '{}')
                        } catch {
                          params = {}
                        }
                        updateNode.mutate({
                          node_key: node.node_key,
                          provider: node.provider,
                          api_base: node.api_base,
                          api_key: node.api_key || null,
                          model_params: params,
                          queue_name: node.queue_name || null,
                          enabled: node.enabled,
                        })
                      }}
                    >
                      保存配置
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="text-sm font-semibold text-slate-900">节点日志</div>
              <div className="mt-3 flex items-center gap-2">
                <input
                  value={logRunId}
                  onChange={(e) => setLogRunId(e.target.value)}
                  placeholder="输入 Run ID"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <button
                  className="rounded-lg bg-slate-900 px-3 py-2 text-xs text-white"
                  onClick={() => qc.invalidateQueries({ queryKey: ['node-logs', logRunId] })}
                >
                  刷新
                </button>
              </div>
              <div className="mt-4 space-y-3">
                {logs.data?.length ? (
                  logs.data.map((log) => (
                    <div key={log.id} className="rounded-xl border border-slate-100 p-3">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-semibold text-slate-700">节点 {log.node_key}</div>
                        <div className="text-xs text-slate-500">{log.status}</div>
                      </div>
                      {log.error_message ? <div className="mt-2 text-xs text-rose-500">{log.error_message}</div> : null}
                      <div className="mt-2 text-xs text-slate-500">{new Date(log.created_at).toLocaleString()}</div>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-slate-400">暂无日志</div>
                )}
              </div>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="text-sm font-semibold text-slate-900">商户管理</div>
              <div className="mt-3 space-y-4">
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="text-xs font-semibold text-slate-700">新建商户</div>
                  <div className="mt-3 flex gap-2">
                    <input
                      value={merchantName}
                      onChange={(e) => setMerchantName(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="商户名称"
                    />
                    <button
                      className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400 disabled:opacity-50"
                      disabled={createMerchant.isPending}
                      onClick={() => createMerchant.mutate()}
                    >
                      创建
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {(merchants.data || []).length ? (
                    (merchants.data || []).map((m) => {
                      const draft = merchantDrafts[m.id] || { name: m.name, status: m.status }
                      return (
                        <div key={m.id} className="rounded-xl border border-slate-200 p-4">
                          <div className="text-xs text-slate-400">ID：{m.id}</div>
                          <div className="mt-3 grid gap-2 md:grid-cols-2">
                            <input
                              value={draft.name}
                              onChange={(e) =>
                                setMerchantDrafts((prev) => ({ ...prev, [m.id]: { ...draft, name: e.target.value } }))
                              }
                              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            />
                            <select
                              value={draft.status}
                              onChange={(e) =>
                                setMerchantDrafts((prev) => ({ ...prev, [m.id]: { ...draft, status: e.target.value } }))
                              }
                              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            >
                              <option value="active">active</option>
                              <option value="inactive">inactive</option>
                            </select>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              className="rounded-lg bg-slate-900 px-3 py-2 text-xs text-white hover:bg-slate-800"
                              onClick={() => updateMerchant.mutate({ id: m.id, name: draft.name, status: draft.status })}
                            >
                              保存
                            </button>
                            <button
                              className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50"
                              onClick={() => setSelectedMerchantId(m.id)}
                            >
                              选择
                            </button>
                            <button
                              className="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600 hover:bg-rose-50"
                              onClick={() => deleteMerchant.mutate(m.id)}
                            >
                              删除
                            </button>
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <div className="text-xs text-slate-400">暂无商户</div>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="text-sm font-semibold text-slate-900">商户账号管理</div>
              <div className="mt-2 text-xs text-slate-500">先选择商户，再管理账号</div>
              <div className="mt-3 space-y-4">
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">当前商户：{selectedMerchantId || '-'}</div>
                  <div className="mt-3 grid gap-2">
                    <input
                      value={userEmail}
                      onChange={(e) => setUserEmail(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="商家邮箱"
                    />
                    <input
                      value={userPassword}
                      onChange={(e) => setUserPassword(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      placeholder="密码"
                    />
                    <button
                      className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                      disabled={!selectedMerchantId || createUser.isPending}
                      onClick={() => createUser.mutate()}
                    >
                      创建账号
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {(users.data || []).length ? (
                    (users.data || []).map((u) => {
                      const draft = userDrafts[u.id] || { email: u.email, status: u.status, password: '' }
                      return (
                        <div key={u.id} className="rounded-xl border border-slate-200 p-4">
                          <div className="text-xs text-slate-400">ID：{u.id}</div>
                          <div className="mt-3 grid gap-2">
                            <input
                              value={draft.email}
                              onChange={(e) =>
                                setUserDrafts((prev) => ({ ...prev, [u.id]: { ...draft, email: e.target.value } }))
                              }
                              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            />
                            <select
                              value={draft.status}
                              onChange={(e) =>
                                setUserDrafts((prev) => ({ ...prev, [u.id]: { ...draft, status: e.target.value } }))
                              }
                              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                            >
                              <option value="active">active</option>
                              <option value="inactive">inactive</option>
                            </select>
                            <input
                              value={draft.password}
                              onChange={(e) =>
                                setUserDrafts((prev) => ({ ...prev, [u.id]: { ...draft, password: e.target.value } }))
                              }
                              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                              placeholder="新密码（可空）"
                            />
                          </div>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              className="rounded-lg bg-slate-900 px-3 py-2 text-xs text-white hover:bg-slate-800"
                              onClick={() =>
                                selectedMerchantId &&
                                updateUser.mutate({
                                  merchantId: selectedMerchantId,
                                  userId: u.id,
                                  email: draft.email,
                                  status: draft.status,
                                  password: draft.password,
                                })
                              }
                            >
                              保存
                            </button>
                            <button
                              className="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600 hover:bg-rose-50"
                              onClick={() =>
                                selectedMerchantId && deleteUser.mutate({ merchantId: selectedMerchantId, userId: u.id })
                              }
                            >
                              删除
                            </button>
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <div className="text-xs text-slate-400">暂无账号</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
