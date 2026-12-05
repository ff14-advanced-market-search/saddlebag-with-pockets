import { address, UserAgent } from '~/requests/client/config'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'

const postJson = async (url: string, body: Record<string, unknown>) =>
  fetch(url, {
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

/** Forever commodity-futures authenticated JSON POST. */
export const postForeverCommodityFutures = (
  body: Record<string, unknown>
): Promise<Response> =>
  postJson(`${address}/api/wow/forever/commodityfutures`, body)

/** Forever quantity-manipulation authenticated JSON POST. */
export const postForeverQuantityManipulation = (
  body: Record<string, unknown>
): Promise<Response> =>
  postJson(`${address}/api/wow/forever/quantity-manipulation`, body)
