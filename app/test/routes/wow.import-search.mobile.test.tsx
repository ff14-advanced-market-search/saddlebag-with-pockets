import type { ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import WoWImportSearch from '~/routes/wow.import-search'

const { actionData } = vi.hoisted(() => ({
  actionData: {
    sortBy: 'profitAmount',
    homeRealm: 'Thrall',
    items: [
      {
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
    ]
  }
}))

vi.mock('@remix-run/react', async () => {
  const actual = await vi.importActual('@remix-run/react')
  return {
    ...(actual as Record<string, unknown>),
    useLoaderData: () => ({
      isLoggedIn: true,
      hasPremium: true,
      needsRefresh: false,
      region: 'NA',
      server: { name: 'Thrall', id: 3678 }
    }),
    useActionData: () => actionData,
    useNavigation: () => ({ state: 'idle' }),
    Form: ({ children }: { children: ReactNode }) => <form>{children}</form>,
    Link: ({ children, to }: { children: ReactNode; to: string }) => (
      <a href={to}>{children}</a>
    )
  }
})

vi.mock('~/components/Common/PremiumPaywall', () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>
}))

describe('WoW import search mobile results', () => {
  it.each([
    ['profitAmount', 'Estimated profit'],
    ['profitROI', 'ROI'],
    ['salesPerDay', 'Sales per day'],
    ['lowestPrice', 'Buy price']
  ])('displays the %s sort column as a toggleable header', (sortBy, label) => {
    actionData.sortBy = sortBy
    const html = renderToString(<WoWImportSearch />)
    const mobile = html.split('hidden mt-0 sm:flex')[0]
    const headers = [...mobile.matchAll(/<th[\s\S]*?<\/th>/g)].map(
      (match) => match[0]
    )

    expect(headers).toHaveLength(3)
    expect(headers[0]).toContain('Item')
    expect(headers[1]).toContain('Buy realm')
    expect(headers[2]).toContain(label)
    expect(headers[2]).toContain('cursor-pointer')
    expect(mobile).toContain(
      `value="${sortBy === 'profitROI' ? 'ROI' : sortBy}" selected=""`
    )
  })
})
