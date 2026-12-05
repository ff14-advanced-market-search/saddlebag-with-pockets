import { useState } from 'react'
import { ContentContainer, PageWrapper, Title } from '~/components/Common'
import DebouncedInput from '~/components/Common/DebouncedInput'
import type { ColumnList } from '~/components/Tables/FullTable'
import FullTable from '~/components/Tables/FullTable'
import CSVButton from '~/components/utilities/CSVButton'
import ExternalLink from '~/components/utilities/ExternalLink'
import MobileTable from '~/components/WoWResults/FullScan/MobileTable'
import { useChartModal } from '~/components/WoWResults/ShortagePredictor/useChartModal'
import type {
  Prediction,
  PredictionResponse
} from '~/requests/WoWForever/ShortagePredictor'
import type { WoWForeverRegion } from '~/utils/WoWForever'

const mobileColumnList = [
  { columnId: 'item_name', header: 'Item Name' },
  { columnId: 'hours_til_shortage', header: 'Est. Hours' }
]

const mobileSelectOptions = [
  'hours_til_shortage',
  'quantity_decline_rate_per_hour',
  'current_quantity_vs_avg_percent',
  'avg_quantity',
  'current_price',
  'current_avg_price',
  'tsm_avg_price',
  'current_price_vs_avg_percent'
]

const excludeCols = ['item_id', 'chart_button']

const itemDataLink = (
  itemId: number,
  region: WoWForeverRegion,
  auctionHouseId: number
) =>
  `/wow-forever/item-data/${itemId}?region=${region}&auctionHouseId=${auctionHouseId}`

export const ForeverShortagePredictorResults = ({
  results,
  pageTitle,
  region,
  auctionHouseId
}: {
  results: PredictionResponse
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
            Uses regional Forever daily quantity and median price history (~14
            days). Decline rate is day-over-day; charts show recent daily
            samples.
          </p>
        </ContentContainer>
        <PredictionTable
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

const PredictionTable = ({
  results,
  region,
  auctionHouseId,
  onRowPress
}: {
  results: PredictionResponse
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

  const columnList: Array<ColumnList<Prediction>> = [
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
              p: row.chart_p,
              q: row.chart_q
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
      columnId: 'current_price_vs_avg_percent',
      header: 'Price vs Avg %',
      accessor: ({ getValue }) => {
        const value = getValue()
        const num =
          typeof value === 'number' ? value : Number.parseFloat(String(value))
        return <p>{Number.isFinite(num) ? `${num.toFixed(2)}%` : '—'}</p>
      }
    },
    { columnId: 'current_price', header: 'Price' },
    {
      columnId: 'hours_til_shortage',
      header: 'Estimated Hours until Shortage'
    },
    {
      columnId: 'quantity_decline_rate_per_hour',
      header: 'Qty Decline Rate (approx / hour)'
    },
    {
      columnId: 'tsm_avg_sale_rate_per_hour',
      header: 'TSM Sales Per Hour'
    },
    {
      columnId: 'current_quantity_vs_avg_percent',
      header: 'Quantity Percent Available',
      accessor: ({ getValue }) => {
        const value = getValue()
        const num =
          typeof value === 'number' ? value : Number.parseFloat(String(value))
        return <p>{Number.isFinite(num) ? `${num.toFixed(2)}%` : '—'}</p>
      }
    },
    { columnId: 'current_quantity', header: 'Current Quantity' },
    { columnId: 'avg_quantity', header: 'Avg Quantity' },
    { columnId: 'current_avg_price', header: 'Avg Price' },
    { columnId: 'tsm_avg_price', header: 'TSM Avg Price' }
  ]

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
          filename="saddlebag_wow_forever_shortagePredictor.csv"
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
          sortingOrder={[{ id: 'hours_til_shortage', desc: false }]}
        />
      </div>
      <div className="sm:hidden">
        <MobileTable
          data={results.data}
          columnList={mobileColumnList}
          rowLabels={columnList}
          columnSelectOptions={mobileSelectOptions}
          sortingOrder={[{ id: 'hours_til_shortage', desc: false }]}
        />
      </div>
    </>
  )
}
