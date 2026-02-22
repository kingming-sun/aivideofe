import { useEffect, useMemo } from 'react'
import { Alert, Button, Form, Input, InputNumber, Select, Steps, Switch, Tag } from 'antd'
import { CheckCircleOutlined, CopyOutlined, DeleteOutlined, EditOutlined, ExportOutlined, PlusOutlined, LeftOutlined, RightOutlined, SaveOutlined, ReloadOutlined } from '@ant-design/icons'

import styles from '@/pages/PipelineDetail.module.css'

type Mode = 'create' | 'edit' | 'readonly'

type Props = {
  title: string
  mode: Mode
}

const defaultValues = {
  name: '',
  model: '',
  mode: '',
  count: 1,
  enabled: true,
}

export function WorkflowModule({ title, mode }: Props) {
  const [form] = Form.useForm()
  const disabled = mode === 'readonly'
  const values = useMemo(
    () =>
      mode === 'edit'
        ? { name: `${title}-示例`, model: 'Model-X', mode: 'quality', count: 2, enabled: true }
        : defaultValues,
    [mode, title],
  )

  useEffect(() => {
    form.setFieldsValue(values)
  }, [form, values])

  return (
    <div className={styles.layout}>
      <div className={`${styles.card} ${styles.sidebar}`}>
        <div className={styles.sectionTitle}>工作流节点</div>
        <div className={styles.stepWrap}>
          <Button type="primary" block className="mb-2">
            {title}
          </Button>
          <Steps direction="vertical" current={1} items={[{ title: '基础信息' }, { title: '输入设置' }, { title: '输出预览' }]} className="mt-4" />
        </div>
      </div>

      <div className={`${styles.card} ${styles.formArea}`}>
        <div className="flex items-center justify-between">
          <div className={styles.sectionTitle}>参数配置</div>
          <div className={styles.toolbar}>
            <Button icon={<PlusOutlined />} disabled={disabled} />
            <Button icon={<EditOutlined />} disabled={disabled} />
            <Button danger icon={<DeleteOutlined />} disabled={disabled} />
            <Button icon={<CopyOutlined />} disabled={disabled} />
            <Button icon={<ExportOutlined />} />
          </div>
        </div>

        {mode === 'readonly' ? <Alert className="mt-3" message="只读模式" type="info" showIcon /> : null}

        <Form form={form} layout="vertical" initialValues={values} className="mt-4">
          <Form.Item label="名称" name="name">
            <Input disabled={disabled} />
          </Form.Item>
          <Form.Item label="模型" name="model">
            <Input disabled={disabled} />
          </Form.Item>
          <Form.Item label="模式" name="mode">
            <Select disabled={disabled}>
              <Select.Option value="fast">Fast</Select.Option>
              <Select.Option value="quality">Quality</Select.Option>
              <Select.Option value="creative">Creative</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item label="数量" name="count">
            <InputNumber min={1} max={999} className="w-full" disabled={disabled} />
          </Form.Item>
          <Form.Item label="启用" name="enabled" valuePropName="checked">
            <Switch disabled={disabled} />
          </Form.Item>
        </Form>

        <div className={styles.formFooter}>
          <div className="text-xs text-slate-500">必填</div>
          <div className={styles.formButtons}>
            <Button icon={<ReloadOutlined />} disabled={disabled}>
              重置
            </Button>
            <Button icon={<LeftOutlined />} disabled={disabled}>
              上一步
            </Button>
            <Button icon={<RightOutlined />} disabled={disabled}>
              下一步
            </Button>
            <Button type="primary" icon={<SaveOutlined />} disabled={disabled}>
              保存
            </Button>
            <Button type="primary" icon={<CheckCircleOutlined />} disabled={disabled}>
              完成
            </Button>
          </div>
        </div>
      </div>

      <div className={`${styles.card} ${styles.preview}`}>
        <div className="flex items-center justify-between">
          <div className={styles.sectionTitle}>实时预览</div>
          <Tag color="green">ready</Tag>
        </div>
        <div className="mt-3">
          <div className={styles.previewItem}>
            <div className="text-xs font-semibold text-slate-700">{title}</div>
            <div className="mt-2 text-xs text-slate-500">示例结果预览区域</div>
          </div>
        </div>
      </div>
    </div>
  )
}
