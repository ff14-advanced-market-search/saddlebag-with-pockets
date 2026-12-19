import type { ReactNode } from 'react'
import type { ColumnList } from '~/components/Tables/FullTable'
import { getOribosLink } from '~/components/utilities/getOribosLink'
import type { PriceQuantitySampleInterval } from '~/components/Charts/PriceQuantityLineChart'
import type {
  Prediction,
  PredictionResponse
} from '~/requests/WoW/ShortagePredictor'
import { useTypedSelector } from '~/redux/useTypedSelector'
import { itemQuality } from '~/utils/WoWFilters/itemQuality'
import {
  ChartResultsPage,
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
  { columnId: 'quality', header: 'Quality' }
]

const hoursUntilShortageColumn = {
  columnId: 'hours_til_shortage',
  header: 'Estimated Hours until Shortage'
}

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

export interface ShortageResultsOptions {
  description?: string
  chartColumnHeader?: string
  csvFilename?: string
  declineRateHeader?: string
  sortingOrder?: SortOrder<Prediction>[]
  hideUndermine?: boolean
  qualityColumnLast?: boolean
  sampleInterval?: PriceQuantitySampleInterval
  showAuctionHouse?: boolean
  qualityDisplay?: 'item'
  mobileDefaultColumn?: 'quality' | 'hours_til_shortage'
  renderItemLink?: (
    // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars -- type-position param
    itemId: number
  ) => ReactNode
}

interface ShortageResultsProps {
  results: PredictionResponse
  pageTitle: string
  options?: ShortageResultsOptions
}

export const Results = ({
  results,
  pageTitle,
  options
}: Readonly<ShortageResultsProps>) => {
  const { ChartModal, setChartData } = useChartModal(
    options?.sampleInterval ?? 'hourly'
  )

  return (
    <ChartResultsPage
      pageTitle={pageTitle}
      description={options?.description}
      chartModal={<ChartModal />}>
      <PredictionTable
        results={results}
        options={options}
        onRowPress={(chart) => {
          setChartData(chart)
        }}
      />
    </ChartResultsPage>
  )
}

interface PredictionTableProps {
  results: PredictionResponse
  options?: ShortageResultsOptions
  onRowPress: (
    // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars -- type-position param
    chart: ChartSeries | null
  ) => void
}

const PredictionTable = ({
  results,
  options,
  onRowPress
}: Readonly<PredictionTableProps>) => {
  const { wowRealm } = useTypedSelector((state) => state.user)
  const OribosLink = getOribosLink(wowRealm.server.name, '', wowRealm.region)
  const sortingOrder: SortOrder<Prediction>[] = options?.sortingOrder ?? [
    { id: 'quality', desc: true }
  ]

  const columnList: ColumnList<Prediction>[] = [
    { columnId: 'item_name', header: 'Item Name' },
    {
      columnId: 'quality',
      header: 'Quality',
      accessor: ({ getValue }) => {
        const value = getValue()
        if (options?.qualityDisplay === 'item') {
          const quality =
            typeof value === 'number' ||
            (typeof value === 'string' && value.trim() !== '')
              ? Number(value)
              : NaN
          const label =
            quality === 0
              ? 'Poor'
              : itemQuality.find((item) => item.value === quality)?.name
          return <span>{label ?? 'Unknown'}</span>
        }
        if (value === '4' || value === 4) return <span>No Quality</span>
        return <span>{'⭐'.repeat(Number(value) || 0)}</span>
      }
    },
    {
      columnId: 'chart_button',
      header: options?.chartColumnHeader ?? 'Last 24 Hours',
      accessor: ({ row }) => (
        <PriceQuantityChartButton
          onPress={() => {
            onRowPress({
              title: options?.showAuctionHouse
                ? `${row.item_name} — ${row.gameType} ${row.faction} (${row.auctionHouseID})`
                : row.item_name,
              t: row.chart_t,
              p: row.chart_p,
              q: row.chart_q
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
      accessor: ({ getValue }) => formatPercentCell(getValue())
    },
    { columnId: 'current_price', header: 'Price' },
    hoursUntilShortageColumn,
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
      accessor: ({ getValue }) => formatPercentCell(getValue())
    },
    {
      columnId: 'current_quantity',
      header: 'Current Quantity Amount Available'
    },
    { columnId: 'avg_quantity', header: 'Avg Quantity' },
    { columnId: 'current_avg_price', header: 'Avg Price' },
    { columnId: 'tsm_avg_price', header: 'TSM Avg Price' }
  )

  if (options?.qualityColumnLast) {
    const qualityColumnIndex = columnList.findIndex(
      ({ columnId }) => columnId === 'quality'
    )
    columnList.push(...columnList.splice(qualityColumnIndex, 1))
  }

  const mobileColumns =
    options?.mobileDefaultColumn === 'hours_til_shortage'
      ? [mobileColumnList[0], hoursUntilShortageColumn]
      : mobileColumnList

  return (
    <ResultsTableShell
      data={results.data}
      columnList={columnList}
      csvFilename={
        options?.csvFilename ?? 'saddlebag_wow_shortagePredictor.csv'
      }
      excludeCols={excludeCols}
      mobileColumnList={
        options?.showAuctionHouse
          ? [
              { columnId: 'auctionHouseID', header: 'Auction House' },
              ...mobileColumns
            ]
          : mobileColumns
      }
      mobileSelectOptions={mobileSelectOptions}
      sortingOrder={sortingOrder}
    />
  )
}
