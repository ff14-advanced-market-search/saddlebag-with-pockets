import { address, UserAgent } from '~/requests/client/config'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'

/** Shared Forever authenticated JSON POST helper. */
export const postForeverJson = async (
  path: string,
  body: Record<string, unknown>
): Promise<Response> => {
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
