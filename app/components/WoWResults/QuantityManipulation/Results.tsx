import type { ReactNode } from 'react'
import type { ColumnList } from '~/components/Tables/FullTable'
import { getOribosLink } from '~/components/utilities/getOribosLink'
import { getSaddlebagWoWLink } from '~/components/utilities/getSaddlebagWoWLink'
import type { PriceQuantitySampleInterval } from '~/components/Charts/PriceQuantityLineChart'
import type {
  ManipulationItem,
  ManipulationResponse
} from '~/requests/WoW/QuantityManipulation'
import { useTypedSelector } from '~/redux/useTypedSelector'
import {
  ChartResultsPage,
  formatMultiplierCell,
  formatPercentCell,
  itemLinkColumnAccessor,
  PriceQuantityChartButton,
  ResultsTableShell,
  type ChartSeries,
  type SortOrder
} from '../shared/resultsChrome'
import { useChartModal } from './useChartModal'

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
  'max_quantity',
  'min_quantity',
  'current_price',
  'historic_price',
  'sales_per_day',
  'min_price',
  'max_price',
  'price_multiplier'
]

const excludeCols = ['item_id', 'chart_button']

export interface ManipulationResultsOptions {
  description?: string
  chartColumnHeader?: string
  csvFilename?: string
  hideUndermine?: boolean
  hideRetailItemDataLink?: boolean
  sampleInterval?: PriceQuantitySampleInterval
  showAuctionHouse?: boolean
  renderItemLink?: (
    // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars -- type-position param
    itemId: number
  ) => ReactNode
}

interface ManipulationResultsProps {
  results: ManipulationResponse
  pageTitle: string
  options?: ManipulationResultsOptions
}

export const Results = ({
  results,
  pageTitle,
  options
}: Readonly<ManipulationResultsProps>) => {
  const { ChartModal, setChartData } = useChartModal(
    options?.sampleInterval ?? 'hourly'
  )

  return (
    <ChartResultsPage
      pageTitle={pageTitle}
      description={options?.description}
      chartModal={<ChartModal />}>
      <ManipulationTable
        results={results}
        options={options}
        onRowPress={(chart) => {
          setChartData(chart)
        }}
      />
    </ChartResultsPage>
  )
}

interface ManipulationTableProps {
  results: ManipulationResponse
  options?: ManipulationResultsOptions
  onRowPress: (
    // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars -- type-position param
    chart: ChartSeries | null
  ) => void
}

const ManipulationTable = ({
  results,
  options,
  onRowPress
}: Readonly<ManipulationTableProps>) => {
  const { wowRealm } = useTypedSelector((state) => state.user)
  const OribosLink = getOribosLink(wowRealm.server.name, '', wowRealm.region)
  const SaddlebagLink = getSaddlebagWoWLink('Item Data')
  const sortingOrder: SortOrder<ManipulationItem>[] = [
    { id: 'volatility', desc: true }
  ]

  const columnList: ColumnList<ManipulationItem>[] = [
    { columnId: 'item_name', header: 'Item Name' },
    {
      columnId: 'chart_button',
      header: options?.chartColumnHeader ?? 'Last Week',
      accessor: ({ row }) => (
        <PriceQuantityChartButton
          onPress={() => {
            onRowPress({
              title: options?.showAuctionHouse
                ? `${row.item_name} — ${row.gameType} ${row.faction} (${row.auctionHouseID})`
                : row.item_name,
              t: row.time_history,
              p: row.price_history,
              q: row.quantity_history
            })
          }}
        />
      )
    }
  ]

  if (options?.showAuctionHouse) {
    columnList.unshift({
      columnId: 'auctionHouseID',
      header: 'Auction House',
      dataAccessor: (row) =>
        `${row.gameType} ${row.faction} (${row.auctionHouseID})`
    })
  }

  if (options?.renderItemLink) {
    const renderItemLink = options.renderItemLink
    columnList.push({
      columnId: 'item_id',
      header: 'Item Data',
      accessor: itemLinkColumnAccessor((itemId) => renderItemLink(itemId))
    })
  } else if (!options?.hideRetailItemDataLink) {
    columnList.push({
      columnId: 'item_id',
      header: 'Item Data',
      accessor: ({ row }) => SaddlebagLink({ row: { itemID: row.item_id } })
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
      columnId: 'volatility',
      header: 'Volatility',
      accessor: ({ getValue }) => formatPercentCell(getValue(), '0.00%')
    },
    {
      columnId: 'max_quantity_spike_percent',
      header: 'Max Quantity Spike',
      accessor: ({ getValue }) => formatPercentCell(getValue(), '0.00%')
    },
    {
      columnId: 'max_quantity_drop_percent',
      header: 'Max Quantity Drop',
      accessor: ({ getValue }) => formatPercentCell(getValue(), '0.00%')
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
      accessor: ({ getValue }) => formatMultiplierCell(getValue())
    }
  )

  return (
    <ResultsTableShell
      data={results.data}
      columnList={columnList}
      csvFilename={
        options?.csvFilename ?? 'saddlebag_wow_quantity_manipulation.csv'
      }
      excludeCols={excludeCols}
      mobileColumnList={
        options?.showAuctionHouse
          ? [
              { columnId: 'auctionHouseID', header: 'Auction House' },
              ...mobileColumnList
            ]
          : mobileColumnList
      }
      mobileSelectOptions={mobileSelectOptions}
      sortingOrder={sortingOrder}
    />
  )
}
