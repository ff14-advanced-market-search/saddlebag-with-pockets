import { useMemo, useState } from 'react'
import type { ColumnList } from '~/components/types'
import type { ColumnList as FullTableColumnList } from '~/components/Tables/FullTable'
import FullTable from '~/components/Tables/FullTable'
import MobileDeltaTable from '~/components/WoWResults/FullScan/MobileDeltaTable'
import DebouncedInput from '~/components/Common/DebouncedInput'
import GoldPrice from '~/components/WoW/GoldPrice'
import CSVButton from '~/components/utilities/CSVButton'
import ExternalLink from '~/components/utilities/ExternalLink'
import JSONDownloadButton from '~/components/utilities/JSONDownloadButton'
import {
  foreverUndermineItemUrl,
  foreverWowheadItemUrl,
  type WoWForeverRegion
} from '~/utils/WoWForever'
import {
  formatForeverCount,
  formatForeverCsvGold,
  formatForeverPercent,
  formatForeverRate,
  getForeverWeekDataForTimestamp,
  type ForeverDeltaGroupData,
  type ForeverDeltaItemData
} from '~/utils/WoWForever/weeklyPriceGroupDelta'

interface ForeverItemDetailsTableProps {
  groupData: ForeverDeltaGroupData
  selectedGroup: string
  selectedDate: string
  setSelectedDate: (date: string) => void
  filteredTimestamps: string[]
  formatTimestamp: (timestamp: string) => string
  visibleItems: Record<string, boolean>
  onToggleItemVisibility: (itemName: string) => void
  onSelectItemForChart: (itemId: string) => void
  region: WoWForeverRegion
  homeAuctionHouseId: number
  isDaily?: boolean
}

const renderGoldOrNA = (amount: number | null | undefined) => {
  if (amount == null || !Number.isFinite(amount)) {
    return <span className="text-gray-400 dark:text-gray-500">N/A</span>
  }
  return <GoldPrice amount={amount} />
}

const renderFormattedOrNA = (formatted: string) => (
  <span
    className={
      formatted === 'N/A' ? 'text-gray-400 dark:text-gray-500' : undefined
    }>
    {formatted}
  </span>
)

export default function ForeverItemDetailsTable({
  groupData,
  selectedGroup,
  selectedDate,
  setSelectedDate,
  filteredTimestamps,
  formatTimestamp,
  visibleItems,
  onToggleItemVisibility,
  onSelectItemForChart,
  region,
  homeAuctionHouseId,
  isDaily = false
}: ForeverItemDetailsTableProps) {
  const [globalFilter, setGlobalFilter] = useState('')
  const data = useMemo(
    () => Object.values(groupData.item_data),
    [groupData.item_data]
  )

  const formattedSelectedDate = formatTimestamp(selectedDate)
  const dateSuffix = formattedSelectedDate ? ` (${formattedSelectedDate})` : ''

  const columnList: Array<ColumnList<ForeverDeltaItemData>> = useMemo(
    () => [
      {
        columnId: 'visibility',
        header: 'Show in Chart',
        accessor: ({ row }) => {
          const itemName = groupData.item_names[row.itemID] ?? row.itemName
          const hasWeeklyData = row.weekly_data.length > 0
          return (
            <input
              type="checkbox"
              checked={Boolean(visibleItems[itemName])}
              disabled={!hasWeeklyData}
              onClick={(event) => event.stopPropagation()}
              onChange={() => onToggleItemVisibility(itemName)}
              className="form-checkbox h-4 w-4 text-blue-500 disabled:opacity-40"
            />
          )
        }
      },
      { columnId: 'itemName', header: 'Item Name' },
      {
        columnId: 'price',
        header: `Min Price${dateSuffix}`,
        dataAccessor: (row) =>
          getForeverWeekDataForTimestamp(row, selectedDate)?.p ?? null,
        accessor: ({ row }) =>
          renderGoldOrNA(getForeverWeekDataForTimestamp(row, selectedDate)?.p),
        sortUndefined: 'last'
      },
      {
        columnId: 'delta',
        header: `Delta %${dateSuffix}`,
        dataAccessor: (row) =>
          getForeverWeekDataForTimestamp(row, selectedDate)?.delta ?? null,
        accessor: ({ row }) =>
          renderFormattedOrNA(
            formatForeverPercent(
              getForeverWeekDataForTimestamp(row, selectedDate)?.delta
            )
          ),
        sortUndefined: 'last'
      },
      {
        columnId: 'quantity',
        header: `Quantity${dateSuffix}`,
        dataAccessor: (row) =>
          getForeverWeekDataForTimestamp(row, selectedDate)?.q ?? null,
        accessor: ({ row }) =>
          renderFormattedOrNA(
            formatForeverCount(
              getForeverWeekDataForTimestamp(row, selectedDate)?.q
            )
          ),
        sortUndefined: 'last'
      },
      {
        columnId: 'tsmP',
        header: `TSM Price${dateSuffix}`,
        dataAccessor: (row) =>
          getForeverWeekDataForTimestamp(row, selectedDate)?.tsmP ?? null,
        accessor: ({ row }) =>
          renderGoldOrNA(
            getForeverWeekDataForTimestamp(row, selectedDate)?.tsmP
          ),
        sortUndefined: 'last'
      },
      {
        columnId: 'tsmQ',
        header: `TSM Sales${dateSuffix}`,
        dataAccessor: (row) =>
          getForeverWeekDataForTimestamp(row, selectedDate)?.tsmQ ?? null,
        accessor: ({ row }) =>
          renderFormattedOrNA(
            formatForeverCount(
              getForeverWeekDataForTimestamp(row, selectedDate)?.tsmQ
            )
          ),
        sortUndefined: 'last'
      },
      {
        columnId: 'priceQuantity',
        header: 'Price V Quantity',
        accessor: ({ row }) => {
          const hasWeeklyData = row.weekly_data.length > 0
          return (
            <button
              type="button"
              disabled={!hasWeeklyData}
              onClick={(event) => {
                event.stopPropagation()
                onSelectItemForChart(row.itemID.toString())
              }}
              className="bg-black hover:bg-gray-800 text-white px-3 py-1 rounded text-sm disabled:opacity-40 disabled:cursor-not-allowed">
              {hasWeeklyData
                ? 'Price V Quantity'
                : isDaily
                ? 'No daily data'
                : 'No weekly data'}
            </button>
          )
        }
      },
      {
        columnId: 'links',
        header: 'Links',
        accessor: ({ row }) => {
          const undermineUrl = foreverUndermineItemUrl(
            region,
            homeAuctionHouseId,
            row.itemID
          )
          return (
            <div className="flex items-center space-x-2">
              <ExternalLink
                link={`/wow-forever/item-data/${row.itemID}?region=${region}&auctionHouseId=${homeAuctionHouseId}`}
                text="Item-Data"
                tooltip={`Forever item data for ${row.itemName}`}
              />
              {undermineUrl && (
                <>
                  <span className="text-gray-400">|</span>
                  <ExternalLink
                    link={undermineUrl}
                    text="Undermine"
                    tooltip={`Undermine Exchange Forever for ${row.itemName}`}
                  />
                </>
              )}
              <span className="text-gray-400">|</span>
              <ExternalLink
                link={foreverWowheadItemUrl(row.itemID)}
                text="WoWHead"
                tooltip={`Wowhead Forever for ${row.itemName}`}
              />
            </div>
          )
        }
      },
      {
        columnId: 'marketshare',
        header: 'Marketshare',
        dataAccessor: (row) => row.marketshare ?? null,
        accessor: ({ row }) => renderGoldOrNA(row.marketshare),
        sortUndefined: 'last'
      },
      {
        columnId: 'marketValue',
        header: 'Market Value',
        dataAccessor: (row) => row.marketValue ?? null,
        accessor: ({ row }) => renderGoldOrNA(row.marketValue),
        sortUndefined: 'last'
      },
      {
        columnId: 'tsmMarketValue',
        header: 'TSM Market Value',
        dataAccessor: (row) => row.tsmMarketValue ?? null,
        accessor: ({ row }) => renderGoldOrNA(row.tsmMarketValue),
        sortUndefined: 'last'
      },
      {
        columnId: 'historicPrice',
        header: 'TSM Avg Price',
        dataAccessor: (row) => row.historicPrice ?? null,
        accessor: ({ row }) => renderGoldOrNA(row.historicPrice),
        sortUndefined: 'last'
      },
      {
        columnId: 'salesPerDay',
        header: 'TSM Sales/Day',
        dataAccessor: (row) => row.salesPerDay ?? null,
        accessor: ({ row }) =>
          renderFormattedOrNA(formatForeverCount(row.salesPerDay)),
        sortUndefined: 'last'
      },
      {
        columnId: 'saleRate',
        header: 'Sale Rate',
        dataAccessor: (row) => row.saleRate ?? null,
        accessor: ({ row }) =>
          renderFormattedOrNA(formatForeverRate(row.saleRate)),
        sortUndefined: 'last'
      }
    ],
    [
      groupData.item_names,
      visibleItems,
      dateSuffix,
      selectedDate,
      onToggleItemVisibility,
      onSelectItemForChart,
      region,
      homeAuctionHouseId,
      isDaily
    ]
  )

  const csvData = useMemo(
    () =>
      data.map((item) => {
        const weekData = getForeverWeekDataForTimestamp(item, selectedDate)
        return {
          itemName: item.itemName,
          itemID: item.itemID,
          price: formatForeverCsvGold(weekData?.p),
          delta: weekData?.delta ?? '',
          quantity: weekData?.q ?? '',
          tsmP: formatForeverCsvGold(weekData?.tsmP),
          tsmQ: weekData?.tsmQ ?? '',
          marketshare: formatForeverCsvGold(item.marketshare),
          marketValue: formatForeverCsvGold(item.marketValue),
          tsmMarketValue: formatForeverCsvGold(item.tsmMarketValue),
          historicPrice: formatForeverCsvGold(item.historicPrice),
          salesPerDay: item.salesPerDay ?? '',
          saleRate: item.saleRate ?? ''
        }
      }),
    [data, selectedDate]
  )

  const hasListingDataForSelectedDate = useMemo(
    () =>
      data.some((item) => {
        const point = getForeverWeekDataForTimestamp(item, selectedDate)
        return (
          (point?.p != null && Number.isFinite(point.p)) ||
          (point?.q != null && Number.isFinite(point.q)) ||
          (point?.delta != null && Number.isFinite(point.delta))
        )
      }),
    [data, selectedDate]
  )

  const hasTsmData = useMemo(
    () =>
      data.some((item) => {
        const point = getForeverWeekDataForTimestamp(item, selectedDate)
        return (
          (point?.tsmP != null && Number.isFinite(point.tsmP)) ||
          (item.historicPrice != null &&
            Number.isFinite(item.historicPrice) &&
            item.historicPrice > 0) ||
          (item.saleRate != null && Number.isFinite(item.saleRate))
        )
      }),
    [data, selectedDate]
  )

  const csvFilenameDate = formattedSelectedDate || 'summary'

  return (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
      <div className="flex flex-wrap gap-4 items-center mb-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
          Item Details ({data.length})
        </h3>

        <div className="flex gap-2">
          <CSVButton
            data={csvData}
            columns={[
              { title: 'Item Name', value: 'itemName' },
              { title: 'Item ID', value: 'itemID' },
              { title: `Min Price${dateSuffix}`, value: 'price' },
              { title: `Delta %${dateSuffix}`, value: 'delta' },
              { title: `Quantity${dateSuffix}`, value: 'quantity' },
              { title: `TSM Price${dateSuffix}`, value: 'tsmP' },
              { title: `TSM Sales${dateSuffix}`, value: 'tsmQ' },
              { title: 'Marketshare', value: 'marketshare' },
              { title: 'Market Value', value: 'marketValue' },
              { title: 'TSM Market Value', value: 'tsmMarketValue' },
              { title: 'TSM Avg Price', value: 'historicPrice' },
              { title: 'TSM Sales/Day', value: 'salesPerDay' },
              { title: 'Sale Rate', value: 'saleRate' }
            ]}
            filename={`${selectedGroup}_forever_${
              isDaily ? 'daily_' : ''
            }items_${csvFilenameDate}.csv`}
          />
          <JSONDownloadButton
            data={data}
            filename={`${selectedGroup}_forever_${
              isDaily ? 'daily_' : ''
            }items.json`}
          />
        </div>

        <div className="hidden sm:block">
          <DebouncedInput
            onDebouncedChange={setGlobalFilter}
            className="p-2 border rounded min-w-[200px]"
            placeholder="Search items..."
          />
        </div>

        <div className="flex-1 min-w-[200px]">
          {filteredTimestamps.length > 0 ? (
            <select
              aria-label={
                isDaily ? 'Select snapshot date' : 'Select snapshot week'
              }
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100">
              {filteredTimestamps.map((timestamp) => (
                <option key={timestamp} value={timestamp}>
                  {formatTimestamp(timestamp)}
                </option>
              ))}
            </select>
          ) : (
            <div className="w-full p-2 border rounded text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600">
              {isDaily ? 'No daily snapshots yet' : 'No weekly snapshots yet'}
            </div>
          )}
        </div>
      </div>

      {data.length > 0 && !hasListingDataForSelectedDate && hasTsmData && (
        <div className="mb-4 rounded-md bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 px-3 py-2 text-xs text-amber-900 dark:text-amber-100">
          Listing min-price and quantity snapshots are not available yet for
          this {isDaily ? 'date' : 'week'}. TSM Price, TSM Avg Price, and Sale
          Rate columns are shown where available.
        </div>
      )}

      <div className="hidden sm:block">
        <FullTable
          data={data}
          columnList={columnList as FullTableColumnList<ForeverDeltaItemData>[]}
          globalFilter={globalFilter}
          sortingOrder={[]}
        />
      </div>
      <div className="sm:hidden">
        <MobileDeltaTable
          data={data}
          columnList={columnList}
          sortingOrder={[{ id: 'itemName', desc: false }]}
          title="Item Details"
          columnSelectOptions={columnList.map((col) => col.columnId)}
        />
      </div>
    </div>
  )
}
