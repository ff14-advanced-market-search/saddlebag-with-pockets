import type {
  ActionFunction,
  LoaderFunction,
  MetaFunction
} from '@remix-run/cloudflare'
import { json } from '@remix-run/cloudflare'
import {
  Link,
  useActionData,
  useLoaderData,
  useNavigation
} from '@remix-run/react'
import { useEffect, useMemo, useState } from 'react'
import { PageWrapper } from '~/components/Common'
import ErrorPopup from '~/components/Common/ErrorPopup'
import { ToolTip } from '~/components/Common/InfoToolTip'
import SmallFormContainer from '~/components/form/SmallFormContainer'
import ForeverDeltaResults from '~/components/WoWForever/WeeklyPriceDelta/ForeverDeltaResults'
import ImportSection, {
  type ForeverImportData
} from '~/components/WoWForever/WeeklyPriceDelta/ImportSection'
import PriceGroupsSection, {
  createForeverPriceGroupEntry,
  type ForeverPriceGroupEntry
} from '~/components/WoWForever/WeeklyPriceDelta/PriceGroupsSection'
import RequestPreview from '~/components/WoWForever/WeeklyPriceDelta/RequestPreview'
import { useTypedSelector } from '~/redux/useTypedSelector'
import WoWForeverWeeklyPriceGroupDelta from '~/requests/WoWForever/WeeklyPriceGroupDelta'
import { getUserSessionData } from '~/sessions.server'
import {
  getHomeForeverAuctionHouseId,
  type WoWForeverRegion
} from '~/utils/WoWForever'
import {
  DEFAULT_FOREVER_END_DAY,
  DEFAULT_FOREVER_END_MONTH,
  DEFAULT_FOREVER_END_YEAR,
  DEFAULT_FOREVER_START_DATE,
  DEFAULT_FOREVER_START_YEAR,
  DEFAULT_FOREVER_START_MONTH,
  DEFAULT_FOREVER_START_DAY,
  formatDatePartsToIso,
  isDefaultEndDate,
  isForeverDeltaExceptionResponse,
  isStartAfterEnd,
  isValidDateParts,
  normalizeForeverRegion,
  parseIsoDateParts,
  validateForeverPriceGroups,
  type ForeverPriceGroup,
  type ForeverWeeklyPriceGroupDeltaData,
  type ForeverWeeklyPriceGroupDeltaRequest
} from '~/utils/WoWForever/weeklyPriceGroupDelta'

const PAGE_TITLE = 'WoW Forever Weekly Price Group Delta'

export interface ForeverDeltaLoaderData {
  region: WoWForeverRegion
  homeAuctionHouseId: number
  dailyData: boolean
}

export type ForeverDeltaActionData =
  | {
      data: ForeverWeeklyPriceGroupDeltaData
      request: ForeverWeeklyPriceGroupDeltaRequest
    }
  | {
      exception: string
      request?: ForeverWeeklyPriceGroupDeltaRequest
    }

const parseOptionalIntField = (
  value: FormDataEntryValue | null
): number | null => {
  if (value === null) return null
  const trimmed = String(value).trim()
  if (!trimmed) return null
  if (!/^-?\d+$/.test(trimmed)) return Number.NaN
  return Number.parseInt(trimmed, 10)
}

const parseBooleanFlag = (
  value: FormDataEntryValue | string | null
): boolean => {
  if (value === null) return false
  const normalized = String(value).trim().toLowerCase()
  return normalized === 'true' || normalized === 'on' || normalized === '1'
}

export const meta: MetaFunction = () => {
  return [
    { charset: 'utf-8' },
    { title: 'Saddlebag Exchange: WoW Forever Weekly Price Group Delta' },
    { name: 'viewport', content: 'width=device-width,initial-scale=1' },
    {
      name: 'description',
      content:
        'Analyze WoW Forever weekly auction house price group deltas, copper-precision prices, and market trends across Classic herbs, ore, bars, consumables, and trade goods.'
    },
    {
      tagName: 'link',
      rel: 'canonical',
      href: 'https://saddlebagexchange.com/wow-forever/weekly-price-group-delta'
    }
  ]
}

export const loader: LoaderFunction = async ({ request }) => {
  const session = await getUserSessionData(request)
  const {
    region: sessionRegion,
    faction,
    ruleset
  } = session.getWoWForeverSessionData()
  const params = new URL(request.url).searchParams
  const urlRegion = normalizeForeverRegion(params.get('region'))
  const dailyData = parseBooleanFlag(
    params.get('daily_data') ?? params.get('daily')
  )

  return json<ForeverDeltaLoaderData>({
    region: urlRegion ?? sessionRegion,
    homeAuctionHouseId: getHomeForeverAuctionHouseId(faction, ruleset),
    dailyData
  })
}

export const action: ActionFunction = async ({ request }) => {
  const session = await getUserSessionData(request)
  const { region: sessionRegion } = session.getWoWForeverSessionData()
  const formData = await request.formData()

  const rawRegion = formData.get('region')
  const region =
    rawRegion === null || String(rawRegion).trim() === ''
      ? sessionRegion
      : normalizeForeverRegion(String(rawRegion))

  if (!region) {
    return json<ForeverDeltaActionData>({
      exception: 'Region must be either NA or EU.'
    })
  }

  const startYear = parseOptionalIntField(formData.get('startYear'))
  const startMonth = parseOptionalIntField(formData.get('startMonth'))
  const startDay = parseOptionalIntField(formData.get('startDay'))

  if (
    startYear === null ||
    startMonth === null ||
    startDay === null ||
    !isValidDateParts({ year: startYear, month: startMonth, day: startDay })
  ) {
    return json<ForeverDeltaActionData>({
      exception: 'Start date must be a valid calendar date.'
    })
  }

  const rawEndYear = parseOptionalIntField(formData.get('endYear'))
  const rawEndMonth = parseOptionalIntField(formData.get('endMonth'))
  const rawEndDay = parseOptionalIntField(formData.get('endDay'))

  const endFields = [rawEndYear, rawEndMonth, rawEndDay]
  const providedEndCount = endFields.filter((v) => v !== null).length
  if (providedEndCount > 0 && providedEndCount < 3) {
    return json<ForeverDeltaActionData>({
      exception:
        'Provide a complete end date (year, month, day) or leave it blank to use the latest data.'
    })
  }

  const endYear = rawEndYear ?? DEFAULT_FOREVER_END_YEAR
  const endMonth = rawEndMonth ?? DEFAULT_FOREVER_END_MONTH
  const endDay = rawEndDay ?? DEFAULT_FOREVER_END_DAY

  if (!isValidDateParts({ year: endYear, month: endMonth, day: endDay })) {
    return json<ForeverDeltaActionData>({
      exception: 'End date must be a valid calendar date.'
    })
  }

  if (
    isStartAfterEnd(
      { year: startYear, month: startMonth, day: startDay },
      { year: endYear, month: endMonth, day: endDay }
    )
  ) {
    return json<ForeverDeltaActionData>({
      exception: 'Start date must be on or before end date.'
    })
  }

  const priceGroupsRaw = formData.get('priceGroups')
  if (typeof priceGroupsRaw !== 'string' || !priceGroupsRaw.trim()) {
    return json<ForeverDeltaActionData>({
      exception: 'Please add at least one price group.'
    })
  }

  let parsedPriceGroups: unknown
  try {
    parsedPriceGroups = JSON.parse(priceGroupsRaw)
  } catch {
    return json<ForeverDeltaActionData>({
      exception: 'Price groups payload is not valid JSON.'
    })
  }

  const groupsError = validateForeverPriceGroups(parsedPriceGroups)
  if (groupsError) {
    return json<ForeverDeltaActionData>({
      exception: groupsError
    })
  }

  const dailyData = parseBooleanFlag(
    formData.get('dailyData') ?? formData.get('daily_data')
  )

  const requestPayload: ForeverWeeklyPriceGroupDeltaRequest = {
    region,
    start_year: startYear,
    start_month: startMonth,
    start_day: startDay,
    end_year: endYear,
    end_month: endMonth,
    end_day: endDay,
    daily_data: dailyData,
    price_groups: parsedPriceGroups as ForeverPriceGroup[]
  }

  try {
    const response = await WoWForeverWeeklyPriceGroupDelta(requestPayload)
    if (isForeverDeltaExceptionResponse(response)) {
      return json<ForeverDeltaActionData>({
        exception: response.exception,
        request: requestPayload
      })
    }

    return json<ForeverDeltaActionData>({
      data: response,
      request: requestPayload
    })
  } catch {
    return json<ForeverDeltaActionData>({
      exception: `Failed to load WoW Forever ${
        dailyData ? 'daily' : 'weekly'
      } price group delta data. Please try again shortly.`,
      request: requestPayload
    })
  }
}

export default function ForeverWeeklyPriceGroupDeltaRoute() {
  const loaderData = useLoaderData<ForeverDeltaLoaderData>()
  const actionData = useActionData<ForeverDeltaActionData>()
  const transition = useNavigation()
  const { darkmode } = useTypedSelector((state) => state.user)

  const [region, setRegion] = useState<WoWForeverRegion>(loaderData.region)
  const [startDate, setStartDate] = useState(DEFAULT_FOREVER_START_DATE)
  const [endDate, setEndDate] = useState('')
  const [dailyData, setDailyData] = useState<boolean>(loaderData.dailyData)
  const [groupEntries, setGroupEntries] = useState<ForeverPriceGroupEntry[]>([])
  const priceGroups = useMemo(
    () => groupEntries.map((entry) => entry.group),
    [groupEntries]
  )
  const [showForm, setShowForm] = useState(true)
  const [localError, setLocalError] = useState<string | undefined>(undefined)
  const [showLocalErrorPopup, setShowLocalErrorPopup] = useState(false)
  const [serverError, setServerError] = useState<string | undefined>(undefined)
  const [showServerErrorPopup, setShowServerErrorPopup] = useState(false)

  const applyRequestToForm = (req: ForeverWeeklyPriceGroupDeltaRequest) => {
    setRegion(req.region)
    setStartDate(
      formatDatePartsToIso({
        year: req.start_year,
        month: req.start_month,
        day: req.start_day
      })
    )
    const endParts = {
      year: req.end_year ?? DEFAULT_FOREVER_END_YEAR,
      month: req.end_month ?? DEFAULT_FOREVER_END_MONTH,
      day: req.end_day ?? DEFAULT_FOREVER_END_DAY
    }
    setEndDate(isDefaultEndDate(endParts) ? '' : formatDatePartsToIso(endParts))
    setDailyData(Boolean(req.daily_data))
    setGroupEntries(req.price_groups.map(createForeverPriceGroupEntry))
  }

  useEffect(() => {
    if (!actionData) return
    if ('data' in actionData) {
      applyRequestToForm(actionData.request)
      setShowForm(false)
      setServerError(undefined)
      setShowServerErrorPopup(false)
      return
    }
    if ('exception' in actionData) {
      if (actionData.request) {
        applyRequestToForm(actionData.request)
      }
      setShowForm(true)
      setServerError(actionData.exception)
      setShowServerErrorPopup(true)
    }
  }, [actionData])

  useEffect(() => {
    if (transition.state === 'submitting') {
      setLocalError(undefined)
      setShowLocalErrorPopup(false)
      setServerError(undefined)
      setShowServerErrorPopup(false)
    }
  }, [transition.state])

  const handleImport = (data: ForeverImportData) => {
    if (data.region) {
      setRegion(data.region)
    }
    setStartDate(
      formatDatePartsToIso({
        year: data.start_year,
        month: data.start_month,
        day: data.start_day
      })
    )
    if (
      data.end_year !== undefined &&
      data.end_month !== undefined &&
      data.end_day !== undefined
    ) {
      const endParts = {
        year: data.end_year,
        month: data.end_month,
        day: data.end_day
      }
      setEndDate(
        isDefaultEndDate(endParts) ? '' : formatDatePartsToIso(endParts)
      )
    } else {
      setEndDate('')
    }
    setDailyData(Boolean(data.daily_data))
    setGroupEntries(data.price_groups.map(createForeverPriceGroupEntry))
    setLocalError(undefined)
    setShowLocalErrorPopup(false)
  }

  const handleEditSearch = () => {
    if (actionData && 'request' in actionData && actionData.request) {
      applyRequestToForm(actionData.request)
    }
    setShowForm(true)
  }

  const parsedStart = parseIsoDateParts(startDate)
  const parsedEnd = endDate ? parseIsoDateParts(endDate) : null

  const startYear = parsedStart?.year ?? DEFAULT_FOREVER_START_YEAR
  const startMonth = parsedStart?.month ?? DEFAULT_FOREVER_START_MONTH
  const startDay = parsedStart?.day ?? DEFAULT_FOREVER_START_DAY
  const endYear = parsedEnd?.year ?? DEFAULT_FOREVER_END_YEAR
  const endMonth = parsedEnd?.month ?? DEFAULT_FOREVER_END_MONTH
  const endDay = parsedEnd?.day ?? DEFAULT_FOREVER_END_DAY

  if (actionData && 'data' in actionData && !showForm) {
    const resultsTitle = actionData.request.daily_data
      ? 'WoW Forever Daily Price Group Delta'
      : PAGE_TITLE
    return (
      <ForeverDeltaResults
        data={actionData.data}
        request={actionData.request}
        pageTitle={resultsTitle}
        darkMode={darkmode}
        homeAuctionHouseId={loaderData.homeAuctionHouseId}
        onEditSearch={handleEditSearch}
      />
    )
  }

  return (
    <PageWrapper>
      <SmallFormContainer
        hideSubmitButton={true}
        title={PAGE_TITLE}
        description="Track weekly or daily auction house price deltas and copper-precision prices across custom Classic WoW Forever item groups and categories."
        loading={transition.state === 'submitting'}
        error={serverError ?? localError}
        onClick={(e) => e.preventDefault()}
        formProps={{
          onSubmit: (e) => {
            if (!parsedStart) {
              e.preventDefault()
              setLocalError('Start date must be a valid calendar date.')
              setShowLocalErrorPopup(true)
              return
            }
            if (endDate && !parsedEnd) {
              e.preventDefault()
              setLocalError('End date must be a valid calendar date.')
              setShowLocalErrorPopup(true)
              return
            }
            if (
              isStartAfterEnd(parsedStart, {
                year: endYear,
                month: endMonth,
                day: endDay
              })
            ) {
              e.preventDefault()
              setLocalError('Start date must be on or before end date.')
              setShowLocalErrorPopup(true)
              return
            }
            const validationError = validateForeverPriceGroups(priceGroups)
            if (validationError) {
              e.preventDefault()
              setLocalError(validationError)
              setShowLocalErrorPopup(true)
            }
          }
        }}>
        <div className="space-y-4 py-4">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <Link
              to="/wow-forever/weekly-price-group-delta-recommended"
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md transform transition-all duration-200 hover:scale-105 flex items-center gap-2 text-sm font-medium">
              ← See Recommended Searches
            </Link>
            <ImportSection onImport={handleImport} />
          </div>

          <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-3 text-xs text-amber-900 dark:text-amber-100">
            {dailyData
              ? 'WoW Forever daily price history uses copper-precision gold values (4 decimal places) and daily UTC snapshots starting in November 2026.'
              : 'WoW Forever weekly price history uses copper-precision gold values (4 decimal places) and Sunday 00:00 UTC weekly snapshots starting in November 2026.'}
          </div>

          <div>
            <div className="flex items-center gap-1 mb-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                Region
              </span>
              <ToolTip data="Select North America (NA) or Europe (EU) WoW Forever auction houses." />
            </div>
            <div className="flex gap-3">
              {(['NA', 'EU'] as WoWForeverRegion[]).map((option) => (
                <label
                  key={option}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md border cursor-pointer text-sm font-medium ${
                    region === option
                      ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200 dark:border-blue-400'
                      : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-600'
                  }`}>
                  <input
                    type="radio"
                    name="regionRadio"
                    value={option}
                    checked={region === option}
                    onChange={() => setRegion(option)}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span>
                    {option === 'NA' ? 'North America (NA)' : 'Europe (EU)'}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center gap-1 mb-1">
                <label
                  htmlFor="forever-start-date"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Start Date (UTC)
                </label>
                <ToolTip
                  data={
                    dailyData
                      ? 'First date to include in the daily delta analysis.'
                      : 'First date to include in the weekly delta analysis.'
                  }
                />
              </div>
              <input
                id="forever-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1">
                  <label
                    htmlFor="forever-end-date"
                    className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                    End Date (Optional, UTC)
                  </label>
                  <ToolTip
                    data={
                      dailyData
                        ? 'Leave blank to include all data up to the latest available daily snapshot (defaults to 2100-01-01).'
                        : 'Leave blank to include all data up to the latest available Sunday snapshot (defaults to 2100-01-01).'
                    }
                  />
                </div>
                {endDate && (
                  <button
                    type="button"
                    onClick={() => setEndDate('')}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
                    Use Latest
                  </button>
                )}
              </div>
              <input
                id="forever-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              />
              {!endDate && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Blank uses latest available data (2100-01-01).
                </p>
              )}
            </div>
          </div>

          <div className="rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-3">
            <label
              htmlFor="forever-daily-data"
              className="flex items-start gap-3 cursor-pointer">
              <input
                id="forever-daily-data"
                type="checkbox"
                name="dailyData"
                value="true"
                checked={dailyData}
                onChange={(e) => setDailyData(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm">
                <span className="font-medium text-gray-900 dark:text-gray-100 block">
                  Daily Data
                </span>
                <span className="text-xs text-gray-600 dark:text-gray-300">
                  Return daily UTC price points instead of weekly Sunday
                  aggregates.
                </span>
              </span>
            </label>
          </div>

          <input type="hidden" name="region" value={region} />
          <input type="hidden" name="startYear" value={startYear} />
          <input type="hidden" name="startMonth" value={startMonth} />
          <input type="hidden" name="startDay" value={startDay} />
          <input type="hidden" name="endYear" value={endDate ? endYear : ''} />
          <input
            type="hidden"
            name="endMonth"
            value={endDate ? endMonth : ''}
          />
          <input type="hidden" name="endDay" value={endDate ? endDay : ''} />
          <input
            type="hidden"
            name="priceGroups"
            value={JSON.stringify(priceGroups)}
          />

          <PriceGroupsSection
            groupEntries={groupEntries}
            onGroupEntriesChange={setGroupEntries}
            onError={(err) => {
              setLocalError(err)
              setShowLocalErrorPopup(Boolean(err))
            }}
            isSubmitting={transition.state === 'submitting'}
          />

          <RequestPreview
            region={region}
            startYear={startYear}
            startMonth={startMonth}
            startDay={startDay}
            endYear={endYear}
            endMonth={endMonth}
            endDay={endDay}
            dailyData={dailyData}
            priceGroups={priceGroups}
          />
        </div>
      </SmallFormContainer>

      {serverError && showServerErrorPopup && (
        <ErrorPopup
          error={serverError}
          onClose={() => setShowServerErrorPopup(false)}
        />
      )}

      {localError && showLocalErrorPopup && (
        <ErrorPopup
          error={localError}
          onClose={() => setShowLocalErrorPopup(false)}
        />
      )}
    </PageWrapper>
  )
}
