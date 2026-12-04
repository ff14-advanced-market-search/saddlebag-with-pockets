import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  action,
  buildForeverMarketshareShareUrl,
  defaultFormValuesForeverMarketshare,
  loader
} from '~/routes/wow-forever.marketshare._index'
import { formatAAAListData } from '~/components/utilities/AAAListButton'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'

const MARKETSHARE_URL = 'https://saddlebagexchange.com/wow-forever/marketshare'
const originalFetch = global.fetch

beforeEach(() => {
  vi.restoreAllMocks()
})

afterEach(() => {
  global.fetch = originalFetch
})

const buildSampleItem = () => ({
  itemID: 2840,
  itemName: 'Copper Bar',
  item_type: 'commodity',
  item_class: 7,
  item_subclass: 7,
  minPrice: 0.3825,
  historicPrice: 0.415,
  saleRate: 0.5,
  salesPerDay: 50,
  currentQuantity: 100,
  currentMarketValue: 19.125,
  historicMarketValue: 20.75,
  percentChange: -7.83,
  state: 'decreasing',
  link: 'https://saddlebagexchange.com/wow-forever/item-data/2840',
  auctionHouseId: 111,
  auctionHouseName: 'Alliance Auction House',
  faction: 'alliance',
  gameType: 'normal'
})

const postMarketshare = async (overrides: Record<string, string> = {}) => {
  const formData = new FormData()
  const entries = { ...defaultFormValuesForeverMarketshare, ...overrides }
  Object.entries(entries).forEach(([key, value]) => formData.set(key, value))
  const response = (await action({
    request: new Request(MARKETSHARE_URL, { method: 'POST', body: formData }),
    params: {},
    context: {}
  })) as Response
  return response.json()
}

test('loader returns Forever session defaults when no query params are set', async () => {
  const response = (await loader({
    request: new Request(MARKETSHARE_URL),
    params: {},
    context: {}
  })) as Response

  expect(await response.json()).toEqual(defaultFormValuesForeverMarketshare)
})

test('loader honors valid URL query params and ignores disabled auction houses', async () => {
  const response = (await loader({
    request: new Request(
      `${MARKETSHARE_URL}?region=EU&auctionHouseId=113&desiredAvgPrice=1.25&desiredSalesPerDay=5&itemClass=7&itemSubClass=9&itemQuality=2&iLvl=20&requiredLevel=15`
    ),
    params: {},
    context: {}
  })) as Response

  expect(await response.json()).toEqual({
    desiredAvgPrice: '1.25',
    desiredSalesPerDay: '5',
    region: 'EU',
    auctionHouseId: '113',
    itemClass: '7',
    itemSubClass: '9',
    itemQuality: '2',
    iLvl: '20',
    requiredLevel: '15'
  })

  const disabledResponse = (await loader({
    request: new Request(`${MARKETSHARE_URL}?region=US&auctionHouseId=112`),
    params: {},
    context: {}
  })) as Response

  const disabledData = (await disabledResponse.json()) as {
    region: string
    auctionHouseId: string
  }
  expect(disabledData.region).toBe('NA')
  expect(disabledData.auctionHouseId).toBe('111')
})

test('action posts Forever marketshare with copper-precision price and returns results', async () => {
  const sampleItem = buildSampleItem()
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: [sampleItem] })
  })
  global.fetch = fetchMock as typeof fetch

  const payload = await postMarketshare({
    desiredAvgPrice: '1.2345',
    desiredSalesPerDay: '2.5',
    region: 'EU',
    auctionHouseId: '114',
    itemClass: '7',
    itemSubClass: '7',
    requiredLevel: '10'
  })

  expect(fetchMock).toHaveBeenCalledTimes(1)
  const [url, init] = fetchMock.mock.calls[0]
  expect(String(url)).toContain('/api/wow/forever/marketshare')
  expect(init?.method).toBe('POST')
  expect(JSON.parse(String(init?.body))).toEqual({
    discord_consent: WOW_DISCORD_CONSENT,
    auctionHouseId: 114,
    region: 'EU',
    desired_avg_price: 12345,
    desired_sales_per_day: 2.5,
    itemQuality: 1,
    required_level: 10,
    item_class: 7,
    item_subclass: 7,
    ilvl: -1
  })

  expect(payload).toEqual({
    data: [sampleItem],
    region: 'EU',
    auctionHouseId: 114,
    auctionHouseLabel: 'Normal Horde (114)'
  })
})

test('action rejects disabled Forever auction house ids before calling API', async () => {
  const fetchMock = vi.fn()
  global.fetch = fetchMock as typeof fetch

  const payload = (await postMarketshare({ auctionHouseId: '112' })) as {
    exception?: string
  }

  expect(fetchMock).not.toHaveBeenCalled()
  expect(payload.exception).toContain('Auction House')
})

test('action surfaces API exceptions and malformed responses', async () => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ exception: 'No data found' })
  }) as typeof fetch
  expect(await postMarketshare()).toEqual({ exception: 'No data found' })

  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: [{ itemID: 'bad' }] })
  }) as typeof fetch
  expect(await postMarketshare()).toEqual({
    exception: 'Invalid Forever marketshare response'
  })
})

test('share URL includes resolved session region and auction house defaults', () => {
  const shared = buildForeverMarketshareShareUrl(
    'https://saddlebagexchange.com',
    {
      ...defaultFormValuesForeverMarketshare,
      region: 'EU',
      auctionHouseId: '114'
    }
  )
  const parsed = new URL(shared)
  expect(parsed.pathname).toBe('/wow-forever/marketshare')
  expect(parsed.searchParams.get('region')).toBe('EU')
  expect(parsed.searchParams.get('auctionHouseId')).toBe('114')
})

test('AAA list export preserves 4dp copper precision when requested and keeps 2dp default', () => {
  const items = [buildSampleItem()]
  expect(formatAAAListData(items, '0', '0', '30', 4)).toEqual({
    2840: 0.1245
  })
  expect(formatAAAListData(items, '0', '0', '30')).toEqual({
    2840: 0.12
  })
})
