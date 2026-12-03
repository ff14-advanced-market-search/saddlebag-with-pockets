import { useMemo, useState } from 'react'
import type { TreemapNode } from '~/components/Charts/Treemap'
import TreemapChart from '~/components/Charts/Treemap'
import { ContentContainer, Title } from '~/components/Common'
import { RadioButtons } from '~/components/Common/RadioButtons'
import DebouncedInput from '~/components/Common/DebouncedInput'
import FullTable from '~/components/Tables/FullTable'
import MobileTable from '~/components/WoWResults/FullScan/MobileTable'
import GoldPrice from '~/components/WoW/GoldPrice'
import AAAListButton from '~/components/utilities/AAAListButton'
import CSVButton from '~/components/utilities/CSVButton'
import ExternalLink from '~/components/utilities/ExternalLink'
import JSONButton from '~/components/utilities/JSONButton'
import PBSListButton from '~/components/utilities/PBSListButton'
import type { ForeverMarketshareItem } from '~/requests/WoWForever/Marketshare'
import type { WoWForeverRegion } from '~/utils/WoWForever'
import { formatGoldText } from '~/utils/WoW/formatGold'

type ForeverTableColumn = {
  columnId: string
  header: string
  accessor?: (props: { row: ForeverMarketshareItem }) => JSX.Element | null
}

export interface WoWForeverMarketshareActionResults {
  data: Array<ForeverMarketshareItem>
  region: WoWForeverRegion
  auctionHouseId: number
  auctionHouseLabel: string
}

const STATE_HEX_MAP: Record<string, string> = {
  crashing: '#b40606',
  decreasing: '#d88888',
  stable: '#ccbb00',
  increasing: '#81AC6D',
  spiking: '#24b406'
}

const buildForeverTreemapData = (
  items: Array<ForeverMarketshareItem>,
  metric: 'currentMarketValue' | 'historicMarketValue'
): Array<TreemapNode> => {
  const nodes: Array<TreemapNode> = []

  if (metric === 'historicMarketValue') {
    const totalHistoric = items.reduce(
      (total, item) => total + item.historicMarketValue,
      0
    )
    nodes.push({
      id: 'historicMarketValue',
      name: 'Historic Daily Gold Earned',
      toolTip: `Historic Market: ${formatGoldText(totalHistoric)}`
    })
  }

  items.forEach((item) => {
    const value = item[metric]
    nodes.push({
      id: item.itemID.toString(),
      name: item.itemName,
      color: STATE_HEX_MAP[item.state] ?? STATE_HEX_MAP.stable,
      parent: metric,
      value,
      toolTip: `${item.itemName}: ${formatGoldText(value)}`
    })
  })

  return nodes
}

const VALUE_OPTIONS = [
  {
    label: 'Current Daily Gold Earned',
    value: 'currentMarketValue'
  },
  {
    label: 'Historic Daily Gold Earned',
    value: 'historicMarketValue'
  }
]

const MOBILE_COLUMN_LIST: Array<ForeverTableColumn> = [
  { columnId: 'itemName', header: 'Item Name' },
  {
    columnId: 'currentMarketValue',
    header: 'Current Daily Gold Earned',
    accessor: ({ row }) => <GoldPrice amount={row.currentMarketValue} />
  }
]

const MOBILE_SELECT_OPTIONS = [
  'currentMarketValue',
  'minPrice',
  'historicMarketValue',
  'percentChange',
  'historicPrice',
  'salesPerDay',
  'saleRate',
  'currentQuantity',
  'item_class',
  'item_subclass'
]

const TABLE_SORT_ORDER = [
  'itemName',
  'itemID',
  'currentMarketValue',
  'historicMarketValue',
  'percentChange',
  'state',
  'salesPerDay',
  'saleRate',
  'minPrice',
  'historicPrice',
  'currentQuantity',
  'item_subclass',
  'item_class'
]

const ForeverMarketshareResults = ({
  results,
  pageTitle,
  darkMode
}: {
  results: WoWForeverMarketshareActionResults
  pageTitle: string
  darkMode: boolean
}) => {
  const [selectedMetric, setSelectedMetric] = useState<
    'currentMarketValue' | 'historicMarketValue'
  >('currentMarketValue')
  const [globalFilter, setGlobalFilter] = useState('')

  const chartData = useMemo(
    () => buildForeverTreemapData(results.data, selectedMetric),
    [results.data, selectedMetric]
  )

  const itemsColumnList: Array<ForeverTableColumn> = useMemo(
    () => [
      { columnId: 'itemName', header: 'Item Name' },
      {
        columnId: 'itemID',
        header: 'Item Data',
        accessor: ({ row }) => (
          <ExternalLink
            link={`/wow-forever/item-data/${row.itemID}?region=${results.region}&auctionHouseId=${results.auctionHouseId}`}
            text="Link"
            tooltip={`Forever item data for ${row.itemName}`}
          />
        )
      },
      {
        columnId: 'minPrice',
        header: 'Minimum Price',
        accessor: ({ row }) => <GoldPrice amount={row.minPrice} />
      },
      {
        columnId: 'currentMarketValue',
        header: 'Current Daily Gold Earned',
        accessor: ({ row }) => <GoldPrice amount={row.currentMarketValue} />
      },
      {
        columnId: 'historicMarketValue',
        header: 'Historic Daily Gold Earned',
        accessor: ({ row }) => <GoldPrice amount={row.historicMarketValue} />
      },
      {
        columnId: 'percentChange',
        header: 'Percent Changed',
        accessor: ({ row }) => <p>{`${row.percentChange}%`}</p>
      },
      {
        columnId: 'state',
        header: 'Market State'
      },
      {
        columnId: 'historicPrice',
        header: 'Historic Price',
        accessor: ({ row }) => <GoldPrice amount={row.historicPrice} />
      },
      { columnId: 'salesPerDay', header: 'Sales Per Day' },
      { columnId: 'saleRate', header: 'TSM Sale Rate' },
      { columnId: 'currentQuantity', header: 'Current Quantity' },
      { columnId: 'item_class', header: 'Item Class' },
      { columnId: 'item_subclass', header: 'Item Sub Class' }
    ],
    [results.region, results.auctionHouseId]
  )

  const csvColumns = useMemo(
    () =>
      itemsColumnList
        .filter((col) => col.columnId !== 'itemID')
        .map(({ header, columnId }) => ({
          title: header,
          value: columnId as keyof ForeverMarketshareItem
        })),
    [itemsColumnList]
  )

  return (
    <div>
      <Title title={pageTitle} />
      <p className="px-2 sm:px-4 text-sm text-gray-600 dark:text-gray-300">
        {results.region} Forever — {results.auctionHouseLabel}
      </p>
      <div className="px-2 sm:px-4 my-2 sm:my-4">
        <ContentContainer>
          <>
            <TreemapChart
              chartData={chartData}
              title="WoW Forever Marketshare Visualisation"
              darkMode={darkMode}
            />
            <RadioButtons
              title="Market values to show"
              name="valuesToShow"
              radioOptions={VALUE_OPTIONS}
              defaultChecked={selectedMetric}
              onChange={(value) => {
                if (
                  value === 'currentMarketValue' ||
                  value === 'historicMarketValue'
                ) {
                  setSelectedMetric(value)
                }
              }}
            />
          </>
        </ContentContainer>
      </div>
      <div className="flex justify-between">
        <div className="flex flex-wrap gap-2">
          <CSVButton
            data={results.data}
            columns={csvColumns}
            filename="saddlebag_wow_forever_marketshare.csv"
          />
          <JSONButton data={results.data} />
          <AAAListButton data={results.data} />
          <PBSListButton data={results.data} />
        </div>

        <DebouncedInput
          onDebouncedChange={(value) => {
            setGlobalFilter(value)
          }}
          className="hidden sm:block p-2 rounded-md"
          placeholder="Search..."
        />
      </div>
      <div className="hidden sm:block">
        <FullTable<ForeverMarketshareItem>
          data={results.data}
          columnList={itemsColumnList}
          sortingOrder={[{ id: 'currentMarketValue', desc: true }]}
          description="Top WoW Forever marketshare items sorted by current daily gold earned."
          order={TABLE_SORT_ORDER}
          globalFilter={globalFilter}
          setGlobalFilter={setGlobalFilter}
        />
      </div>
      <MobileTable
        data={results.data}
        sortingOrder={[{ id: 'currentMarketValue', desc: true }]}
        columnList={MOBILE_COLUMN_LIST}
        rowLabels={itemsColumnList}
        columnSelectOptions={MOBILE_SELECT_OPTIONS}
      />
    </div>
  )
}

export default ForeverMarketshareResults
