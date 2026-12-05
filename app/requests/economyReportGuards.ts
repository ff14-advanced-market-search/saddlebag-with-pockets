import type { WoWMarketState } from '~/requests/WoW/types'

const VALID_MARKET_STATES = new Set<WoWMarketState>([
  'spiking',
  'increasing',
  'stable',
  'decreasing',
  'crashing'
])

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

export const isNullableNumber = (value: unknown): value is number | null =>
  value === null || typeof value === 'number'

export const isMarketState = (value: unknown): value is WoWMarketState =>
  typeof value === 'string' && VALID_MARKET_STATES.has(value as WoWMarketState)

export const isEconomyHistoryPoint = (value: unknown): boolean => {
  if (!isRecord(value)) return false
  return (
    typeof value.t === 'number' &&
    typeof value.p === 'number' &&
    typeof value.q === 'number' &&
    typeof value.delta === 'number'
  )
}
