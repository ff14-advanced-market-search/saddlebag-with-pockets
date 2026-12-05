import { address, UserAgent } from '../client/config'
import {
  buildForeverDeltaRequestBody,
  isForeverWeeklyPriceGroupDeltaResponse,
  type ForeverWeeklyPriceGroupDeltaRequest,
  type ForeverWeeklyPriceGroupDeltaResponse
} from '~/utils/WoWForever/weeklyPriceGroupDelta'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const extractErrorMessage = (errorBody: unknown): string | null => {
  if (!isRecord(errorBody)) return null
  if (typeof errorBody.exception === 'string') return errorBody.exception
  if (typeof errorBody.detail === 'string') return errorBody.detail
  if (typeof errorBody.message === 'string') return errorBody.message
  return null
}

/**
 * POST /api/wow/forever/weekly-price-group-delta
 * Fetches weekly price group delta history for WoW Forever items/categories.
 */
const WoWForeverWeeklyPriceGroupDelta = async (
  props: ForeverWeeklyPriceGroupDeltaRequest
): Promise<ForeverWeeklyPriceGroupDeltaResponse> => {
  const response = await fetch(
    `${address}/api/wow/forever/weekly-price-group-delta`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': UserAgent
      },
      body: JSON.stringify(buildForeverDeltaRequestBody(props))
    }
  )

  if (!response.ok) {
    try {
      const errorBody: unknown = await response.json()
      const message = extractErrorMessage(errorBody)
      if (message) {
        return { exception: message }
      }
    } catch {
      // Fall back to HTTP status message when response is not JSON.
    }
    return {
      exception: `Forever weekly price group delta request failed (${response.status}). POST /api/wow/forever/weekly-price-group-delta may not be available yet.`
    }
  }

  const body: unknown = await response.json()
  if (!isForeverWeeklyPriceGroupDeltaResponse(body)) {
    return {
      exception: 'Invalid Forever weekly price group delta response'
    }
  }

  return body
}

export default WoWForeverWeeklyPriceGroupDelta
