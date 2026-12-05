import { address, UserAgent } from '~/requests/client/config'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'

const foreverJsonHeaders = {
  'Content-Type': 'application/json',
  'User-Agent': UserAgent
}

const foreverJsonBody = (body: Record<string, unknown>) =>
  JSON.stringify({
    discord_consent: WOW_DISCORD_CONSENT,
    ...body
  })

/** Forever commodity-futures authenticated JSON POST. */
export const postForeverCommodityFutures = (
  body: Record<string, unknown>
): Promise<Response> =>
  fetch(`${address}/api/wow/forever/commodityfutures`, {
    method: 'POST',
    headers: foreverJsonHeaders,
    body: foreverJsonBody(body)
  })

/** Forever quantity-manipulation authenticated JSON POST. */
export const postForeverQuantityManipulation = (
  body: Record<string, unknown>
): Promise<Response> =>
  fetch(`${address}/api/wow/forever/quantity-manipulation`, {
    method: 'POST',
    headers: foreverJsonHeaders,
    body: foreverJsonBody(body)
  })
