import { address, UserAgent } from '~/requests/client/config'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'

const FOREVER_API_PREFIX = '/api/wow/forever/'

/** Shared Forever authenticated JSON POST helper. */
export const postForeverJson = async (
  path: string,
  body: Record<string, unknown>
): Promise<Response> => {
  if (!path.startsWith(FOREVER_API_PREFIX) || path.includes('://')) {
    throw new Error(`Invalid Forever API path: ${path}`)
  }

  return fetch(`${address}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': UserAgent
    },
    body: JSON.stringify({
      discord_consent: WOW_DISCORD_CONSENT,
      ...body
    })
  })
}
