import { json } from '@remix-run/cloudflare'
import type {
  ActionFunction,
  LoaderFunction,
  MetaFunction,
  LinksFunction
} from '@remix-run/cloudflare'
import {
  Link,
  useActionData,
  useLoaderData,
  useNavigation
} from '@remix-run/react'
import { useState, useEffect } from 'react'
import { format, parseISO } from 'date-fns'
import { ContentContainer, PageWrapper, Title } from '~/components/Common'
import SmallFormContainer from '~/components/form/SmallFormContainer'
import type { WoWLoaderData, WoWServerRegion } from '~/requests/WoW/types'
import { useTypedSelector } from '~/redux/useTypedSelector'
import { getUserSessionData } from '~/sessions.server'
import type { ColumnList } from '~/components/types'
import type {
  WeeklyPriceGroupDeltaResponse,
  WeeklyPriceGroupDeltaProps,
  ItemData,
  PriceGroup
} from '~/requests/WoW/WeeklyPriceGroupDelta'
import WeeklyPriceGroupDelta from '~/requests/WoW/WeeklyPriceGroupDelta'
import PriceQuantityChartPopup from '~/components/Charts/PriceQuantityChartPopup'
import ErrorPopup from '~/components/Common/ErrorPopup'
import DateRangeControls from '~/components/WoW/DateRangeControls'
import ItemDetailsTable from '~/components/WoW/ItemDetailsTable'
import GroupSelector from '~/components/WoW/GroupSelector'
import DeltaChartContainer from '~/components/WoW/DeltaChartContainer'
import PriceQuantityAnalysis from '~/components/WoW/PriceQuantityAnalysis'
import RequestDataSection from '~/components/WoW/RequestDataSection'
import ImportSection from '~/components/WoW/ImportSection'
import PriceGroupsSection from '~/components/WoW/PriceGroupsSection'
import RequestPreview from '~/components/WoW/RequestPreview'
import WeeklyDeltaRegionToggle from '~/components/WoW/WeeklyDeltaRegionToggle'
import { validateServerAndRegion } from '~/utils/WoWServers'
import { getOribosLink } from '~/components/utilities/getOribosLink'
import { getSaddlebagWoWLink } from '~/components/utilities/getSaddlebagWoWLink'
import { getWowheadLink } from '~/components/utilities/getWowheadLink'

// Overwrite default meta in the root.tsx
export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    { title: 'Saddlebag Exchange: WoW Weekly Price Group Delta Analysis' },
    { name: 'viewport', content: 'width=device-width,initial-scale=1' },
    {
      name: 'description',
      content:
        'WoW New Raid Investment Analysis! View weekly price changes for investment opportunities!'
    }
  ]
}

// Add keyframe animation for the pulsing effect
const styles = `
@keyframes pulse-border {
  0% {
    box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.7);
  }
  70% {
    box-shadow: 0 0 0 10px rgba(59, 130, 246, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
  }
}

.pulse {
  animation: pulse-border 2s infinite;
}
`

// Overwrite default links in the root.tsx
export const links: LinksFunction = () => [
  {
    tagName: 'link',
    rel: 'canonical',
    href: 'https://saddlebagexchange.com/wow/weekly-price-group-delta'
  },
  {
    rel: 'stylesheet',
    href: `data:text/css,${encodeURIComponent(styles)}`
  }
]

// Loader function to get session data
export const loader: LoaderFunction = async ({ request }) => {
  const { getWoWSessionData } = await getUserSessionData(request)
  const { server, region } = getWoWSessionData()

  if (!region || !server) {
    throw new Error(
      'Please configure your WoW settings in the user settings page'
    )
  }

  return json<WoWLoaderData>({
    wowRealm: server,
    wowRegion: region
  })
}

// Action function to handle form submission
export const action: ActionFunction = async ({ request }) => {
  const { getWoWSessionData } = await getUserSessionData(request)
  const formData = await request.formData()
  const selectedRegion = formData.get('region')
  if (
    selectedRegion !== null &&
    selectedRegion !== 'NA' &&
    selectedRegion !== 'EU'
  ) {
    return json(
      { exception: 'Choose North America or Europe.' },
      { status: 400 }
    )
  }
  const region = selectedRegion ?? getWoWSessionData().region
  const startYear = Number.parseInt(formData.get('startYear') as string)
  const startMonth = Number.parseInt(formData.get('startMonth') as string)
  const startDay = Number.parseInt(formData.get('startDay') as string)
  const endYear = Number.parseInt(formData.get('endYear') as string)
  const endMonth = Number.parseInt(formData.get('endMonth') as string)
  const endDay = Number.parseInt(formData.get('endDay') as string)
  const priceGroups = JSON.parse(
    formData.get('priceGroups') as string
  ) as PriceGroup[]
  const shortTerm = formData.get('shortTerm') === 'true'

  const search = {
    region,
    start_year: startYear,
    start_month: startMonth,
    start_day: startDay,
    end_year: endYear,
    end_month: endMonth,
    end_day: endDay,
    price_groups: priceGroups,
    short_term: shortTerm
  }

  try {
    const response = await WeeklyPriceGroupDelta(search)

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}`)
    }

    const data = await response.json()
    if ('exception' in data) {
      return json({ exception: data.exception })
    }
    return json({ data, search })
  } catch (error) {
    return json({
      exception:
        error instanceof Error ? error.message : 'An unknown error occurred'
    })
  }
}

type ActionResponse =
  | {
      data: WeeklyPriceGroupDeltaResponse
      search: WeeklyPriceGroupDeltaProps & { region: WoWServerRegion }
    }
  | { exception: string }

const isErrorResponse = (
  data: ActionResponse
): data is { exception: string } => {
  return 'exception' in data
}

// Main component
const Index = () => {
  const { wowRegion } = useLoaderData<WoWLoaderData>()
  const { darkmode } = useTypedSelector((state) => state.user)
  const transition = useNavigation()
  const actionData = useActionData<ActionResponse>()
  const [editingResult, setEditingResult] = useState<ActionResponse>()
  const [priceGroups, setPriceGroups] = useState<PriceGroup[]>([])
  const [formError, setFormError] = useState<string | undefined>(undefined)
  const [showErrorPopup, setShowErrorPopup] = useState(false)
  const [localError, setLocalError] = useState<string | undefined>(undefined)
  const [showLocalErrorPopup, setShowLocalErrorPopup] = useState(false)
  const [startDate, setStartDate] = useState<Date>(new Date(2025, 0, 1))
  const [endDate, setEndDate] = useState<Date>(new Date())
  const [region, setRegion] = useState(wowRegion)
  const [shortTerm, setShortTerm] = useState(false)

  const pageTitle = `Weekly Price Group Delta Analysis - ${region}`

  // Show error from action data
  useEffect(() => {
    if (actionData && isErrorResponse(actionData)) {
      setFormError(actionData.exception)
      setShowErrorPopup(true)
    } else {
      setFormError(undefined)
      setShowErrorPopup(false)
    }
  }, [actionData])

  // Clear errors when form is submitted
  useEffect(() => {
    if (transition.state === 'submitting') {
      setFormError(undefined)
      setShowErrorPopup(false)
      setLocalError(undefined)
      setShowLocalErrorPopup(false)
    }
  }, [transition.state])

  if (
    actionData &&
    !isErrorResponse(actionData) &&
    actionData !== editingResult
  ) {
    const { data, search } = actionData
    const start = new Date(
      search.start_year,
      search.start_month - 1,
      search.start_day
    )
    const end = new Date(search.end_year, search.end_month - 1, search.end_day)
    return (
      <Results
        data={data}
        pageTitle={`Weekly Price Group Delta Analysis - ${search.region}`}
        region={search.region}
        darkMode={darkmode}
        searchSummary={`${search.region} · ${format(
          start,
          'yyyy-MM-dd'
        )} → ${format(end, 'yyyy-MM-dd')}`}
        onEditSearch={() => {
          setRegion(search.region)
          setStartDate(start)
          setEndDate(end)
          setPriceGroups(search.price_groups)
          setShortTerm(Boolean(search.short_term))
          setEditingResult(actionData)
        }}
      />
    )
  }

  return (
    <PageWrapper>
      <SmallFormContainer
        hideSubmitButton={true}
        title={pageTitle}
        loading={transition.state === 'submitting'}
        error={formError}
        onClick={(e) => e.preventDefault()}>
        {/* Row with See Recommended Searches and Import Configuration */}
        <div className="flex justify-between items-center mb-4">
          <Link
            to="/wow/weekly-price-group-delta-recommended"
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md transform transition-all duration-200 hover:scale-105 flex items-center gap-2">
            ← See Recommended Searches
          </Link>
          <ImportSection
            onImport={(data) => {
              if (data.region === 'NA' || data.region === 'EU') {
                setRegion(data.region)
              }
              if (data.start_year && data.start_month && data.start_day) {
                setStartDate(
                  new Date(
                    data.start_year,
                    data.start_month - 1,
                    data.start_day
                  )
                )
              }
              if (data.end_year && data.end_month && data.end_day) {
                setEndDate(
                  new Date(data.end_year, data.end_month - 1, data.end_day)
                )
              }
              if (data.price_groups) setPriceGroups(data.price_groups)
              if (data.short_term !== undefined) setShortTerm(data.short_term)
            }}
          />
        </div>
        <div className="space-y-4 mb-4">
          <WeeklyDeltaRegionToggle region={region} onChange={setRegion} />
          <input type="hidden" name="region" value={region} />
          {/* Date Range Inputs */}
          <div className="space-y-4">
            <div>
              <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                Start Date
              </h4>
              <div>
                <label
                  htmlFor="startDate"
                  className="block text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                  Start Date
                </label>
                <input
                  type="date"
                  id="startDate"
                  value={format(startDate, 'yyyy-MM-dd')}
                  onChange={(e) => {
                    if (e.target.value) {
                      const newStart = parseISO(e.target.value)
                      setStartDate(newStart)
                      // Ensure end date is not before start date
                      if (endDate && newStart > endDate) {
                        setEndDate(newStart)
                      }
                    }
                  }}
                  className="w-full p-2 border rounded text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            <div>
              <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                End Date
              </h4>
              <div>
                <label
                  htmlFor="endDate"
                  className="block text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                  End Date
                </label>
                <input
                  type="date"
                  id="endDate"
                  min={format(startDate, 'yyyy-MM-dd')}
                  value={format(endDate, 'yyyy-MM-dd')}
                  onChange={(e) => {
                    if (e.target.value) {
                      const newEnd = parseISO(e.target.value)
                      setEndDate(newEnd)
                      // Ensure start date is not after end date
                      if (startDate && newEnd < startDate) {
                        setStartDate(newEnd)
                      }
                    }
                  }}
                  className="w-full p-2 border rounded text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          <input
            type="hidden"
            name="startYear"
            value={startDate.getFullYear()}
          />
          <input
            type="hidden"
            name="startMonth"
            value={startDate.getMonth() + 1}
          />
          <input type="hidden" name="startDay" value={startDate.getDate()} />
          <input type="hidden" name="endYear" value={endDate.getFullYear()} />
          <input type="hidden" name="endMonth" value={endDate.getMonth() + 1} />
          <input type="hidden" name="endDay" value={endDate.getDate()} />

          {/* Short Term Checkbox */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="shortTerm"
              checked={shortTerm}
              onChange={(e) => setShortTerm(e.target.checked)}
              className="form-checkbox h-4 w-4 text-blue-500"
            />
            <label htmlFor="shortTerm" className="text-sm font-medium">
              Short Term
            </label>
          </div>

          <input type="hidden" name="shortTerm" value={shortTerm.toString()} />

          <PriceGroupsSection
            priceGroups={priceGroups}
            onPriceGroupsChange={setPriceGroups}
            onError={(err) => {
              setLocalError(err)
              setShowLocalErrorPopup(!!err)
            }}
            isSubmitting={transition.state === 'submitting'}
          />

          <input
            type="hidden"
            name="priceGroups"
            value={JSON.stringify(priceGroups)}
          />

          <RequestPreview
            region={region}
            startYear={startDate.getFullYear()}
            startMonth={startDate.getMonth() + 1}
            startDay={startDate.getDate()}
            endYear={endDate.getFullYear()}
            endMonth={endDate.getMonth() + 1}
            endDay={endDate.getDate()}
            priceGroups={priceGroups}
            shortTerm={shortTerm}
          />
        </div>
      </SmallFormContainer>

      {/* Error Popup for server errors */}
      {formError && showErrorPopup && (
        <ErrorPopup
          error={formError}
          onClose={() => setShowErrorPopup(false)}
        />
      )}

      {/* Error Popup for local validation errors */}
      {localError && showLocalErrorPopup && (
        <ErrorPopup
          error={localError}
          onClose={() => setShowLocalErrorPopup(false)}
        />
      )}
    </PageWrapper>
  )
}

// Results component
const Results = ({
  data,
  pageTitle,
  darkMode,
  searchSummary,
  region,
  onEditSearch
}: {
  data: WeeklyPriceGroupDeltaResponse
  pageTitle: string
  darkMode: boolean
  searchSummary: string
  region: WoWServerRegion
  onEditSearch: () => void
}) => {
  const [selectedGroup, setSelectedGroup] = useState<string>('All')
  const [requestedDate, setSelectedDate] = useState<string>('')
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [minYAxis, setMinYAxis] = useState<number | null>(null)
  const [maxYAxis, setMaxYAxis] = useState<number | null>(null)
  const { wowRealm, wowRegion } = useLoaderData<WoWLoaderData>()
  const linkRealm =
    region === wowRegion
      ? wowRealm
      : validateServerAndRegion(region, undefined, undefined).server
  const [visibleItems, setVisibleItems] = useState<Record<string, boolean>>({})
  const [showPriceQuantityCharts, setShowPriceQuantityCharts] = useState(false)
  const [selectedItemForChart, setSelectedItemForChart] = useState<
    string | null
  >(null)
  const [visibilityFilter, setVisibilityFilter] = useState('')

  // Get all unique timestamps across all groups
  const allTimestamps = Array.from(
    new Set(
      Object.values(data).flatMap((groupData) => Object.keys(groupData.deltas))
    )
  ).sort()

  // Initialize selected dates to full range
  useEffect(() => {
    if (allTimestamps.length <= 0) {
      return
    }
    setStartDate((current) => current || allTimestamps[0])
    setEndDate((current) => current || allTimestamps[allTimestamps.length - 1])
  }, [allTimestamps])

  // Filter timestamps based on date range
  const filteredTimestamps = allTimestamps.filter(
    (timestamp) => timestamp >= startDate && timestamp <= endDate
  )

  const selectedDate = filteredTimestamps.includes(requestedDate)
    ? requestedDate
    : filteredTimestamps[filteredTimestamps.length - 1] ?? ''
  const groups = Object.keys(data)
  const groupItemCounts = Object.fromEntries(
    Object.entries(data).map(([name, group]) => [
      name,
      Object.keys(group.item_data).length
    ])
  )
  const matchedItems = Object.values(groupItemCounts).reduce(
    (total, count) => total + count,
    0
  )

  // Format timestamp into YYYY-MM-DD
  const formatTimestamp = (timestamp: string) => {
    const dateStr = timestamp.padStart(8, '0') // Ensure 8 digits
    const year = dateStr.slice(0, 4)
    const month = dateStr.slice(4, 6)
    const day = dateStr.slice(6, 8)
    return `${year}-${month}-${day}`
  }

  // Initialize visible items when group changes
  useEffect(() => {
    if (selectedGroup === 'All') {
      // For 'All' view, show all groups
      const newVisibleItems: Record<string, boolean> = {}
      Object.keys(data).forEach((groupName) => {
        newVisibleItems[groupName] = true
      })
      setVisibleItems(newVisibleItems)
      return
    }
    // For specific group view, show average and conditionally show items
    const newVisibleItems: Record<string, boolean> = {
      [`${selectedGroup} (Average)`]: true
    }
    const groupData = data[selectedGroup]
    const itemCount = Object.keys(groupData.item_data).length
    // Automatically hide items if there are more than 75 so chart is not too cluttered
    const defaultVisibility = itemCount <= 75

    Object.keys(groupData.item_data).forEach((itemId) => {
      newVisibleItems[groupData.item_names[itemId]] = defaultVisibility
    })
    setVisibleItems(newVisibleItems)
  }, [selectedGroup, data])

  // Only show item details if a specific group is selected
  const showItemDetails = selectedGroup !== 'All'
  const groupData = showItemDetails ? data[selectedGroup] : null

  // Helper function to get data for a specific timestamp
  const getDataForTimestamp = (itemData: ItemData, timestamp: string) => {
    return itemData.weekly_data.find((d) => d.t.toString() === timestamp)
  }

  const showFallbackColumns =
    !!groupData &&
    !Object.values(groupData.item_data).some((item) => {
      const weeklyData = getDataForTimestamp(item, selectedDate)
      return weeklyData?.tsmP != null || weeklyData?.tsmQ != null
    })

  // Table columns for item details
  const columnList: Array<ColumnList<ItemData>> = [
    {
      columnId: 'visibility',
      header: 'Show in Chart',
      accessor: ({ row }) => {
        if (!groupData) return null
        const itemName = groupData.item_names[row.itemID]
        return (
          <input
            type="checkbox"
            checked={visibleItems[itemName]}
            onChange={() => {
              setVisibleItems((prev) => ({
                ...prev,
                [itemName]: !prev[itemName]
              }))
            }}
            className="form-checkbox h-4 w-4 text-blue-500"
          />
        )
      }
    },
    { columnId: 'itemName', header: 'Item Name' },
    // { columnId: 'itemID', header: 'Item ID' },
    {
      columnId: 'price',
      header: `Price (${formatTimestamp(selectedDate)})`,
      dataAccessor: (row) => getDataForTimestamp(row, selectedDate)?.p,
      accessor: ({ row }) => {
        const data = getDataForTimestamp(row, selectedDate)
        return <span>{data ? data.p.toLocaleString() : 'N/A'}</span>
      },
      sortUndefined: 'last'
    },
    {
      columnId: 'delta',
      header: `Delta % (${formatTimestamp(selectedDate)})`,
      dataAccessor: (row) => getDataForTimestamp(row, selectedDate)?.delta,
      accessor: ({ row }) => {
        const data = getDataForTimestamp(row, selectedDate)
        return <span>{data ? `${data.delta.toFixed(2)}%` : 'N/A'}</span>
      },
      sortUndefined: 'last'
    },
    {
      columnId: 'quantity',
      header: `Quantity (${formatTimestamp(selectedDate)})`,
      dataAccessor: (row) => getDataForTimestamp(row, selectedDate)?.q,
      accessor: ({ row }) => {
        const data = getDataForTimestamp(row, selectedDate)
        return <span>{data ? data.q.toLocaleString() : 'N/A'}</span>
      },
      sortUndefined: 'last'
    },
    {
      columnId: 'tsmP',
      header: `TSM Price (${formatTimestamp(selectedDate)})`,
      dataAccessor: (row) =>
        getDataForTimestamp(row, selectedDate)?.tsmP ?? null,
      accessor: ({ row }) => {
        const data = getDataForTimestamp(row, selectedDate)
        return (
          <span>
            {data && data.tsmP != null ? data.tsmP.toLocaleString() : 'N/A'}
          </span>
        )
      },
      sortUndefined: 'last'
    },
    {
      columnId: 'tsmQ',
      header: `TSM Sales (${formatTimestamp(selectedDate)})`,
      dataAccessor: (row) =>
        getDataForTimestamp(row, selectedDate)?.tsmQ ?? null,
      accessor: ({ row }) => {
        const data = getDataForTimestamp(row, selectedDate)
        return (
          <span>
            {data && data.tsmQ != null ? data.tsmQ.toLocaleString() : 'N/A'}
          </span>
        )
      },
      sortUndefined: 'last'
    },
    {
      columnId: 'datedMarketshare',
      header: `Marketshare (${formatTimestamp(selectedDate)})`,
      dataAccessor: (row) => {
        const data = getDataForTimestamp(row, selectedDate)
        return data?.p != null && data.tsmQ != null
          ? data.p * data.tsmQ
          : undefined
      },
      accessor: ({ row }) => {
        const data = getDataForTimestamp(row, selectedDate)
        return (
          <span>
            {data?.p != null && data.tsmQ != null
              ? (data.p * data.tsmQ).toLocaleString()
              : 'N/A'}
          </span>
        )
      },
      sortUndefined: 'last'
    },
    {
      columnId: 'priceQuantity',
      header: 'Price V Quantity',
      accessor: ({ row }) => {
        if (!groupData) return null
        return (
          <button
            type="button"
            onClick={() => setSelectedItemForChart(row.itemID.toString())}
            className="bg-black hover:bg-gray-800 text-white px-3 py-1 rounded text-sm">
            Price V Quantity
          </button>
        )
      }
    },
    {
      columnId: 'links',
      header: 'Links',
      accessor: ({ row }) => {
        return (
          <div className="flex space-x-2">
            {getSaddlebagWoWLink('Item-Data')({ row })}
            <span className="text-gray-400">|</span>
            {getOribosLink(linkRealm.name, 'TUJ', region)({ row })}
            <span className="text-gray-400">|</span>
            {getWowheadLink('WoWHead')({ row })}
          </div>
        )
      }
    }
  ]

  if (showFallbackColumns) {
    columnList.push(
      { columnId: 'marketshare', header: 'Marketshare' },
      { columnId: 'historicPrice', header: 'TSM Avg Price' },
      { columnId: 'salesPerDay', header: 'TSM Sales' }
    )
  }

  return (
    <PageWrapper>
      <Title title={pageTitle} />
      <p className="px-2 sm:px-4 mb-2 text-sm text-gray-600 dark:text-gray-300">
        Weekly Data · {searchSummary} · {groups.length}{' '}
        {groups.length === 1 ? 'group' : 'groups'} ({matchedItems} matched{' '}
        {matchedItems === 1 ? 'item' : 'items'})
      </p>
      <ContentContainer>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 mb-2">
            <Link
              to="/wow/weekly-price-group-delta"
              reloadDocument
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md transform transition-all duration-200 hover:scale-105 flex items-center gap-2">
              ← New Search
            </Link>
            <button
              type="button"
              onClick={onEditSearch}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md">
              ← Edit This Search
            </button>
            <Link
              to="/wow/weekly-price-group-delta-recommended"
              aria-label="See recommended searches"
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md transform transition-all duration-200 hover:scale-105 flex items-center gap-2">
              ← See Recommended Searches
            </Link>
          </div>

          {/* Date Range Controls */}
          {allTimestamps.length === 0 && (
            <p
              role="status"
              className="rounded-lg bg-amber-50 dark:bg-amber-900/30 p-4 text-sm text-amber-900 dark:text-amber-100">
              No weekly snapshots are available in this date range.
            </p>
          )}
          {allTimestamps.length > 0 && (
            <DateRangeControls
              startDate={startDate}
              endDate={endDate}
              allTimestamps={allTimestamps}
              onStartDateChange={setStartDate}
              onEndDateChange={setEndDate}
              formatTimestamp={formatTimestamp}
            />
          )}

          {/* Group selector */}
          <GroupSelector
            selectedGroup={selectedGroup}
            groups={groups}
            itemCounts={groupItemCounts}
            onGroupSelect={setSelectedGroup}
            darkMode={darkMode}
          />

          {/* Chart and Controls Container */}
          {allTimestamps.length > 0 && (
            <DeltaChartContainer
              data={data}
              selectedGroup={selectedGroup}
              startDate={startDate}
              endDate={endDate}
              darkMode={darkMode}
              minYAxis={minYAxis}
              maxYAxis={maxYAxis}
              onMinYAxisChange={setMinYAxis}
              onMaxYAxisChange={setMaxYAxis}
              visibleItems={visibleItems}
              visibilityFilter={visibilityFilter}
              onVisibleItemsChange={setVisibleItems}
              onVisibilityFilterChange={setVisibilityFilter}
              filteredTimestamps={filteredTimestamps}
              formatTimestamp={formatTimestamp}
            />
          )}

          {/* Price vs Quantity Analysis */}
          {showItemDetails && groupData && (
            <PriceQuantityAnalysis
              showPriceQuantityCharts={showPriceQuantityCharts}
              setShowPriceQuantityCharts={setShowPriceQuantityCharts}
              groupData={groupData}
              visibleItems={visibleItems}
              darkMode={darkMode}
            />
          )}

          {/* Item details table */}
          {showItemDetails && groupData && (
            <ItemDetailsTable
              data={Object.values(groupData.item_data)}
              columnList={columnList}
              selectedDate={selectedDate}
              formatTimestamp={formatTimestamp}
              selectedGroup={selectedGroup}
              setSelectedDate={setSelectedDate}
              filteredTimestamps={filteredTimestamps}
              getDataForTimestamp={getDataForTimestamp}
            />
          )}

          {/* Price vs Quantity Chart Popup */}
          {selectedItemForChart && groupData && (
            <PriceQuantityChartPopup
              onClose={() => setSelectedItemForChart(null)}
              weeklyData={groupData.item_data[selectedItemForChart].weekly_data}
              darkMode={darkMode}
              itemName={groupData.item_names[selectedItemForChart]}
            />
          )}

          {/* Request Data Section */}
          <RequestDataSection
            data={data}
            wowRegion={region}
            startDate={startDate}
            endDate={endDate}
            darkMode={darkMode}
          />
        </div>
      </ContentContainer>
    </PageWrapper>
  )
}

export default Index
