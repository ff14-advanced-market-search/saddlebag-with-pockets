import { afterEach, describe, expect, it, vi } from 'vitest'
import { action } from '~/routes/wow.import-search'
import {
  commitDiscordSession,
  getDiscordSession
} from '~/sessions/discord.server'
import { PREMIUM_ROLE_IDS, ROLES_REFRESH_TIMEOUT } from '~/utils/premium'

const url = 'https://saddlebagexchange.com/wow/import-search'
const context = { SESSION_SECRET: 'test-session-secret' }
const invalidFilters: Record<string, string>[] = [
  { ROI: '94' },
  { salesPerDay: '' },
  { realm: 'Moon Guard', region: 'EU' }
]

const makeRequest = async ({
  roles,
  refreshedAt = Date.now(),
  filters = {}
}: {
  roles?: string[]
  refreshedAt?: number
  filters?: Record<string, string>
} = {}) => {
  const headers = new Headers()
  if (roles) {
    const session = await getDiscordSession(new Request(url), context)
    session.set('discord_id', 'test-user')
    session.set('discord_roles', roles)
    session.set('discord_roles_refreshed_at', String(refreshedAt))
    const cookie = await commitDiscordSession(session, context)
    headers.set('Cookie', cookie.split(';')[0])
  }

  const body = new URLSearchParams({
    region: 'NA',
    realm: 'Thrall',
    ROI: '25',
    profitAmount: '1000',
    maxPurchasePrice: '200000',
    salesPerDay: '2',
    avgPrice: '1000',
    sortBy: 'profitAmount',
    ...filters
  })

  body.append('includeCategories', '0')
  body.append('includeCategories', '2')

  return {
    request: new Request(url, { method: 'POST', body, headers }),
    context,
    params: {}
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('WoW import search', () => {
  it.each([{ roles: undefined }, { roles: [] }])(
    'blocks searches without Premium access (%j)',
    async ({ roles }) => {
      const fetch = vi.fn()
      vi.stubGlobal('fetch', fetch)
      const args = await makeRequest({ roles })
      await expect(action(args)).rejects.toMatchObject({ status: 403 })
      expect(fetch).not.toHaveBeenCalled()
    }
  )

  it('blocks Premium access until stale roles are refreshed', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const result = await action(
      await makeRequest({
        roles: [PREMIUM_ROLE_IDS[0]],
        refreshedAt: Date.now() - ROLES_REFRESH_TIMEOUT - 1000
      })
    )
    expect(result.status).toBe(403)
    expect(fetch).not.toHaveBeenCalled()
  })

  it.each(invalidFilters)(
    'rejects invalid filters before calling the API (%j)',
    async (filters) => {
      const fetch = vi.fn()
      vi.stubGlobal('fetch', fetch)
      const result = await action(
        await makeRequest({ roles: [PREMIUM_ROLE_IDS[0]], filters })
      )
      expect(result.status).toBe(400)
      expect(fetch).not.toHaveBeenCalled()
    }
  )

  it.each(['2', '0.25'])(
    'sends the API payload with a float sales rate (%s)',
    async (salesPerDay) => {
      const item = {
        itemID: 225369,
        itemName: 'Algari Competitor’s Staff',
        lowestPriceRealmName: 'Llane',
        lowestPrice: 454.65,
        minPrice: 9999999,
        avgPriceTSM: 1086.63,
        profitAmount: 9499567.13,
        ROI: 94,
        salesPerDay: 5.04,
        link: 'https://saddlebagexchange.com/wow/item-data/225369'
      }
      const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
        Response.json({ data: [item] })
      )
      vi.stubGlobal('fetch', fetch)
      const result = await action(
        await makeRequest({
          roles: [PREMIUM_ROLE_IDS[0]],
          filters: { salesPerDay, petsOnly: 'on' }
        })
      )
      const [endpoint, init] = fetch.mock.calls[0]
      expect(endpoint).toBe('https://api.saddlebagexchange.com/api/wow/import')
      expect(init.method).toBe('POST')
      expect(init.body).toContain(
        `"salesPerDay":${salesPerDay === '2' ? '2.0' : salesPerDay}`
      )
      expect(JSON.parse(String(init.body))).toMatchObject({
        region: 'NA',
        homeRealmID: 3678,
        includeCategories: [0, 2],
        excludeCategories: [],
        petsOnly: true,
        discord_consent: expect.any(String),
        connectedRealmIDs: {}
      })
      expect(result.headers.get('Cache-Control')).toBe('private, no-store')
      expect(await result.json()).toEqual({
        items: [item],
        homeRealm: 'Thrall',
        sortBy: 'profitAmount'
      })
    }
  )

  it('returns an empty result when the API has no matches', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ data: [] }))
    )
    const result = await action(
      await makeRequest({ roles: [PREMIUM_ROLE_IDS[0]] })
    )
    expect(await result.json()).toMatchObject({ items: [] })
  })

  it('returns a search error when the API fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 503 }))
    )
    const result = await action(
      await makeRequest({ roles: [PREMIUM_ROLE_IDS[0]] })
    )
    expect(result.status).toBe(502)
    expect(await result.json()).toHaveProperty('error')
  })
})
