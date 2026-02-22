import type { Meta, StoryObj } from '@storybook/react'
import { WorkflowModule } from './WorkflowModule'

const meta: Meta<typeof WorkflowModule> = {
  title: 'Workflow/Module',
  component: WorkflowModule,
  argTypes: {
    mode: {
      control: { type: 'radio' },
      options: ['create', 'edit', 'readonly'],
    },
  },
}

export default meta

type Story = StoryObj<typeof WorkflowModule>

export const FunctionA: Story = {
  args: { title: '功能 A', mode: 'create' },
}

export const FunctionB: Story = {
  args: { title: '功能 B', mode: 'edit' },
}

export const FunctionC: Story = {
  args: { title: '功能 C', mode: 'readonly' },
}
