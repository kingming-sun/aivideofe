import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { Alert, Button, Form, Input, InputNumber, Pagination, Select, Steps, Switch, Tooltip, message, Modal, Tag, Skeleton, Upload, Radio } from 'antd'
import { CheckCircleOutlined, CopyOutlined, DeleteOutlined, EditOutlined, ExportOutlined, PlusOutlined, LeftOutlined, RightOutlined, SaveOutlined, ReloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

import { AppShell } from '@/components/AppShell'
import { apiFetch } from '@/utils/api'
import { VirtualTable } from '@/components/VirtualTable'
import styles from './PipelineDetail.module.css'

type Pipeline = {
  id: string
  name: string
  category: string
  created_at: string
}

type WorkflowItem = {
  id: string
  function_key: string
  name: string
  model: string
  mode: string
  count: number
  enabled: boolean
  status: string
  created_at: string
  updated_at: string
}

type WorkflowList = {
  items: WorkflowItem[]
  total: number
}

type WorkflowFormValues = {
  name: string
  model: string
  mode: string
  count: number
  enabled: boolean
}

const defaultValues: WorkflowFormValues = {
  name: '',
  model: '',
  mode: '',
  count: 1,
  enabled: true,
}

export default function PipelineDetail() {
  const { pipelineId } = useParams()
  const qc = useQueryClient()
  const { t } = useTranslation()
  const [activeFunction, setActiveFunction] = useState<'function-a' | 'function-b' | 'function-c' | 'function-d'>('function-a')
  const [currentStep, setCurrentStep] = useState(0)
  const [selectedItem, setSelectedItem] = useState<WorkflowItem | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, WorkflowFormValues>>({
    'function-a': defaultValues,
    'function-b': defaultValues,
    'function-c': defaultValues,
    'function-d': defaultValues,
  })
  const [page, setPage] = useState(1)
  const [form] = Form.useForm<WorkflowFormValues>()

  const pipeline = useQuery({
    queryKey: ['pipeline', pipelineId],
    queryFn: () => apiFetch<Pipeline>(`/api/pipelines/${pipelineId}`),
    enabled: !!pipelineId,
  })

  const functions = useMemo(
    () => [
      { key: 'function-a', title: t('workflow.functionA.title') },
      { key: 'function-b', title: t('workflow.functionB.title') },
      { key: 'function-c', title: t('workflow.functionC.title') },
      { key: 'function-d', title: t('workflow.functionD.title') },
    ],
    [t],
  )

  const steps = useMemo(
    () => [
      { title: t('workflow.steps.base') },
      { title: t('workflow.steps.input') },
      { title: t('workflow.steps.output') },
    ],
    [t],
  )

  const workflowFetch = async <T,>(url: string, init?: RequestInit) => {
    const res = await apiFetch<{ code: number; msg: string; data: T }>(url, init)
    if (res.code !== 0) throw new Error(res.msg || 'error')
    return res.data
  }

  const listKey = ['workflow-items', activeFunction, page]

  const listQuery = useQuery({
    queryKey: listKey,
    queryFn: () => workflowFetch<WorkflowList>(`/api/workflow/${activeFunction}?page=${page}&size=20`),
  })

  const createMutation = useMutation({
    mutationFn: (payload: WorkflowFormValues) =>
      workflowFetch<WorkflowItem>(`/api/workflow/${activeFunction}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: async (item) => {
      qc.setQueryData<WorkflowList | undefined>(listKey, (old) => {
        if (!old) return old
        if (page !== 1) return old
        return { ...old, items: [item, ...old.items], total: old.total + 1 }
      })
      await qc.invalidateQueries({ queryKey: ['workflow-items', activeFunction] })
    },
  })

  const updateMutation = useMutation({
    mutationFn: (payload: WorkflowFormValues) =>
      workflowFetch<WorkflowItem>(`/api/workflow/${activeFunction}/${selectedItem?.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: async (item) => {
      qc.setQueryData<WorkflowList | undefined>(listKey, (old) => {
        if (!old) return old
        return { ...old, items: old.items.map((it) => (it.id === item.id ? item : it)) }
      })
      await qc.invalidateQueries({ queryKey: ['workflow-items', activeFunction] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      workflowFetch<{ deleted: boolean }>(`/api/workflow/${activeFunction}/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: async () => {
      qc.setQueryData<WorkflowList | undefined>(listKey, (old) => {
        if (!old || !selectedItem) return old
        return { ...old, items: old.items.filter((it) => it.id !== selectedItem.id), total: Math.max(0, old.total - 1) }
      })
      await qc.invalidateQueries({ queryKey: ['workflow-items', activeFunction] })
    },
  })

  const showSuccess = () => {
    message.open({
      content: t('workflow.toast.success'),
      duration: 3,
      icon: <CheckCircleOutlined style={{ color: '#16A34A' }} />,
    })
  }

  const handleError = (err: unknown) => {
    const msg = err instanceof Error ? err.message : t('workflow.toast.error')
    setErrorMsg(msg)
  }

  const applyDraft = (key: string) => {
    const values = drafts[key] || defaultValues
    form.setFieldsValue(values)
  }

  const handleNew = () => {
    setSelectedItem(null)
    form.setFieldsValue(defaultValues)
    setDrafts((prev) => ({ ...prev, [activeFunction]: defaultValues }))
  }

  const handleSwitchFunction = (key: 'function-a' | 'function-b' | 'function-c' | 'function-d') => {
    setActiveFunction(key)
    setSelectedItem(null)
    setErrorMsg(null)
    setCurrentStep(0)
    setPage(1)
    applyDraft(key)
  }

  const handleSave = async () => {
    setErrorMsg(null)
    try {
      const values = await form.validateFields()
      const payload: WorkflowFormValues = {
        name: values.name || `draft-${Date.now()}`,
        model: values.model,
        mode: values.mode,
        count: values.count,
        enabled: values.enabled,
      }
      if (selectedItem) {
        await updateMutation.mutateAsync(payload)
      } else {
        await createMutation.mutateAsync(payload)
      }
      showSuccess()
    } catch (err) {
      handleError(err)
    }
  }

  const handleReset = () => {
    form.setFieldsValue(defaultValues)
    setDrafts((prev) => ({ ...prev, [activeFunction]: defaultValues }))
  }

  const handleCopy = async () => {
    if (!selectedItem) return
    const payload = {
      name: `${selectedItem.name}-副本`,
      model: selectedItem.model,
      mode: selectedItem.mode,
      count: selectedItem.count,
      enabled: selectedItem.enabled,
    }
    try {
      await createMutation.mutateAsync(payload)
      showSuccess()
    } catch (err) {
      handleError(err)
    }
  }

  const handleDelete = () => {
    if (!selectedItem) return
    Modal.confirm({
      title: t('workflow.actions.delete'),
      content: selectedItem.name,
      onOk: async () => {
        try {
          await deleteMutation.mutateAsync(selectedItem.id)
          setSelectedItem(null)
          showSuccess()
        } catch (err) {
          handleError(err)
        }
      },
    })
  }

  const handleExport = () => {
    if (!selectedItem) return
    const blob = new Blob([JSON.stringify(selectedItem, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${selectedItem.name}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const columns = [
    { title: t('workflow.form.name'), dataIndex: 'name', key: 'name', width: 140 },
    { title: t('workflow.form.model'), dataIndex: 'model', key: 'model', width: 120 },
    { title: t('workflow.form.mode'), dataIndex: 'mode', key: 'mode', width: 90 },
    { title: t('workflow.form.count'), dataIndex: 'count', key: 'count', width: 70 },
    {
      title: t('workflow.list.status'),
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (value: string) => <Tag color={value === 'ready' ? 'green' : 'default'}>{value}</Tag>,
    },
    { title: t('workflow.list.updated'), dataIndex: 'updated_at', key: 'updated_at', width: 160 },
  ]

  const tableData = (listQuery.data?.items || []).map((item) => ({
    ...item,
    key: item.id,
  }))

  const handleValuesChange = (_: WorkflowFormValues, all: WorkflowFormValues) => {
    setDrafts((prev) => ({ ...prev, [activeFunction]: all }))
  }

  const renderFormFields = () => {
    if (activeFunction === 'function-a') {
      return (
        <>
          <Form.Item label={t('workflow.form.name')} name="name" rules={[{ required: true, message: t('workflow.form.required') }]}>
            <Input placeholder={t('workflow.form.select')} data-testid="form-name" />
          </Form.Item>
          <Form.Item label={t('workflow.form.model')} name="model" rules={[{ required: true, message: t('workflow.form.required') }]}>
            <Input placeholder="Psychology Pro" data-testid="form-model" />
          </Form.Item>
          <Form.Item label="心理画像" name="persona">
            <Input.TextArea rows={4} placeholder="输入心理画像描述..." />
          </Form.Item>
          <Form.Item label={t('workflow.form.mode')} name="mode" rules={[{ required: true, message: t('workflow.form.required') }]}>
            <Select placeholder={t('workflow.form.select')} data-testid="form-mode">
              <Select.Option value="fast">Fast</Select.Option>
              <Select.Option value="quality">Quality</Select.Option>
              <Select.Option value="creative">Creative</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item label={t('workflow.form.count')} name="count" rules={[{ required: true, message: t('workflow.form.required') }]}>
            <InputNumber min={1} max={999} className="w-full" data-testid="form-count" />
          </Form.Item>
          <Form.Item label={t('workflow.form.enabled')} name="enabled" valuePropName="checked">
            <Switch data-testid="form-enabled" />
          </Form.Item>
        </>
      )
    }

    if (activeFunction === 'function-b') {
      return (
        <>
          <Form.Item label="反推模式" name="reverseMode">
            <Radio.Group>
              <Radio.Button value="video">视频反推</Radio.Button>
              <Radio.Button value="image">图片反推</Radio.Button>
            </Radio.Group>
          </Form.Item>
          <Form.Item label="上传素材" name="asset">
            <Upload.Dragger>
              <div className="text-xs text-slate-500">点击或拖拽上传文件</div>
            </Upload.Dragger>
          </Form.Item>
          <Form.Item label={t('workflow.form.name')} name="name" rules={[{ required: true, message: t('workflow.form.required') }]}>
            <Input placeholder={t('workflow.form.select')} data-testid="form-name" />
          </Form.Item>
          <Form.Item label={t('workflow.form.model')} name="model" rules={[{ required: true, message: t('workflow.form.required') }]}>
            <Input placeholder="Gemini Reverse" data-testid="form-model" />
          </Form.Item>
          <Form.Item label="提示词" name="prompt">
            <Input.TextArea rows={4} placeholder="请输入提示词" />
          </Form.Item>
          <Form.Item label={t('workflow.form.mode')} name="mode" rules={[{ required: true, message: t('workflow.form.required') }]}>
            <Select placeholder={t('workflow.form.select')} data-testid="form-mode">
              <Select.Option value="fast">Fast</Select.Option>
              <Select.Option value="quality">Quality</Select.Option>
              <Select.Option value="creative">Creative</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item label={t('workflow.form.count')} name="count" rules={[{ required: true, message: t('workflow.form.required') }]}>
            <InputNumber min={1} max={999} className="w-full" data-testid="form-count" />
          </Form.Item>
          <Form.Item label={t('workflow.form.enabled')} name="enabled" valuePropName="checked">
            <Switch data-testid="form-enabled" />
          </Form.Item>
        </>
      )
    }

    if (activeFunction === 'function-c') {
      return (
        <>
          <Form.Item label={t('workflow.form.name')} name="name" rules={[{ required: true, message: t('workflow.form.required') }]}>
            <Input placeholder={t('workflow.form.select')} data-testid="form-name" />
          </Form.Item>
          <Form.Item label={t('workflow.form.model')} name="model" rules={[{ required: true, message: t('workflow.form.required') }]}>
            <Input placeholder="Sora2" data-testid="form-model" />
          </Form.Item>
          <Form.Item label="尺寸" name="size">
            <Radio.Group>
              <Radio.Button value="16:9">横屏 16:9</Radio.Button>
              <Radio.Button value="9:16">竖屏 9:16</Radio.Button>
            </Radio.Group>
          </Form.Item>
          <Form.Item label="时长/帧率" name="duration">
            <InputNumber min={1} max={30} className="w-full" />
          </Form.Item>
          <Form.Item label={t('workflow.form.mode')} name="mode" rules={[{ required: true, message: t('workflow.form.required') }]}>
            <Select placeholder={t('workflow.form.select')} data-testid="form-mode">
              <Select.Option value="fast">Fast</Select.Option>
              <Select.Option value="quality">Quality</Select.Option>
              <Select.Option value="creative">Creative</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item label={t('workflow.form.count')} name="count" rules={[{ required: true, message: t('workflow.form.required') }]}>
            <InputNumber min={1} max={999} className="w-full" data-testid="form-count" />
          </Form.Item>
          <Form.Item label={t('workflow.form.enabled')} name="enabled" valuePropName="checked">
            <Switch data-testid="form-enabled" />
          </Form.Item>
        </>
      )
    }

    return (
      <>
        <Form.Item label={t('workflow.form.name')} name="name" rules={[{ required: true, message: t('workflow.form.required') }]}>
          <Input placeholder={t('workflow.form.select')} data-testid="form-name" />
        </Form.Item>
        <Form.Item label={t('workflow.form.model')} name="model" rules={[{ required: true, message: t('workflow.form.required') }]}>
          <Input placeholder="Nano Banana" data-testid="form-model" />
        </Form.Item>
        <Form.Item label="分辨率" name="resolution">
          <Radio.Group>
            <Radio.Button value="1k">1K</Radio.Button>
            <Radio.Button value="2k">2K</Radio.Button>
            <Radio.Button value="4k">4K</Radio.Button>
          </Radio.Group>
        </Form.Item>
        <Form.Item label="输出比例" name="ratio">
          <Select placeholder="1:1">
            <Select.Option value="1:1">1:1</Select.Option>
            <Select.Option value="4:3">4:3</Select.Option>
            <Select.Option value="16:9">16:9</Select.Option>
          </Select>
        </Form.Item>
        <Form.Item label={t('workflow.form.mode')} name="mode" rules={[{ required: true, message: t('workflow.form.required') }]}>
          <Select placeholder={t('workflow.form.select')} data-testid="form-mode">
            <Select.Option value="fast">Fast</Select.Option>
            <Select.Option value="quality">Quality</Select.Option>
            <Select.Option value="creative">Creative</Select.Option>
          </Select>
        </Form.Item>
        <Form.Item label={t('workflow.form.count')} name="count" rules={[{ required: true, message: t('workflow.form.required') }]}>
          <InputNumber min={1} max={999} className="w-full" data-testid="form-count" />
        </Form.Item>
        <Form.Item label={t('workflow.form.enabled')} name="enabled" valuePropName="checked">
          <Switch data-testid="form-enabled" />
        </Form.Item>
      </>
    )
  }

  return (
    <AppShell hideSidebar fullWidth>
      <div className={styles.page}>
        <div className="mx-auto w-full px-6 py-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="text-lg font-semibold text-slate-900">{pipeline.data?.name || '工作流'}</div>
              <div className="text-xs text-slate-500">Workflow Studio</div>
            </div>
            <div className={styles.pill}>NeoBund 风格</div>
          </div>

          <div className={styles.layout}>
            <div className={`${styles.card} ${styles.sidebar}`}>
              <div className={styles.sectionTitle}>{t('workflow.sidebar.title')}</div>
              <div className={styles.stepWrap}>
                {functions.map((fn) => (
                  <Button
                    key={fn.key}
                    type={activeFunction === fn.key ? 'primary' : 'default'}
                    block
                    className="mb-2"
                    data-testid={`function-${fn.key}`}
                    onClick={() => handleSwitchFunction(fn.key as typeof activeFunction)}
                  >
                    {fn.title}
                  </Button>
                ))}
                <Steps direction="vertical" current={currentStep} items={steps} className="mt-4" />
              </div>
            </div>

            <div className={`${styles.card} ${styles.formArea}`}>
              <div className="flex items-center justify-between">
                <div className={styles.sectionTitle}>{t('workflow.form.title')}</div>
                <div className={styles.toolbar}>
                  <Tooltip title={t('workflow.actions.new')}>
                    <Button icon={<PlusOutlined />} onClick={handleNew} data-testid="action-new" />
                  </Tooltip>
                  <Tooltip title={t('workflow.actions.edit')}>
                    <Button icon={<EditOutlined />} disabled={!selectedItem} onClick={() => selectedItem && form.setFieldsValue(selectedItem)} data-testid="action-edit" />
                  </Tooltip>
                  <Tooltip title={t('workflow.actions.delete')}>
                    <Button danger icon={<DeleteOutlined />} disabled={!selectedItem} onClick={handleDelete} data-testid="action-delete" />
                  </Tooltip>
                  <Tooltip title={t('workflow.actions.copy')}>
                    <Button icon={<CopyOutlined />} disabled={!selectedItem} onClick={handleCopy} data-testid="action-copy" />
                  </Tooltip>
                  <Tooltip title={t('workflow.actions.export')}>
                    <Button icon={<ExportOutlined />} disabled={!selectedItem} onClick={handleExport} data-testid="action-export" />
                  </Tooltip>
                </div>
              </div>

              {errorMsg ? <Alert className="mt-3" message={errorMsg} type="error" showIcon /> : null}

              <Form
                form={form}
                layout="vertical"
                initialValues={drafts[activeFunction]}
                onValuesChange={handleValuesChange}
                className="mt-4"
              >
                {renderFormFields()}
              </Form>

              <div className={styles.formFooter}>
                <div className="text-xs text-slate-500">{t('workflow.form.required')}</div>
                <div className={styles.formButtons}>
                  <Button icon={<ReloadOutlined />} onClick={handleReset} data-testid="action-reset">
                    {t('workflow.actions.reset')}
                  </Button>
                  <Button icon={<LeftOutlined />} disabled={currentStep === 0} onClick={() => setCurrentStep((s) => Math.max(0, s - 1))} data-testid="action-prev">
                    {t('workflow.actions.prev')}
                  </Button>
                  <Button icon={<RightOutlined />} disabled={currentStep === 2} onClick={() => setCurrentStep((s) => Math.min(2, s + 1))} data-testid="action-next">
                    {t('workflow.actions.next')}
                  </Button>
                  <Button type="primary" icon={<SaveOutlined />} loading={createMutation.isPending || updateMutation.isPending} onClick={handleSave} data-testid="action-save">
                    {t('workflow.actions.save')}
                  </Button>
                  <Button type="primary" icon={<CheckCircleOutlined />} loading={createMutation.isPending || updateMutation.isPending} onClick={handleSave} data-testid="action-finish">
                    {t('workflow.actions.finish')}
                  </Button>
                </div>
              </div>
            </div>

            <div className={`${styles.card} ${styles.preview}`}>
              <div className="flex items-center justify-between">
                <div className={styles.sectionTitle}>{t('workflow.preview.title')}</div>
                <Pagination current={page} pageSize={20} total={listQuery.data?.total || 0} onChange={(p) => setPage(p)} size="small" />
              </div>
              <div className="mt-3">
                {listQuery.isLoading ? (
                  <Skeleton active paragraph={{ rows: 6 }} />
                ) : tableData.length ? (
                  <div className={styles.tableWrap}>
                    <VirtualTable
                      columns={columns}
                      dataSource={tableData}
                      height={360}
                      onRow={(record) => ({
                        'data-testid': `row-${record.id}`,
                        onClick: () => {
                          setSelectedItem(record)
                          form.setFieldsValue({
                            name: record.name,
                            model: record.model,
                            mode: record.mode,
                            count: record.count,
                            enabled: record.enabled,
                          })
                        },
                      })}
                    />
                  </div>
                ) : (
                  <div className={styles.previewEmpty}>
                    <div>{t('workflow.preview.empty')}</div>
                    <div className="text-xs">{t('workflow.preview.placeholder')}</div>
                  </div>
                )}
                {listQuery.isFetching ? <Skeleton active paragraph={{ rows: 4 }} className="mt-3" /> : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
