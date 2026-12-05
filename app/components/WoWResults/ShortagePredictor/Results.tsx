import type { ReactNode } from 'react'
import { useState } from 'react'
import { ContentContainer, PageWrapper, Title } from '~/components/Common'
import DebouncedInput from '~/components/Common/DebouncedInput'
import type { ColumnList } from '~/components/Tables/FullTable'
import FullTable from '~/components/Tables/FullTable'
import CSVButton from '~/components/utilities/CSVButton'
import { getOribosLink } from '~/components/utilities/getOribosLink'
import MobileTable from '../FullScan/MobileTable'
import type {
  Prediction,
  PredictionResponse
} from '~/requests/WoW/ShortagePredictor'
import { useTypedSelector } from '~/redux/useTypedSelector'
import { useChartModal } from './useChartModal'

const mobileColumnList = [
  { columnId: 'item_name', header: 'Item Name' },
  { columnId: 'quality', header: 'Quality' }
]

const mobileSelectOptions = [
  'quality',
  'current_quantity',
  'hours_til_shortage',
  'quantity_decline_rate_per_hour',
  'tsm_avg_sale_rate_per_hour',
  'current_quantity_vs_avg_percent',
  'avg_quantity',
  'current_price',
  'current_avg_price',
  'tsm_avg_price',
  'current_price_vs_avg_percent'
]

const excludeCols = ['item_id', 'chart_button']

export type ShortageResultsOptions = {
  description?: string
  chartColumnHeader?: string
  csvFilename?: string
  declineRateHeader?: string
  sortingOrder?: { id: string; desc: boolean }[]
  hideUndermine?: boolean
  renderItemLink?: (itemId: number) => ReactNode
}

export const Results = ({
  results,
  pageTitle,
  options
}: {
  results: PredictionResponse
  pageTitle: string
  options?: ShortageResultsOptions
}) => {
  const { ChartModal, setChartData } = useChartModal()

  return (
    <PageWrapper>
      <>
        <ContentContainer>
          <Title title={pageTitle} />
          {options?.description ? (
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              {options.description}
            </p>
          ) : null}
        </ContentContainer>
        <PredictionTable
          results={results}
          options={options}
          onRowPress={(chart) => setChartData(chart)}
        />
        <ChartModal />
      </>
    </PageWrapper>
  )
}

const formatPercent = (value: unknown) => {
  const num =
    typeof value === 'number' ? value : Number.parseFloat(String(value))
  return <p>{Number.isFinite(num) ? `${num.toFixed(2)}%` : '—'}</p>
}

const PredictionTable = ({
  results,
  options,
  onRowPress
}: {
  results: PredictionResponse
  options?: ShortageResultsOptions
  onRowPress: (
    chart: {
      p: number[]
      q: number[]
      title: string
    } | null
  ) => void
}) => {
  const [globalFilter, setGlobalFilter] = useState('')
  const { wowRealm } = useTypedSelector((state) => state.user)
  const OribosLink = getOribosLink(wowRealm.server.name, '', wowRealm.region)
  const sortingOrder = options?.sortingOrder ?? [{ id: 'quality', desc: true }]

  const columnList: ColumnList<Prediction>[] = [
    { columnId: 'item_name', header: 'Item Name' },
    {
      columnId: 'quality',
      header: 'Quality',
      accessor: ({ getValue }) => {
        const value = getValue()
        if (value === '4' || value === 4) return <span>No Quality</span>
        return <span>{'⭐'.repeat(Number(value) || 0)}</span>
      }
    },
    {
      columnId: 'chart_button',
      header: options?.chartColumnHeader ?? 'Last 24 Hours',
      accessor: ({ row }) => (
        <button
          type="button"
          className="inline-flex items-center rounded-md bg-black px-2.5 py-2 text-sm font-medium text-white"
          onClick={() =>
            onRowPress({
              title: row.item_name,
              p: row.chart_p,
              q: row.chart_q
            })
          }>
          Price V Quantity
        </button>
      )
    }
  ]

  if (options?.renderItemLink) {
    columnList.push({
      columnId: 'item_id',
      header: 'Item Data',
      accessor: ({ row }) => options.renderItemLink?.(row.item_id) ?? null
    })
  }

  if (!options?.hideUndermine) {
    columnList.push({
      columnId: 'item_id',
      header: 'Undermine',
      accessor: ({ row }) => OribosLink({ row: { itemID: row.item_id } })
    })
  }

  columnList.push(
    {
      columnId: 'current_price_vs_avg_percent',
      header: 'Price vs Avg %',
      accessor: ({ getValue }) => formatPercent(getValue())
    },
    { columnId: 'current_price', header: 'Price' },
    {
      columnId: 'hours_til_shortage',
      header: 'Estimated Hours until Shortage'
    },
    {
      columnId: 'quantity_decline_rate_per_hour',
      header: options?.declineRateHeader ?? 'Quantity Decline Rate per Hour'
    },
    {
      columnId: 'tsm_avg_sale_rate_per_hour',
      header: 'TSM Sales Per Hour'
    },
    {
      columnId: 'current_quantity_vs_avg_percent',
      header: 'Quantity Percent Available',
      accessor: ({ getValue }) => formatPercent(getValue())
    },
    {
      columnId: 'current_quantity',
      header: 'Current Quantity Amount Available'
    },
    { columnId: 'avg_quantity', header: 'Avg Quantity' },
    { columnId: 'current_avg_price', header: 'Avg Price' },
    { columnId: 'tsm_avg_price', header: 'TSM Avg Price' }
  )

  const csvColumns = columnList
    .filter((col) => !excludeCols.includes(col.columnId))
    .map(({ header, columnId }) => ({
      title: header,
      value: columnId as keyof Prediction
    }))

  return (
    <>
      <div className="flex justify-between">
        <CSVButton
          data={results.data}
          columns={csvColumns}
          filename={
            options?.csvFilename ?? 'saddlebag_wow_shortagePredictor.csv'
          }
        />
        <DebouncedInput
          onDebouncedChange={(value) => {
            setGlobalFilter(value)
          }}
          className={'hidden sm:block p-2 rounded-md'}
          placeholder={'Search...'}
        />
      </div>
      <div className="hidden sm:block">
        <FullTable
          data={results.data}
          columnList={columnList}
          globalFilter={globalFilter}
          sortingOrder={sortingOrder}
        />
      </div>
      <div className="sm:hidden">
        <MobileTable
          data={results.data}
          columnList={mobileColumnList}
          rowLabels={columnList}
          columnSelectOptions={mobileSelectOptions}
          sortingOrder={sortingOrder}
        />
      </div>
    </>
  )
}
