import type { ReactNode } from 'react'
import type { ShortageResultsOptions } from '~/components/WoWResults/ShortagePredictor/Results'
import type { ManipulationResultsOptions } from '~/components/WoWResults/QuantityManipulation/Results'
import {
  getHomeForeverAuctionHouseId,
  isEnabledForeverAuctionHouseId,
  WOW_FOREVER_MARKETS,
  type WoWForeverFaction,
  type WoWForeverRegion,
  type WoWForeverRuleset
} from '~/utils/WoWForever'

export const FOREVER_REGION_OPTIONS = [
  { label: 'North America (NA Forever)', value: 'NA' },
  { label: 'Europe (EU Forever)', value: 'EU' }
]

export const FOREVER_AUCTION_HOUSE_OPTIONS = WOW_FOREVER_MARKETS.map(
  ({ id, label }) => ({
    label: `${label} (${id})`,
    value: String(id)
  })
)

export const normalizeForeverRegion = (
  value: string | null | undefined
): WoWForeverRegion => {
  if (!value) return 'NA'
  const upper = value.trim().toUpperCase()
  if (upper === 'EU') return 'EU'
  return 'NA'
}

export const resolveForeverAuctionHouseId = ({
  rawHouseId,
  faction,
  ruleset
}: {
  rawHouseId: string | null
  faction: WoWForeverFaction
  ruleset: WoWForeverRuleset
}): number => {
  const defaultHouseId = getHomeForeverAuctionHouseId(faction, ruleset)
  if (rawHouseId == null || rawHouseId.trim() === '') return defaultHouseId
  const parsedHouseId = Number.parseInt(rawHouseId, 10)
  if (
    !Number.isNaN(parsedHouseId) &&
    isEnabledForeverAuctionHouseId(parsedHouseId)
  ) {
    return parsedHouseId
  }
  return defaultHouseId
}

export const foreverItemDataPath = (
  itemId: number,
  region: WoWForeverRegion,
  auctionHouseId: number
) =>
  `/wow-forever/item-data/${itemId}?region=${region}&auctionHouseId=${auctionHouseId}`

export const foreverShortageResultsOptions = (
  renderItemLink: (itemId: number) => ReactNode
): ShortageResultsOptions => ({
  description:
    'Uses regional Forever daily quantity and median price history (~14 days). Decline rate is day-over-day; charts show recent daily samples.',
  chartColumnHeader: 'Daily History',
  declineRateHeader: 'Qty Decline Rate (approx / hour)',
  csvFilename: 'saddlebag_wow_forever_shortagePredictor.csv',
  sortingOrder: [{ id: 'hours_til_shortage', desc: false }],
  hideUndermine: true,
  renderItemLink
})

export const foreverGoblinResultsOptions = (
  renderItemLink: (itemId: number) => ReactNode
): ManipulationResultsOptions => ({
  description:
    'Uses regional Forever daily quantity and median price history. Hours-to-analyze maps to whole UTC days (336 hours ≈ 14 days).',
  chartColumnHeader: 'Daily History',
  csvFilename: 'saddlebag_wow_forever_quantity_manipulation.csv',
  hideUndermine: true,
  hideRetailItemDataLink: true,
  renderItemLink
})
