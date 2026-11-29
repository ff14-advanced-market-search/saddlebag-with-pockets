import { z } from 'zod'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'
import { address, UserAgent } from '~/requests/client/config'

const importItem = z.object({
  itemID: z.number().int(),
  itemName: z.string(),
  lowestPriceRealmName: z.string(),
  lowestPrice: z.number(),
  minPrice: z.number(),
  avgPriceTSM: z.number(),
  profitAmount: z.number(),
  ROI: z.number(),
  salesPerDay: z.number(),
  link: z.string().url().startsWith('https://saddlebagexchange.com/wow/')
})

export type ImportItem = z.infer<typeof importItem>

export const searchWoWImports = async ({
  salesPerDay,
  ...filters
}: {
  region: 'NA' | 'EU'
  homeRealmID: number
  ROI: number
  profitAmount: number
  maxPurchasePrice: number
  salesPerDay: number
  avgPrice: number
  sortBy: 'profitAmount' | 'profitROI' | 'salesPerDay' | 'lowestPrice'
  includeCategories: number[]
  excludeCategories: number[]
  petsOnly: boolean
}) => {
  const body = JSON.stringify({
    ...filters,
    discord_consent: WOW_DISCORD_CONSENT,
    connectedRealmIDs: {},
    salesPerDay
  })

  const response = await fetch(`${address}/api/wow/import`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': UserAgent
    },
    // The API requires a JSON float even for whole-number sales rates.
    body: Number.isInteger(salesPerDay)
      ? body.replace(/("salesPerDay":-?\d+)}$/, '$1.0}')
      : body
  })

  if (!response.ok) {
    throw new Error(`WoW import search failed with status ${response.status}`)
  }

  return z.object({ data: z.array(importItem) }).parse(await response.json())
    .data
}
