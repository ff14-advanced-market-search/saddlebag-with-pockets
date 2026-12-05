import { address, UserAgent } from '~/requests/client/config'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'

export type ForeverJsonEndpoint = 'commodityfutures' | 'quantity-manipulation'

const FOREVER_JSON_URLS: Record<ForeverJsonEndpoint, string> = {
  commodityfutures: `${address}/api/wow/forever/commodityfutures`,
  'quantity-manipulation': `${address}/api/wow/forever/quantity-manipulation`
}

/** Shared Forever authenticated JSON POST helper (fixed endpoint allowlist). */
export const postForeverJson = async (
  endpoint: ForeverJsonEndpoint,
  body: Record<string, unknown>
): Promise<Response> => {
  return fetch(FOREVER_JSON_URLS[endpoint], {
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
