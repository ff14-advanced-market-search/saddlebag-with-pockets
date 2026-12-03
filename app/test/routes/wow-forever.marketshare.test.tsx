import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { action, loader } from '~/routes/wow-forever.marketshare._index'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'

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

test('loader returns Forever session defaults when no query params are set', async () => {
  const response = (await loader({
    request: new Request(
      'https://saddlebagexchange.com/wow-forever/marketshare'
    ),
    params: {},
    context: {}
  })) as Response

  const data = await response.json()
  expect(data).toEqual({
    desiredAvgPrice: '0',
    desiredSalesPerDay: '0',
    region: 'NA',
    auctionHouseId: '111',
    itemClass: '-1',
    itemSubClass: '-1',
    itemQuality: '1',
    iLvl: '-1',
    requiredLevel: '-1'
  })
})

test('loader honors valid URL query params and ignores disabled auction houses', async () => {
  const response = (await loader({
    request: new Request(
      'https://saddlebagexchange.com/wow-forever/marketshare?region=EU&auctionHouseId=113&desiredAvgPrice=1.25&desiredSalesPerDay=5&itemClass=7&itemSubClass=9&itemQuality=2&iLvl=20&requiredLevel=15'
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
    request: new Request(
      'https://saddlebagexchange.com/wow-forever/marketshare?region=US&auctionHouseId=112'
    ),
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

  const formData = new FormData()
  formData.set('desiredAvgPrice', '1.2345')
  formData.set('desiredSalesPerDay', '2.5')
  formData.set('region', 'EU')
  formData.set('auctionHouseId', '114')
  formData.set('itemClass', '7')
  formData.set('itemSubClass', '7')
  formData.set('itemQuality', '1')
  formData.set('iLvl', '-1')
  formData.set('requiredLevel', '10')

  const response = (await action({
    request: new Request(
      'https://saddlebagexchange.com/wow-forever/marketshare',
      {
        method: 'POST',
        body: formData
      }
    ),
    params: {},
    context: {}
  })) as Response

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

  const payload = await response.json()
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

  const formData = new FormData()
  formData.set('desiredAvgPrice', '0')
  formData.set('desiredSalesPerDay', '0')
  formData.set('region', 'NA')
  formData.set('auctionHouseId', '112')
  formData.set('itemClass', '-1')
  formData.set('itemSubClass', '-1')
  formData.set('itemQuality', '1')
  formData.set('iLvl', '-1')
  formData.set('requiredLevel', '-1')

  const response = (await action({
    request: new Request(
      'https://saddlebagexchange.com/wow-forever/marketshare',
      {
        method: 'POST',
        body: formData
      }
    ),
    params: {},
    context: {}
  })) as Response

  expect(fetchMock).not.toHaveBeenCalled()
  const payload = (await response.json()) as { exception?: string }
  expect(payload.exception).toContain('Auction House')
})

test('action surfaces API exceptions and malformed responses', async () => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ exception: 'No data found' })
  }) as typeof fetch

  const makeFormData = () => {
    const fd = new FormData()
    fd.set('desiredAvgPrice', '0')
    fd.set('desiredSalesPerDay', '0')
    fd.set('region', 'NA')
    fd.set('auctionHouseId', '111')
    fd.set('itemClass', '-1')
    fd.set('itemSubClass', '-1')
    fd.set('itemQuality', '1')
    fd.set('iLvl', '-1')
    fd.set('requiredLevel', '-1')
    return fd
  }

  const exceptionResponse = (await action({
    request: new Request(
      'https://saddlebagexchange.com/wow-forever/marketshare',
      {
        method: 'POST',
        body: makeFormData()
      }
    ),
    params: {},
    context: {}
  })) as Response
  expect(await exceptionResponse.json()).toEqual({ exception: 'No data found' })

  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: [{ itemID: 'bad' }] })
  }) as typeof fetch

  const invalidResponse = (await action({
    request: new Request(
      'https://saddlebagexchange.com/wow-forever/marketshare',
      {
        method: 'POST',
        body: makeFormData()
      }
    ),
    params: {},
    context: {}
  })) as Response
  expect(await invalidResponse.json()).toEqual({
    exception: 'Invalid Forever marketshare response'
  })
})
