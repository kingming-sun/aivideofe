import { Table } from 'antd'
import VirtualList from 'rc-virtual-list'
import type { TableProps } from 'antd'
import type { ColumnsType } from 'antd/lib/table'
import type { ReactNode, Ref } from 'react'

type Props<T> = TableProps<T> & { height?: number }

export function VirtualTable<T extends { key: string }>(props: Props<T>) {
  const { columns = [], dataSource = [], height = 360, onRow, ...rest } = props
  const cols = columns as ColumnsType<T>

  const renderVirtualList = (rawData: readonly T[], info: { scrollbarSize: number; ref: Ref<HTMLDivElement>; onScroll: (e: React.UIEvent<HTMLElement>) => void }) => (
    <VirtualList
      data={[...rawData]}
      height={height}
      itemHeight={54}
      itemKey="key"
      onScroll={info.onScroll}
      component="tbody"
      ref={info.ref as any}
    >
      {(item, index) => {
        const rowProps = onRow ? onRow(item, index) : {}
        return (
          <tr {...rowProps} key={item.key} className="ant-table-row ant-table-row-level-0">
            {cols.map((col, colIndex) => {
              const dataIndex = 'dataIndex' in col ? col.dataIndex : undefined
              const value = dataIndex ? (item as any)[dataIndex as string] : undefined
              const content = 'render' in col && col.render ? col.render(value, item, index) : value
              return (
                <td key={String(col.key || colIndex)} className="ant-table-cell">
                  {content as ReactNode}
                </td>
              )
            })}
          </tr>
        )
      }}
    </VirtualList>
  )

  return <Table {...rest} columns={cols} dataSource={dataSource} pagination={false} components={{ body: renderVirtualList }} />
}
