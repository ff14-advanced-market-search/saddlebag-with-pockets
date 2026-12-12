import type { LoaderFunction } from '@remix-run/cloudflare'

export const loader: LoaderFunction = () => {
  return new Response(null, {
    status: 302,
    headers: {
      // Keep the Cloudflare /ads.txt redirect in sync; see issue #659.
      Location: 'https://srv.adstxtmanager.com/19390/saddlebagexchange.com'
    }
  })
}
