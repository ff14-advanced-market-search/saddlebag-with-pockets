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
        tsmMarketValue: null,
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
    expect(tableText).toContain('Copper Bar')
    expect(tableText).toContain('0g42s97c')
    expect(tableText).toContain('19g12s75c')
    expect(tableText).toContain('20g75s25c')
    expect(tableText).toContain('21g10s50c')
    expect(tableText).toContain('0g41s50c')
    expect(tableHtml).toContain('/wow-forever/item-data/2840')
    expect(tableHtml).toContain('hidden sm:block')
    expect(tableHtml).toContain('sm:hidden')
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
