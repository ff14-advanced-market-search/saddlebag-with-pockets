import { useState } from 'react'
import { ContentContainer, PageWrapper, Title } from '~/components/Common'
import DebouncedInput from '~/components/Common/DebouncedInput'
import type { ColumnList } from '~/components/Tables/FullTable'
import FullTable from '~/components/Tables/FullTable'
import CSVButton from '~/components/utilities/CSVButton'
import ExternalLink from '~/components/utilities/ExternalLink'
import MobileTable from '~/components/WoWResults/FullScan/MobileTable'
import { useChartModal } from '~/components/WoWResults/QuantityManipulation/useChartModal'
import type {
  ManipulationItem,
  ManipulationResponse
} from '~/requests/WoWForever/QuantityManipulation'
import type { WoWForeverRegion } from '~/utils/WoWForever'

const mobileColumnList = [
  { columnId: 'item_name', header: 'Item Name' },
  { columnId: 'volatility', header: 'Volatility' }
]

const mobileSelectOptions = [
  'volatility',
  'max_quantity_spike_percent',
  'max_quantity_drop_percent',
  'suspicious_quantity_change_amount',
  'avg_quantity',
  'current_price',
  'historic_price',
  'sales_per_day',
  'price_multiplier'
]

const excludeCols = ['item_id', 'chart_button']

const itemDataLink = (
  itemId: number,
  region: WoWForeverRegion,
  auctionHouseId: number
) =>
  `/wow-forever/item-data/${itemId}?region=${region}&auctionHouseId=${auctionHouseId}`

export const ForeverQuantityManipulationResults = ({
  results,
  pageTitle,
  region,
  auctionHouseId
}: {
  results: ManipulationResponse
  pageTitle: string
  region: WoWForeverRegion
  auctionHouseId: number
}) => {
  const { ChartModal, setChartData } = useChartModal()

  return (
    <PageWrapper>
      <>
        <ContentContainer>
          <Title title={pageTitle} />
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
            Uses regional Forever daily quantity and median price history.
            Hours-to-analyze maps to whole UTC days (336 hours ≈ 14 days).
          </p>
        </ContentContainer>
        <ManipulationTable
          results={results}
          region={region}
          auctionHouseId={auctionHouseId}
          onRowPress={(chart) => setChartData(chart)}
        />
        <ChartModal />
      </>
    </PageWrapper>
  )
}

const ManipulationTable = ({
  results,
  region,
  auctionHouseId,
  onRowPress
}: {
  results: ManipulationResponse
  region: WoWForeverRegion
  auctionHouseId: number
  onRowPress: (
    chart: {
      p: number[]
      q: number[]
      title: string
    } | null
  ) => void
}) => {
  const [globalFilter, setGlobalFilter] = useState('')

  const columnList: Array<ColumnList<ManipulationItem>> = [
    { columnId: 'item_name', header: 'Item Name' },
    {
      columnId: 'chart_button',
      header: 'Daily History',
      accessor: ({ row }) => (
        <button
          type="button"
          className="inline-flex items-center rounded-md bg-black px-2.5 py-2 text-sm font-medium text-white"
          onClick={() =>
            onRowPress({
              title: row.item_name,
              p: row.price_history,
              q: row.quantity_history
            })
          }>
          Price V Quantity
        </button>
      )
    },
    {
      columnId: 'item_id',
      header: 'Item Data',
      accessor: ({ row }) => (
        <ExternalLink
          link={itemDataLink(row.item_id, region, auctionHouseId)}
          text="Item Data"
          tooltip={`Forever item ${row.item_id}`}
        />
      )
    },
    {
      columnId: 'volatility',
      header: 'Volatility',
      accessor: ({ getValue }) => {
        const value = getValue()
        const num =
          typeof value === 'number' ? value : Number.parseFloat(String(value))
        return <p>{Number.isFinite(num) ? `${num.toFixed(2)}%` : '—'}</p>
      }
    },
    {
      columnId: 'max_quantity_spike_percent',
      header: 'Max Quantity Spike',
      accessor: ({ getValue }) => {
        const value = getValue()
        const num =
          typeof value === 'number' ? value : Number.parseFloat(String(value))
        return <p>{Number.isFinite(num) ? `${num.toFixed(2)}%` : '—'}</p>
      }
    },
    {
      columnId: 'max_quantity_drop_percent',
      header: 'Max Quantity Drop',
      accessor: ({ getValue }) => {
        const value = getValue()
        const num =
          typeof value === 'number' ? value : Number.parseFloat(String(value))
        return <p>{Number.isFinite(num) ? `${num.toFixed(2)}%` : '—'}</p>
      }
    },
    {
      columnId: 'suspicious_quantity_change_amount',
      header: 'Suspicious Changes'
    },
    { columnId: 'avg_quantity', header: 'Avg Quantity' },
    { columnId: 'max_quantity', header: 'Max Quantity' },
    { columnId: 'min_quantity', header: 'Min Quantity' },
    { columnId: 'current_price', header: 'Current Price' },
    { columnId: 'historic_price', header: 'Historic Price' },
    { columnId: 'sales_per_day', header: 'Sales Per Day' },
    { columnId: 'min_price', header: 'Min Price' },
    { columnId: 'max_price', header: 'Max Price' },
    {
      columnId: 'price_multiplier',
      header: 'Price Multiplier',
      accessor: ({ getValue }) => {
        const value = getValue()
        const num =
          typeof value === 'number' ? value : Number.parseFloat(String(value))
        return <p>{Number.isFinite(num) ? `${num.toFixed(2)}x` : '—'}</p>
      }
    }
  ]

  const csvColumns = columnList
    .filter((col) => !excludeCols.includes(col.columnId))
    .map(({ header, columnId }) => ({
      title: header,
      value: columnId as keyof ManipulationItem
    }))

  return (
    <>
      <div className="flex justify-between">
        <CSVButton
          data={results.data}
          columns={csvColumns}
          filename="saddlebag_wow_forever_quantity_manipulation.csv"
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
          sortingOrder={[{ id: 'volatility', desc: true }]}
        />
      </div>
      <div className="sm:hidden">
        <MobileTable
          data={results.data}
          columnList={mobileColumnList}
          rowLabels={columnList}
          columnSelectOptions={mobileSelectOptions}
          sortingOrder={[{ id: 'volatility', desc: true }]}
        />
      </div>
    </>
  )
}
