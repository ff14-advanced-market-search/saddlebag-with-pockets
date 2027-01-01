import type { FormHTMLAttributes, ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'
import ForeverWeeklyPriceGroupDeltaRoute, {
  action,
  loader,
  type ForeverDeltaActionData,
  type ForeverDeltaLoaderData
} from '~/routes/wow-forever.weekly-price-group-delta'
import RecommendedForeverWeeklyPriceGroupDelta, {
  loader as recommendedLoader
} from '~/routes/wow-forever.weekly-price-group-delta-recommended'
import ForeverDeltaChartContainer from '~/components/WoWForever/WeeklyPriceDelta/ForeverDeltaChartContainer'
import ForeverItemDetailsTable from '~/components/WoWForever/WeeklyPriceDelta/ForeverItemDetailsTable'
import ForeverPriceQuantityChart, {
  buildForeverPriceQuantityChartOptions,
  buildForeverPriceQuantityTooltipHtml
} from '~/components/WoWForever/WeeklyPriceDelta/ForeverPriceQuantityChart'
import ForeverDeltaResults from '~/components/WoWForever/WeeklyPriceDelta/ForeverDeltaResults'
import PriceGroupsSection, {
  createForeverPriceGroupEntry
} from '~/components/WoWForever/WeeklyPriceDelta/PriceGroupsSection'
import RequestDataSection from '~/components/WoWForever/WeeklyPriceDelta/RequestDataSection'
import RequestPreview from '~/components/WoWForever/WeeklyPriceDelta/RequestPreview'
import { validateForeverImportJson } from '~/components/WoWForever/WeeklyPriceDelta/ImportSection'
import { wowForeverItemsMap } from '~/utils/items/wowForeverItems'
import {
  buildForeverDeltaRequestBody,
  DEFAULT_FOREVER_END_DAY,
  DEFAULT_FOREVER_END_MONTH,
  DEFAULT_FOREVER_END_YEAR,
  filterForeverWeeklyDataByRange,
  formatForeverCsvGold,
  getForeverDatedMarketshare,
  formatForeverMoneyText,
  formatForeverTimestamp,
  isForeverWeeklyPriceGroupDeltaResponse,
  validateForeverPriceGroups,
  type ForeverDeltaGroupData,
  type ForeverWeeklyPriceGroupDeltaData,
  type ForeverWeeklyPriceGroupDeltaRequest
} from '~/utils/WoWForever/weeklyPriceGroupDelta'
import {
  foreverRaidConsumablePresets,
  foreverTradeGoodsPresets
} from '~/utils/WoWForever/weeklyPriceGroupPresets'

let mockedLoaderData: ForeverDeltaLoaderData | { region: 'NA' | 'EU' } = {
  region: 'NA',
  homeAuctionHouseId: 111,
  dailyData: false
}
let mockedActionData: ForeverDeltaActionData | undefined

vi.mock('@remix-run/react', async () => {
  const actual = await vi.importActual('@remix-run/react')
  return {
    ...(actual as Record<string, unknown>),
    useLoaderData: () => mockedLoaderData,
    useActionData: () => mockedActionData,
    useNavigation: () => ({ state: 'idle' }),
    Link: ({
      to,
      children,
      className,
      'aria-label': ariaLabel
    }: {
      to: string
      children: ReactNode
      className?: string
      'aria-label'?: string
    }) => (
      <a href={to} className={className} aria-label={ariaLabel}>
        {children}
      </a>
    ),
    Form: ({
      children,
      ...props
    }: FormHTMLAttributes<HTMLFormElement> & { children: ReactNode }) => (
      <form {...props}>{children}</form>
    )
  }
})

vi.mock('~/redux/useTypedSelector', () => ({
  useTypedSelector: () => ({ darkmode: false })
}))

const DELTA_URL =
  'https://saddlebagexchange.com/wow-forever/weekly-price-group-delta'
const RECOMMENDED_URL =
  'https://saddlebagexchange.com/wow-forever/weekly-price-group-delta-recommended'
const originalFetch = global.fetch

beforeEach(() => {
  vi.restoreAllMocks()
  mockedLoaderData = {
    region: 'NA',
    homeAuctionHouseId: 111,
    dailyData: false
  }
  mockedActionData = undefined
})

afterEach(() => {
  global.fetch = originalFetch
})

const samplePriceGroups = [
  {
    name: 'Bars',
    item_ids: [2840, 3575],
    categories: [
      {
        item_class: 7,
        item_subclass: 7,
        itemQuality: -1,
        ilvl: -1,
        required_level: -1
      }
    ]
  }
]

const buildSampleResponse = (
  overrides?: Partial<ForeverDeltaGroupData>
): ForeverWeeklyPriceGroupDeltaData => ({
  Bars: {
    deltas: {
      '2026110100': 0,
      '2026110800': 12.34
    },
    item_names: {
      '2840': 'Copper Bar'
    },
    item_data: {
      '2840': {
        itemID: 2840,
        itemName: 'Copper Bar',
        item_class: 7,
        item_subclass: 7,
        itemQuality: 1,
        ilvl: 10,
        required_level: 0,
        link: 'https://saddlebagexchange.com/wow-forever/item-data/2840',
        historicPrice: 0.415,
        salesPerDay: 50,
        saleRate: 0.42,
        marketValue: 20.7525,
        tsmMarketValue: 21.105,
        marketshare: 19.1275,
        weekly_data: [
          {
            t: 2026110100,
            p: 0.3825,
            q: 120,
            delta: 0,
            tsmP: 0.405,
            tsmQ: 45,
            saleRate: 0.4,
            marketValue: 18.225,
            tsmMarketValue: 18.5,
            priceDeltaPct: 0,
            tsmPriceDeltaPct: 0,
            quantityDeltaPct: 0,
            salesDeltaPct: 0,
            marketValueDeltaPct: 0,
            quantityDays: 7,
            tsmDays: 7
          },
          {
            t: 2026110800,
            p: 0.4297,
            q: 95,
            delta: 12.34,
            tsmP: null,
            tsmQ: null,
            saleRate: null,
            marketValue: 21.485,
            tsmMarketValue: null,
            priceDeltaPct: 12.34,
            tsmPriceDeltaPct: null,
            quantityDeltaPct: -20.83,
            salesDeltaPct: null,
            marketValueDeltaPct: 17.89,
            quantityDays: 5,
            tsmDays: 0
          }
        ]
      }
    },
    ...overrides
  }
})

const postDelta = async (
  fields: Record<string, string | undefined>
): Promise<ForeverDeltaActionData> => {
  const formData = new FormData()
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined) {
      formData.set(key, value)
    }
  })

  const response = (await action({
    request: new Request(DELTA_URL, { method: 'POST', body: formData }),
    params: {},
    context: {}
  })) as Response

  return (await response.json()) as ForeverDeltaActionData
}

describe('WoW Forever weekly price group delta loaders', () => {
  test('loader returns Forever session defaults and honors region and daily_data query overrides', async () => {
    const defaultRes = (await loader({
      request: new Request(DELTA_URL),
      params: {},
      context: {}
    })) as Response
    expect(await defaultRes.json()).toEqual({
      region: 'NA',
      homeAuctionHouseId: 111,
      dailyData: false
    })

    const euRes = (await loader({
      request: new Request(`${DELTA_URL}?region=EU&daily_data=true`),
      params: {},
      context: {}
    })) as Response
    expect(await euRes.json()).toEqual({
      region: 'EU',
      homeAuctionHouseId: 111,
      dailyData: true
    })

    const usRes = (await loader({
      request: new Request(`${DELTA_URL}?region=US&daily_data=false`),
      params: {},
      context: {}
    })) as Response
    expect(await usRes.json()).toEqual({
      region: 'NA',
      homeAuctionHouseId: 111,
      dailyData: false
    })
  })

  test('recommended loader returns session region', async () => {
    const response = (await recommendedLoader({
      request: new Request(RECOMMENDED_URL),
      params: {},
      context: {}
    })) as Response
    expect(await response.json()).toEqual({ region: 'NA' })
  })
})

describe('WoW Forever weekly price group delta request building and validation', () => {
  test('action posts exact Aetheryte PR #432 payload with discord_consent and default end date 2100-01-01', async () => {
    const sampleData = buildSampleResponse()
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleData
    })
    global.fetch = fetchMock as typeof fetch

    const result = await postDelta({
      region: 'EU',
      startYear: '2026',
      startMonth: '11',
      startDay: '1',
      endYear: '',
      endMonth: '',
      endDay: '',
      priceGroups: JSON.stringify(samplePriceGroups)
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toContain('/api/wow/forever/weekly-price-group-delta')
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual({
      discord_consent: WOW_DISCORD_CONSENT,
      region: 'EU',
      start_year: 2026,
      start_month: 11,
      start_day: 1,
      end_year: DEFAULT_FOREVER_END_YEAR,
      end_month: DEFAULT_FOREVER_END_MONTH,
      end_day: DEFAULT_FOREVER_END_DAY,
      price_groups: samplePriceGroups
    })

    expect('data' in result && result.data).toEqual(sampleData)
  })

  test('action sends daily_data: true when checked and omits it when unchecked', async () => {
    const sampleData = buildSampleResponse()
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleData
    })
    global.fetch = fetchMock as typeof fetch

    const dailyResult = await postDelta({
      region: 'NA',
      startYear: '2026',
      startMonth: '11',
      startDay: '1',
      dailyData: 'true',
      priceGroups: JSON.stringify(samplePriceGroups)
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [, dailyInit] = fetchMock.mock.calls[0]
    expect(JSON.parse(String(dailyInit?.body))).toEqual({
      discord_consent: WOW_DISCORD_CONSENT,
      region: 'NA',
      start_year: 2026,
      start_month: 11,
      start_day: 1,
      end_year: DEFAULT_FOREVER_END_YEAR,
      end_month: DEFAULT_FOREVER_END_MONTH,
      end_day: DEFAULT_FOREVER_END_DAY,
      daily_data: true,
      price_groups: samplePriceGroups
    })
    expect('data' in dailyResult && dailyResult.request.daily_data).toBe(true)

    const weeklyResult = await postDelta({
      region: 'NA',
      startYear: '2026',
      startMonth: '11',
      startDay: '1',
      dailyData: 'false',
      priceGroups: JSON.stringify(samplePriceGroups)
    })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    const [, weeklyInit] = fetchMock.mock.calls[1]
    const weeklyBody = JSON.parse(String(weeklyInit?.body))
    expect(weeklyBody).not.toHaveProperty('daily_data')
    expect('data' in weeklyResult && weeklyResult.request.daily_data).toBe(
      false
    )
  })

  test('buildForeverDeltaRequestBody attaches discord_consent, defaults omitted end dates, and includes daily_data only when true', () => {
    const body = buildForeverDeltaRequestBody({
      region: 'NA',
      start_year: 2026,
      start_month: 11,
      start_day: 1,
      price_groups: samplePriceGroups
    })

    expect(body).toEqual({
      discord_consent: WOW_DISCORD_CONSENT,
      region: 'NA',
      start_year: 2026,
      start_month: 11,
      start_day: 1,
      end_year: 2100,
      end_month: 1,
      end_day: 1,
      price_groups: samplePriceGroups
    })

    const dailyBody = buildForeverDeltaRequestBody({
      region: 'EU',
      start_year: 2026,
      start_month: 11,
      start_day: 1,
      daily_data: true,
      price_groups: samplePriceGroups
    })
    expect(dailyBody.daily_data).toBe(true)

    const explicitWeeklyBody = buildForeverDeltaRequestBody({
      region: 'EU',
      start_year: 2026,
      start_month: 11,
      start_day: 1,
      daily_data: false,
      price_groups: samplePriceGroups
    })
    expect(explicitWeeklyBody).not.toHaveProperty('daily_data')
  })

  test('action rejects all--1 wildcard categories, duplicate names, invalid names, and start > end without calling API', async () => {
    const fetchMock = vi.fn()
    global.fetch = fetchMock as typeof fetch

    const wildcardResult = await postDelta({
      region: 'NA',
      startYear: '2026',
      startMonth: '11',
      startDay: '1',
      priceGroups: JSON.stringify([
        {
          name: 'Wildcard',
          item_ids: [],
          categories: [
            {
              item_class: -1,
              item_subclass: -1,
              itemQuality: -1,
              ilvl: -1,
              required_level: -1
            }
          ]
        }
      ])
    })
    expect('exception' in wildcardResult && wildcardResult.exception).toContain(
      'cannot match all items'
    )

    const duplicateResult = await postDelta({
      region: 'NA',
      startYear: '2026',
      startMonth: '11',
      startDay: '1',
      priceGroups: JSON.stringify([
        { name: 'Herbs', item_ids: [13468], categories: [] },
        { name: 'Herbs', item_ids: [13463], categories: [] }
      ])
    })
    expect(
      'exception' in duplicateResult && duplicateResult.exception
    ).toContain('Duplicate price group name')

    const badNameResult = await postDelta({
      region: 'NA',
      startYear: '2026',
      startMonth: '11',
      startDay: '1',
      priceGroups: JSON.stringify([
        { name: 'Bad$Name!', item_ids: [2840], categories: [] }
      ])
    })
    expect('exception' in badNameResult && badNameResult.exception).toContain(
      'can only contain'
    )

    const reversedDates = await postDelta({
      region: 'NA',
      startYear: '2026',
      startMonth: '12',
      startDay: '1',
      endYear: '2026',
      endMonth: '11',
      endDay: '1',
      priceGroups: JSON.stringify(samplePriceGroups)
    })
    expect('exception' in reversedDates && reversedDates.exception).toContain(
      'Start date must be on or before end date'
    )

    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('validateForeverImportJson accepts optional end dates/region and rejects invalid payloads', () => {
    const valid = validateForeverImportJson(
      JSON.stringify({
        start_year: 2026,
        start_month: 11,
        start_day: 1,
        price_groups: [{ name: 'Herbs', item_ids: [13468], categories: [] }]
      })
    )
    expect(valid.valid).toBe(true)
    if (valid.valid) {
      expect(valid.data.price_groups[0].name).toBe('Herbs')
    }

    const invalidWildcard = validateForeverImportJson(
      JSON.stringify({
        region: 'NA',
        start_year: 2026,
        start_month: 11,
        start_day: 1,
        price_groups: [
          {
            name: 'All',
            item_ids: [],
            categories: [
              {
                item_class: -1,
                item_subclass: -1,
                itemQuality: -1,
                ilvl: -1,
                required_level: -1
              }
            ]
          }
        ]
      })
    )
    expect(invalidWildcard.valid).toBe(false)
    if (!invalidWildcard.valid) {
      expect(invalidWildcard.error).toContain('cannot match all items')
    }

    const validDaily = validateForeverImportJson(
      JSON.stringify({
        start_year: 2026,
        start_month: 11,
        start_day: 1,
        daily_data: true,
        price_groups: [{ name: 'Herbs', item_ids: [13468], categories: [] }]
      })
    )
    expect(validDaily.valid).toBe(true)
    if (validDaily.valid) {
      expect(validDaily.data.daily_data).toBe(true)
    }

    const invalidDaily = validateForeverImportJson(
      JSON.stringify({
        start_year: 2026,
        start_month: 11,
        start_day: 1,
        daily_data: 'true',
        price_groups: [{ name: 'Herbs', item_ids: [13468], categories: [] }]
      })
    )
    expect(invalidDaily.valid).toBe(false)
    if (!invalidDaily.valid) {
      expect(invalidDaily.error).toContain('daily_data must be a boolean')
    }
  })
})

describe('WoW Forever sparse/empty responses and error handling', () => {
  test('action handles empty weekly_data and empty deltas cleanly', async () => {
    const emptyWeekly = buildSampleResponse({
      deltas: {},
      item_data: {
        '2840': {
          ...buildSampleResponse().Bars.item_data['2840'],
          historicPrice: null,
          salesPerDay: null,
          saleRate: null,
          marketValue: null,
          tsmMarketValue: null,
          marketshare: null,
          weekly_data: []
        }
      }
    })
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => emptyWeekly
    }) as typeof fetch

    const result = await postDelta({
      region: 'NA',
      startYear: '2026',
      startMonth: '11',
      startDay: '1',
      priceGroups: JSON.stringify(samplePriceGroups)
    })

    expect('data' in result).toBe(true)
    if ('data' in result) {
      expect(result.data.Bars.deltas).toEqual({})
      expect(result.data.Bars.item_data['2840'].weekly_data).toEqual([])
    }
  })

  test('action surfaces API exception payloads and HTTP errors while preserving request', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ exception: 'No items matched the selected groups.' })
    }) as typeof fetch

    const apiException = await postDelta({
      region: 'NA',
      startYear: '2026',
      startMonth: '11',
      startDay: '1',
      priceGroups: JSON.stringify(samplePriceGroups)
    })
    expect(apiException).toMatchObject({
      exception: 'No items matched the selected groups.',
      request: { region: 'NA', start_year: 2026 }
    })

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ detail: 'Upstream failure' })
    }) as typeof fetch

    const httpError = await postDelta({
      region: 'EU',
      startYear: '2026',
      startMonth: '11',
      startDay: '1',
      priceGroups: JSON.stringify(samplePriceGroups)
    })
    expect(httpError).toMatchObject({
      exception: 'Upstream failure',
      request: { region: 'EU' }
    })
  })
})

describe('Copper precision formatting and graceful sparse rendering', () => {
  test('formatForeverMoneyText and formatForeverCsvGold preserve full 4dp copper precision', () => {
    expect(formatForeverMoneyText(0.3825)).toBe('0g 38s 25c')
    expect(formatForeverMoneyText(12.0405)).toBe('12g 4s 5c')
    expect(formatForeverMoneyText(0.0001)).toBe('0g 0s 1c')
    expect(formatForeverMoneyText(null)).toBe('N/A')

    expect(formatForeverCsvGold(0.3825)).toBe(0.3825)
    expect(formatForeverCsvGold(12)).toBe(12)
    expect(formatForeverCsvGold(0.0001)).toBe(0.0001)
    expect(formatForeverCsvGold(null)).toBe('')
  })

  test('buildForeverPriceQuantityTooltipHtml renders copper-precision values, escapes HTML, and handles null TSM fields', () => {
    const html = buildForeverPriceQuantityTooltipHtml(
      'Copper Bar <Classic>',
      {
        t: 2026110800,
        p: 0.3825,
        q: 120,
        delta: 12.34,
        tsmP: null,
        tsmQ: null,
        saleRate: null,
        marketValue: 21.485,
        tsmMarketValue: 15.1234,
        priceDeltaPct: 12.34,
        tsmPriceDeltaPct: null,
        quantityDeltaPct: -5.25,
        salesDeltaPct: null,
        marketValueDeltaPct: 10.5,
        quantityDays: 5,
        tsmDays: 0
      },
      true
    )

    expect(html).toContain('Copper Bar &lt;Classic&gt;')
    expect(html).toContain('2026-11-08')
    expect(html).toContain('0g 38s 25c')
    expect(html).toContain('21g 48s 50c')
    expect(html).not.toContain('TSM Price:')
    expect(html).toContain('12.34%')
    expect(html).not.toContain('TSM Market Value:')
  })

  test('components render gracefully with empty weekly_data and single-week sparse data', () => {
    const request: ForeverWeeklyPriceGroupDeltaRequest = {
      region: 'NA',
      start_year: 2026,
      start_month: 11,
      start_day: 1,
      end_year: 2100,
      end_month: 1,
      end_day: 1,
      price_groups: samplePriceGroups
    }

    const emptyData = buildSampleResponse({
      deltas: {},
      item_data: {
        '2840': {
          ...buildSampleResponse().Bars.item_data['2840'],
          weekly_data: []
        }
      }
    })

    const emptyResultsHtml = renderToStaticMarkup(
      <MemoryRouter>
        <ForeverDeltaResults
          data={emptyData}
          request={request}
          pageTitle="WoW Forever Weekly Price Group Delta"
          darkMode={false}
          homeAuctionHouseId={111}
          onEditSearch={() => {}}
        />
      </MemoryRouter>
    )
    expect(emptyResultsHtml).toContain(
      'Weekly history is still populating for this date range'
    )

    const emptyChartHtml = renderToStaticMarkup(
      <ForeverPriceQuantityChart
        weeklyData={emptyData.Bars.item_data['2840'].weekly_data}
        itemName="Copper Bar"
        darkMode={false}
      />
    )
    expect(emptyChartHtml).toContain(
      'No weekly price or quantity snapshots are available yet for'
    )
    expect(emptyChartHtml).toContain('Copper Bar')

    const singleWeekData = buildSampleResponse({
      deltas: { '2026110800': 0 },
      item_data: {
        '2840': {
          ...buildSampleResponse().Bars.item_data['2840'],
          weekly_data: [
            buildSampleResponse().Bars.item_data['2840'].weekly_data[1]
          ]
        }
      }
    })

    const singleWeekDeltaHtml = renderToStaticMarkup(
      <ForeverDeltaChartContainer
        data={singleWeekData}
        selectedGroup={null}
        startDate="2026110800"
        endDate="2026110800"
        darkMode={false}
        minYAxis={null}
        maxYAxis={null}
        onMinYAxisChange={() => {}}
        onMaxYAxisChange={() => {}}
        visibleItems={{ Bars: true }}
        visibilityFilter=""
        onVisibilityFilterChange={() => {}}
        onVisibleItemsChange={() => {}}
        filteredTimestamps={['2026110800']}
        formatTimestamp={formatForeverTimestamp}
      />
    )
    expect(singleWeekDeltaHtml).toContain(
      'Only 1 weekly snapshot is available in this range.'
    )

    const tableHtml = renderToStaticMarkup(
      <ForeverItemDetailsTable
        groupData={singleWeekData.Bars}
        selectedGroup="Bars"
        selectedDate="2026110800"
        setSelectedDate={() => {}}
        filteredTimestamps={['2026110800']}
        formatTimestamp={formatForeverTimestamp}
        visibleItems={{ 'Copper Bar': true }}
        onToggleItemVisibility={() => {}}
        onSelectItemForChart={() => {}}
        region="NA"
        homeAuctionHouseId={111}
      />
    )
    const tableText = tableHtml.replace(/<[^>]+>/g, '')
    expect(tableText).toContain('Min Price (2026-11-08)')
    expect(tableText).toContain('TSM Price (2026-11-08)')
    expect(tableText).toContain('Marketshare')
    expect(tableText).toContain('Sale Rate')
    expect(tableText).not.toContain('TSM Avg Price')
    expect(tableText).not.toContain('Market Value')
    expect(tableText).not.toContain('TSM Market Value')
    expect(tableText).not.toContain('TSM Sales/Day')
    expect(tableText).toContain('Copper Bar')
    expect(tableText).toContain('0g42s97c')
    expect(tableText).not.toContain('19g12s75c')
    expect(tableText).not.toContain('0g41s50c')
    const headerOrder = [
      'Show in Chart',
      'Item Name',
      'Price V Quantity',
      'Delta % (2026-11-08)',
      'Min Price (2026-11-08)',
      'TSM Sales (2026-11-08)',
      'Marketshare (2026-11-08)',
      'Quantity (2026-11-08)',
      'TSM Price (2026-11-08)',
      'Sale Rate (2026-11-08)',
      'Links'
    ]
    let previousIndex = -1
    for (const header of headerOrder) {
      const index = tableText.indexOf(header)
      expect(index).toBeGreaterThan(previousIndex)
      previousIndex = index
    }
    expect(tableHtml).toContain('flex-nowrap whitespace-nowrap')
    // Mobile defaults to Delta % highest→lowest (desktop FullTable applies via mount effect)
    expect(tableHtml).toContain('value="delta"')
    expect(tableHtml).toMatch(
      /aria-sort="descending"[^>]*>Delta % \(2026-11-08\)/
    )
    expect(tableHtml).not.toContain(
      'Listing min-price and quantity snapshots are not available yet'
    )
    expect(tableHtml).toContain('/wow-forever/item-data/2840')
    expect(tableHtml).toContain('hidden sm:block')
    expect(tableHtml).toContain('sm:hidden')
  })

  test('defaults to Delta % desc with missing deltas sorted last', () => {
    const baseItem = buildSampleResponse().Bars.item_data['2840']
    const week = baseItem.weekly_data[1]
    const multiDeltaData = buildSampleResponse({
      item_names: {
        '2840': 'Copper Bar',
        '3575': 'Iron Bar',
        '2842': 'Silver Bar'
      },
      item_data: {
        '2840': {
          ...baseItem,
          itemID: 2840,
          itemName: 'Copper Bar',
          weekly_data: [{ ...week, delta: 12.34 }]
        },
        '3575': {
          ...baseItem,
          itemID: 3575,
          itemName: 'Iron Bar',
          weekly_data: [{ ...week, delta: -5 }]
        },
        '2842': {
          ...baseItem,
          itemID: 2842,
          itemName: 'Silver Bar',
          weekly_data: [{ ...week, delta: null }]
        }
      }
    })

    const multiHtml = renderToStaticMarkup(
      <ForeverItemDetailsTable
        groupData={multiDeltaData.Bars}
        selectedGroup="Bars"
        selectedDate="2026110800"
        setSelectedDate={() => {}}
        filteredTimestamps={['2026110800']}
        formatTimestamp={formatForeverTimestamp}
        visibleItems={{
          'Copper Bar': true,
          'Iron Bar': true,
          'Silver Bar': true
        }}
        onToggleItemVisibility={() => {}}
        onSelectItemForChart={() => {}}
        region="NA"
        homeAuctionHouseId={111}
      />
    )
    const mobileSection = multiHtml.slice(multiHtml.indexOf('sm:hidden'))
    const copperIdx = mobileSection.indexOf('Copper Bar')
    const ironIdx = mobileSection.indexOf('Iron Bar')
    const silverIdx = mobileSection.indexOf('Silver Bar')
    expect(copperIdx).toBeGreaterThan(-1)
    expect(ironIdx).toBeGreaterThan(copperIdx)
    expect(silverIdx).toBeGreaterThan(ironIdx)
  })

  test('renders TSM-only responses cleanly across delta chart, item table, and price-quantity chart', () => {
    const tsmOnlyData = buildSampleResponse({
      deltas: {},
      item_data: {
        '2840': {
          ...buildSampleResponse().Bars.item_data['2840'],
          historicPrice: 0.405,
          salesPerDay: 0,
          saleRate: 0.42,
          marketValue: null,
          tsmMarketValue: null,
          marketshare: 0,
          weekly_data: [
            {
              t: 2026110100,
              p: null,
              q: null,
              delta: null,
              tsmP: 0.405,
              tsmQ: null,
              saleRate: 0.42,
              marketValue: null,
              tsmMarketValue: null,
              priceDeltaPct: null,
              tsmPriceDeltaPct: 0,
              quantityDeltaPct: null,
              salesDeltaPct: null,
              marketValueDeltaPct: null,
              quantityDays: 0,
              tsmDays: 4
            },
            {
              t: 2026110800,
              p: null,
              q: null,
              delta: null,
              tsmP: 0.4425,
              tsmQ: null,
              saleRate: 0.45,
              marketValue: null,
              tsmMarketValue: null,
              priceDeltaPct: null,
              tsmPriceDeltaPct: 9.26,
              quantityDeltaPct: null,
              salesDeltaPct: null,
              marketValueDeltaPct: null,
              quantityDays: 0,
              tsmDays: 3
            }
          ]
        }
      }
    })

    const allGroupsHtml = renderToStaticMarkup(
      <ForeverDeltaChartContainer
        data={tsmOnlyData}
        selectedGroup={null}
        startDate="2026110100"
        endDate="2026110800"
        darkMode={false}
        minYAxis={null}
        maxYAxis={null}
        onMinYAxisChange={() => {}}
        onMaxYAxisChange={() => {}}
        visibleItems={{ Bars: true }}
        visibilityFilter=""
        onVisibilityFilterChange={() => {}}
        onVisibleItemsChange={() => {}}
        filteredTimestamps={['2026110100', '2026110800']}
        formatTimestamp={formatForeverTimestamp}
      />
    )
    expect(allGroupsHtml).toContain(
      'Listing min-price delta data is not available yet for this date range.'
    )
    expect(allGroupsHtml).toContain(
      'Select a group above to inspect TSM price and sale rate data in the item table below.'
    )
    expect(allGroupsHtml).not.toContain('Zoom in Y-Axis Range:')

    const groupHtml = renderToStaticMarkup(
      <ForeverDeltaChartContainer
        data={tsmOnlyData}
        selectedGroup="Bars"
        startDate="2026110100"
        endDate="2026110800"
        darkMode={false}
        minYAxis={null}
        maxYAxis={null}
        onMinYAxisChange={() => {}}
        onMaxYAxisChange={() => {}}
        visibleItems={{ 'Bars (Average)': true, 'Copper Bar': true }}
        visibilityFilter=""
        onVisibilityFilterChange={() => {}}
        onVisibleItemsChange={() => {}}
        filteredTimestamps={['2026110100', '2026110800']}
        formatTimestamp={formatForeverTimestamp}
        isDaily={true}
      />
    )
    expect(groupHtml).toContain('Bars - Daily Price Deltas')
    expect(groupHtml).toContain(
      'Listing min-price delta data is not available yet for this date range.'
    )
    expect(groupHtml).toContain(
      'TSM price and sale rate data are shown in the item table below.'
    )

    const tsmOnlyTableHtml = renderToStaticMarkup(
      <ForeverItemDetailsTable
        groupData={tsmOnlyData.Bars}
        selectedGroup="Bars"
        selectedDate="2026110800"
        setSelectedDate={() => {}}
        filteredTimestamps={['2026110100', '2026110800']}
        formatTimestamp={formatForeverTimestamp}
        visibleItems={{ 'Copper Bar': true }}
        onToggleItemVisibility={() => {}}
        onSelectItemForChart={() => {}}
        region="NA"
        homeAuctionHouseId={111}
      />
    )
    const tsmOnlyTableText = tsmOnlyTableHtml.replace(/<[^>]+>/g, '')
    expect(tsmOnlyTableText).toContain('Min Price (2026-11-08)')
    expect(tsmOnlyTableText).toContain('TSM Price (2026-11-08)')
    expect(tsmOnlyTableText).toContain('Sale Rate')
    expect(tsmOnlyTableText).not.toContain('TSM Avg Price')
    expect(tsmOnlyTableText).toContain('0g44s25c')
    expect(tsmOnlyTableText).not.toContain('0g40s50c')
    expect(tsmOnlyTableText).toContain('0.45')
    expect(tsmOnlyTableText).not.toContain('0.42')
    expect(tsmOnlyTableText).toContain('N/A')
    expect(tsmOnlyTableHtml).toContain(
      'Listing min-price and quantity snapshots are not available yet for this week.'
    )
    expect(tsmOnlyTableHtml).toContain(
      'TSM Price, TSM Sales, and Sale Rate columns are shown where available.'
    )

    const tsmOnlyPoints = tsmOnlyData.Bars.item_data['2840'].weekly_data
    const tsmOnlyOptions = buildForeverPriceQuantityChartOptions(
      tsmOnlyPoints,
      'Copper Bar',
      false
    )
    const tsmOnlySeries = (tsmOnlyOptions.series || []) as Array<{
      id?: string
      name?: string
    }>
    expect(tsmOnlySeries.map((s) => s.name)).toEqual(['TSM Price', 'Sale Rate'])
    expect(tsmOnlySeries.map((s) => s.id)).toEqual([
      'forever-tsm-price',
      'forever-sale-rate'
    ])
    const tsmOnlyAxes = tsmOnlyOptions.yAxis as Array<{ visible?: boolean }>
    expect(tsmOnlyAxes[0].visible).toBe(true)
    expect(tsmOnlyAxes[1].visible).toBe(false)

    const tsmOnlyChartHtml = renderToStaticMarkup(
      <ForeverPriceQuantityChart
        weeklyData={tsmOnlyPoints}
        itemName="Copper Bar"
        darkMode={false}
      />
    )
    expect(tsmOnlyChartHtml).toContain(
      'Listing min-price and quantity snapshots are not populated yet for this range. Showing available TSM data.'
    )

    const tsmOnlyTooltipHtml = buildForeverPriceQuantityTooltipHtml(
      'Copper Bar',
      tsmOnlyPoints[0],
      false
    )
    expect(tsmOnlyTooltipHtml).toContain('2026-11-01')
    expect(tsmOnlyTooltipHtml).toContain('TSM Price:')
    expect(tsmOnlyTooltipHtml).toContain('Sale Rate:</span> 0.42')
    expect(tsmOnlyTooltipHtml).toContain('0g 40s 50c')
    expect(tsmOnlyTooltipHtml).not.toContain('Min Price:')
    expect(tsmOnlyTooltipHtml).not.toContain('Quantity:')
    expect(tsmOnlyTooltipHtml).not.toContain('Delta:')

    const allNullChartHtml = renderToStaticMarkup(
      <ForeverPriceQuantityChart
        weeklyData={[
          {
            t: 2026110100,
            p: null,
            q: null,
            delta: null,
            tsmP: null,
            tsmQ: null
          }
        ]}
        itemName="Copper Bar"
        darkMode={false}
      />
    )
    expect(allNullChartHtml).toContain(
      'No weekly price or quantity snapshots are available yet for'
    )
  })

  test('plots partial-week (< 7 days) listing deltas and full listings + TSM series with 4dp precision', () => {
    const partialWeekData = buildSampleResponse({
      deltas: { '2026110800': 0 },
      item_data: {
        '2840': {
          ...buildSampleResponse().Bars.item_data['2840'],
          weekly_data: [
            {
              t: 2026110800,
              p: 0.4297,
              q: 95,
              delta: 0,
              tsmP: 0.405,
              tsmQ: 45,
              saleRate: 0.42,
              marketValue: 21.485,
              tsmMarketValue: 18.225,
              priceDeltaPct: null,
              tsmPriceDeltaPct: null,
              quantityDeltaPct: null,
              salesDeltaPct: null,
              marketValueDeltaPct: null,
              quantityDays: 3,
              tsmDays: 3
            }
          ]
        }
      }
    })

    const partialDeltaHtml = renderToStaticMarkup(
      <ForeverDeltaChartContainer
        data={partialWeekData}
        selectedGroup="Bars"
        startDate="2026110800"
        endDate="2026110800"
        darkMode={false}
        minYAxis={null}
        maxYAxis={null}
        onMinYAxisChange={() => {}}
        onMaxYAxisChange={() => {}}
        visibleItems={{ 'Bars (Average)': true, 'Copper Bar': true }}
        visibilityFilter=""
        onVisibilityFilterChange={() => {}}
        onVisibleItemsChange={() => {}}
        filteredTimestamps={['2026110800']}
        formatTimestamp={formatForeverTimestamp}
      />
    )
    expect(partialDeltaHtml).not.toContain(
      'Listing min-price delta data is not available yet for this date range.'
    )
    expect(partialDeltaHtml).toContain(
      'Only 1 weekly snapshot is available in this range.'
    )
    expect(partialDeltaHtml).toContain('Zoom in Y-Axis Range:')

    const fullSeriesOptions = buildForeverPriceQuantityChartOptions(
      buildSampleResponse().Bars.item_data['2840'].weekly_data,
      'Copper Bar',
      false
    )
    const seriesList = fullSeriesOptions.series as Array<{
      id?: string
      name: string
      data: Array<number | null>
    }>
    expect(seriesList.map((s) => s.name)).toEqual([
      'Minimum Price',
      'Total Quantity',
      'TSM Price',
      'Sale Rate',
      'TSM Sales'
    ])
    expect(seriesList.map((s) => s.id)).toEqual([
      'forever-min-price',
      'forever-total-quantity',
      'forever-tsm-price',
      'forever-sale-rate',
      'forever-tsm-sales'
    ])
    expect(seriesList[0].data).toEqual([0.3825, 0.4297])
    expect(seriesList[1].data).toEqual([120, 95])
    expect(seriesList[2].data).toEqual([0.405, null])
    expect(seriesList[3].data).toEqual([0.4, null])
    expect(seriesList[4].data).toEqual([45, null])
    expect(
      (fullSeriesOptions.yAxis as Array<{ visible?: boolean }>)[2].visible
    ).toBe(true)
    const fullAxes = fullSeriesOptions.yAxis as Array<{ visible?: boolean }>
    expect(fullAxes[0].visible).toBe(true)
    expect(fullAxes[1].visible).toBe(true)

    const visibilityState: Record<string, boolean> = {}
    const onVisibilityChange = (seriesId: string, visible: boolean) => {
      visibilityState[seriesId] = visible
    }
    const initialWithCallbacks = buildForeverPriceQuantityChartOptions(
      buildSampleResponse().Bars.item_data['2840'].weekly_data,
      'Copper Bar',
      false,
      visibilityState,
      onVisibilityChange
    )
    const hideHandler = initialWithCallbacks.plotOptions?.series?.events?.hide
    expect(hideHandler).toBeDefined()
    hideHandler?.call(
      { options: { id: 'forever-min-price' } } as never,
      {} as Event
    )
    expect(visibilityState['forever-min-price']).toBe(false)

    const restoredOptions = buildForeverPriceQuantityChartOptions(
      buildSampleResponse().Bars.item_data['2840'].weekly_data,
      'Copper Bar',
      false,
      visibilityState,
      onVisibilityChange
    )
    const restoredSeries = restoredOptions.series as Array<{
      id?: string
      visible?: boolean
    }>
    expect(
      restoredSeries.find((s) => s.id === 'forever-min-price')?.visible
    ).toBe(false)
    expect(
      restoredSeries.find((s) => s.id === 'forever-tsm-price')?.visible
    ).toBe(true)
  })

  test('supports a custom group named exception and a custom group named All', async () => {
    const sampleGroup = buildSampleResponse().Bars
    const exceptionNamedPayload = { exception: sampleGroup }

    expect(isForeverWeeklyPriceGroupDeltaResponse(exceptionNamedPayload)).toBe(
      true
    )
    expect(
      isForeverWeeklyPriceGroupDeltaResponse({ exception: 'Server error' })
    ).toBe(true)

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => exceptionNamedPayload
    })

    const result = await postDelta({
      region: 'NA',
      startYear: '2026',
      startMonth: '11',
      startDay: '1',
      priceGroups: JSON.stringify([
        {
          name: 'exception',
          item_ids: [2840],
          categories: []
        }
      ])
    })
    expect('data' in result).toBe(true)
    if ('data' in result) {
      expect(result.data.exception.item_names['2840']).toBe('Copper Bar')
    }

    const customAllData: ForeverWeeklyPriceGroupDeltaData = {
      All: sampleGroup
    }
    const aggregateHtml = renderToStaticMarkup(
      <ForeverDeltaChartContainer
        data={customAllData}
        selectedGroup={null}
        startDate="2026110100"
        endDate="2026110800"
        darkMode={false}
        minYAxis={null}
        maxYAxis={null}
        onMinYAxisChange={() => {}}
        onMaxYAxisChange={() => {}}
        visibleItems={{ All: true }}
        visibilityFilter=""
        onVisibilityFilterChange={() => {}}
        onVisibleItemsChange={() => {}}
        filteredTimestamps={[]}
        formatTimestamp={formatForeverTimestamp}
      />
    )
    expect(aggregateHtml).toContain('All Groups - Weekly Price Deltas')

    const customAllHtml = renderToStaticMarkup(
      <ForeverDeltaChartContainer
        data={customAllData}
        selectedGroup="All"
        startDate="2026110100"
        endDate="2026110800"
        darkMode={false}
        minYAxis={null}
        maxYAxis={null}
        onMinYAxisChange={() => {}}
        onMaxYAxisChange={() => {}}
        visibleItems={{ 'All (Average)': true, 'Copper Bar': true }}
        visibilityFilter=""
        onVisibilityFilterChange={() => {}}
        onVisibleItemsChange={() => {}}
        filteredTimestamps={[]}
        formatTimestamp={formatForeverTimestamp}
      />
    )
    expect(customAllHtml).toContain('All - Weekly Price Deltas')
  })

  test('filterForeverWeeklyDataByRange filters narrowed ranges and preserves full array', () => {
    const weeklyData = buildSampleResponse().Bars.item_data['2840'].weekly_data
    const allTimestamps = ['2026110100', '2026110800']

    const fullRange = filterForeverWeeklyDataByRange(
      weeklyData,
      '2026110100',
      '2026110800',
      allTimestamps
    )
    expect(fullRange).toBe(weeklyData)

    const narrowed = filterForeverWeeklyDataByRange(
      weeklyData,
      '2026110800',
      '2026110800',
      allTimestamps
    )
    expect(narrowed).toHaveLength(1)
    expect(narrowed[0].t).toBe(2026110800)
  })

  test('PriceGroupsSection renders explicit Add Item button and stable group entries', () => {
    const entries = samplePriceGroups.map(createForeverPriceGroupEntry)
    const html = renderToStaticMarkup(
      <PriceGroupsSection
        groupEntries={entries}
        onGroupEntriesChange={() => {}}
        onError={() => {}}
        isSubmitting={false}
      />
    )
    expect(html).toContain('Add Item')
    expect(html).toContain('Search Price Groups')
    expect(html).toContain(`forever-item-select-${entries[0].id}`)
  })
})

describe('Daily data interactive option and results rendering', () => {
  test('interactive route renders Daily Data checkbox unchecked by default and checked when enabled', () => {
    mockedLoaderData = {
      region: 'NA',
      homeAuctionHouseId: 111,
      dailyData: false
    }
    const defaultHtml = renderToStaticMarkup(
      <ForeverWeeklyPriceGroupDeltaRoute />
    )
    expect(defaultHtml).toContain('id="forever-daily-data"')
    expect(defaultHtml).toContain('name="dailyData"')
    expect(defaultHtml).toContain('Daily Data')
    expect(defaultHtml).not.toMatch(/id="forever-daily-data"[^>]*checked/)
    expect(defaultHtml).not.toContain('&quot;daily_data&quot;: true')

    mockedLoaderData = {
      region: 'EU',
      homeAuctionHouseId: 111,
      dailyData: true
    }
    const dailyHtml = renderToStaticMarkup(
      <ForeverWeeklyPriceGroupDeltaRoute />
    )
    expect(dailyHtml).toMatch(/id="forever-daily-data"[^>]*checked/)
    expect(dailyHtml).toContain('&quot;daily_data&quot;: true')
  })

  test('RequestPreview and RequestDataSection include daily_data only when daily mode is enabled', () => {
    const weeklyPreviewHtml = renderToStaticMarkup(
      <RequestPreview
        region="NA"
        startYear={2026}
        startMonth={11}
        startDay={1}
        endYear={2100}
        endMonth={1}
        endDay={1}
        dailyData={false}
        priceGroups={samplePriceGroups}
      />
    )
    expect(weeklyPreviewHtml).not.toContain('daily_data')

    const dailyPreviewHtml = renderToStaticMarkup(
      <RequestPreview
        region="NA"
        startYear={2026}
        startMonth={11}
        startDay={1}
        endYear={2100}
        endMonth={1}
        endDay={1}
        dailyData={true}
        priceGroups={samplePriceGroups}
      />
    )
    expect(dailyPreviewHtml).toContain('&quot;daily_data&quot;: true')

    const sampleData = buildSampleResponse()
    const dailyRequestHtml = renderToStaticMarkup(
      <RequestDataSection
        data={sampleData}
        request={{
          region: 'NA',
          start_year: 2026,
          start_month: 11,
          start_day: 1,
          end_year: 2100,
          end_month: 1,
          end_day: 1,
          daily_data: true,
          price_groups: samplePriceGroups
        }}
        darkMode={false}
      />
    )
    expect(dailyRequestHtml).toContain('&quot;daily_data&quot;: true')
  })

  test('daily results render daily labels, dates, copper precision, and empty/single-day states without weekly mislabeling', () => {
    const dailyDataResponse = buildSampleResponse({
      deltas: {
        '2026110100': 0,
        '2026110200': 5.5,
        '2026110300': 12.34
      },
      item_data: {
        '2840': {
          ...buildSampleResponse().Bars.item_data['2840'],
          weekly_data: [
            {
              ...buildSampleResponse().Bars.item_data['2840'].weekly_data[0],
              t: 2026110100,
              p: 0.3825,
              delta: 0
            },
            {
              ...buildSampleResponse().Bars.item_data['2840'].weekly_data[1],
              t: 2026110200,
              p: 0.4035,
              delta: 5.5
            },
            {
              ...buildSampleResponse().Bars.item_data['2840'].weekly_data[1],
              t: 2026110300,
              p: 0.4297,
              delta: 12.34
            }
          ]
        }
      }
    })

    const dailyRequest: ForeverWeeklyPriceGroupDeltaRequest = {
      region: 'NA',
      start_year: 2026,
      start_month: 11,
      start_day: 1,
      end_year: 2100,
      end_month: 1,
      end_day: 1,
      daily_data: true,
      price_groups: samplePriceGroups
    }

    const dailyResultsHtml = renderToStaticMarkup(
      <MemoryRouter>
        <ForeverDeltaResults
          data={dailyDataResponse}
          request={dailyRequest}
          pageTitle="WoW Forever Daily Price Group Delta"
          darkMode={false}
          homeAuctionHouseId={111}
          onEditSearch={() => {}}
        />
      </MemoryRouter>
    )
    expect(dailyResultsHtml).toContain('WoW Forever Daily Price Group Delta')
    expect(dailyResultsHtml).toContain('Daily Data')
    expect(dailyResultsHtml).toContain('Start Date')
    expect(dailyResultsHtml).toContain('End Date')
    expect(dailyResultsHtml).not.toContain('Start Week')
    expect(dailyResultsHtml).not.toContain('End Week')
    expect(dailyResultsHtml).toContain('2026-11-01')
    expect(dailyResultsHtml).toContain('2026-11-02')
    expect(dailyResultsHtml).toContain('2026-11-03')
    expect(dailyResultsHtml).toContain('&quot;daily_data&quot;: true')

    const emptyDailyData = buildSampleResponse({
      deltas: {},
      item_data: {
        '2840': {
          ...buildSampleResponse().Bars.item_data['2840'],
          weekly_data: []
        }
      }
    })
    const emptyDailyResultsHtml = renderToStaticMarkup(
      <MemoryRouter>
        <ForeverDeltaResults
          data={emptyDailyData}
          request={dailyRequest}
          pageTitle="WoW Forever Daily Price Group Delta"
          darkMode={false}
          homeAuctionHouseId={111}
          onEditSearch={() => {}}
        />
      </MemoryRouter>
    )
    expect(emptyDailyResultsHtml).toContain(
      'Daily history is still populating for this date range'
    )
    expect(emptyDailyResultsHtml).toContain('daily UTC snapshots')
    expect(emptyDailyResultsHtml).toContain('All Groups - Daily Price Deltas')

    const singleDayChartHtml = renderToStaticMarkup(
      <ForeverDeltaChartContainer
        data={dailyDataResponse}
        selectedGroup="Bars"
        startDate="2026110300"
        endDate="2026110300"
        darkMode={false}
        minYAxis={null}
        maxYAxis={null}
        onMinYAxisChange={() => {}}
        onMaxYAxisChange={() => {}}
        visibleItems={{ 'Bars (Average)': true, 'Copper Bar': true }}
        visibilityFilter=""
        onVisibilityFilterChange={() => {}}
        onVisibleItemsChange={() => {}}
        filteredTimestamps={['2026110300']}
        formatTimestamp={formatForeverTimestamp}
        isDaily={true}
      />
    )
    expect(singleDayChartHtml).toContain(
      'Only 1 daily snapshot is available in this range.'
    )

    const emptyDailyPqHtml = renderToStaticMarkup(
      <ForeverPriceQuantityChart
        weeklyData={[]}
        itemName="Copper Bar"
        darkMode={false}
        isDaily={true}
      />
    )
    expect(emptyDailyPqHtml).toContain(
      'No daily price or quantity snapshots are available yet for'
    )

    const dailyTableHtml = renderToStaticMarkup(
      <ForeverItemDetailsTable
        groupData={dailyDataResponse.Bars}
        selectedGroup="Bars"
        selectedDate="2026110300"
        setSelectedDate={() => {}}
        filteredTimestamps={['2026110100', '2026110200', '2026110300']}
        formatTimestamp={formatForeverTimestamp}
        visibleItems={{ 'Copper Bar': true }}
        onToggleItemVisibility={() => {}}
        onSelectItemForChart={() => {}}
        region="NA"
        homeAuctionHouseId={111}
        isDaily={true}
      />
    )
    const dailyTableText = dailyTableHtml.replace(/<[^>]+>/g, '')
    expect(dailyTableHtml).toContain('aria-label="Select snapshot date"')
    expect(dailyTableText).toContain('0g42s97c')

    const emptyDailyTableHtml = renderToStaticMarkup(
      <ForeverItemDetailsTable
        groupData={emptyDailyData.Bars}
        selectedGroup="Bars"
        selectedDate=""
        setSelectedDate={() => {}}
        filteredTimestamps={[]}
        formatTimestamp={formatForeverTimestamp}
        visibleItems={{ 'Copper Bar': true }}
        onToggleItemVisibility={() => {}}
        onSelectItemForChart={() => {}}
        region="NA"
        homeAuctionHouseId={111}
        isDaily={true}
      />
    )
    expect(emptyDailyTableHtml).toContain('No daily snapshots yet')
    expect(emptyDailyTableHtml).toContain('No daily data')
  })
})

describe('Classic WoW Forever recommended presets integrity', () => {
  test('every preset validates cleanly, references only Classic Forever items, and remains strictly weekly', () => {
    const allPresets = [
      ...foreverTradeGoodsPresets,
      ...foreverRaidConsumablePresets
    ]
    const seenIds = new Set<string>()

    expect(allPresets.length).toBeGreaterThanOrEqual(6)

    for (const preset of allPresets) {
      expect(seenIds.has(preset.id)).toBe(false)
      seenIds.add(preset.id)
      expect(preset.config).not.toHaveProperty('daily_data')

      const validationError = validateForeverPriceGroups(
        preset.config.price_groups
      )
      expect(validationError).toBeNull()

      for (const group of preset.config.price_groups) {
        for (const itemId of group.item_ids) {
          expect(wowForeverItemsMap[String(itemId)]).toBeDefined()
        }
      }
    }

    mockedLoaderData = { region: 'NA' }
    const recommendedHtml = renderToStaticMarkup(
      <RecommendedForeverWeeklyPriceGroupDelta />
    )
    expect(recommendedHtml).not.toContain('name="dailyData"')
    expect(recommendedHtml).not.toContain('daily_data')
  })
})

test('dated marketshare uses minimum price and TSM sales, including zero and missing data', () => {
  const point = buildSampleResponse().Bars.item_data['2840'].weekly_data[0]
  expect(getForeverDatedMarketshare(point)).toBeCloseTo(0.3825 * 45)
  expect(
    getForeverDatedMarketshare({ ...point, p: 2, tsmQ: 3, tsmP: 99 })
  ).toBe(6)
  expect(getForeverDatedMarketshare({ ...point, p: 0 })).toBe(0)
  expect(getForeverDatedMarketshare({ ...point, tsmQ: 0 })).toBe(0)
  expect(getForeverDatedMarketshare({ ...point, tsmQ: null })).toBeUndefined()
  expect(getForeverDatedMarketshare({ ...point, p: null })).toBeUndefined()
  expect(getForeverDatedMarketshare(undefined)).toBeUndefined()
})
